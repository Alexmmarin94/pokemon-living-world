import { facing, setState, type Resident } from './behaviour.js';
import { routeTo } from './cozy-sites.js';
import type { Keepsake } from './signature-phases.js';
import { clamp, distance, type Point } from './types.js';
import type { World } from './world.js';

type Station = { goal: Point; path: Point[]; leaf: Point };
type Player = { a: Resident; goal: Point; path: Point[] };
export type LeafPass = {
    stage: 'approach' | 'outward' | 'receiving' | 'return' | 'settled';
    first: Station; second: Station; last: Station; object: Keepsake; existing?: Keepsake;
    launched: boolean; began: number; rolling: number; duration: number;
    lastTouch?: {uid:number; x:number; y:number; time:number};
};

function openGround(w: World, p: Point) {
    return p.x>15 && p.x<498 && p.y>40 && p.y<282 &&
        w.nav.can(w.nav.index(p),'land') && !w.nav.isWater(p) &&
        !w.map.props.some(t=>t.y>=p.y && t.y-p.y<24 && Math.abs(t.x-p.x)<11 && ['tree','cedar','berry'].includes(t.k));
}
function station(w: World, a: Resident, start: Point, near: Point, side: number, actors: Resident[], existing?: Keepsake) {
    const goal=w.nav.nearest(near,'land');
    const leaf=existing ?? {x:goal.x+side*7,y:goal.y+5};
    if (distance(goal,near)>8 || !openGround(w,leaf) || distance(leaf,goal)>12) return;
    const path=routeTo(w,{...a,...start},goal,'land',8);
    if (!path || distance(start,goal)>53) return;
    const strangers=w.residents.filter(o=>!o.flight && !actors.includes(o));
    if (path.some(p=>strangers.some(o=>distance(o,p)<12))) return;
    return {goal,path,leaf:{x:leaf.x,y:leaf.y}};
}
function rollable(w: World, from: Point, to: Point) {
    const length=distance(from,to);
    if (length<17 || length>67) return false;
    const n=Math.ceil(length/3);
    for(let i=1;i<n;i++) {
        const u=i/n, p={x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u};
        if (!w.nav.can(w.nav.index(p),'land') || w.nav.isWater(p)) return false;
    }
    return true;
}

export function planLeafPass(w: World, actors: Resident[], traces: Keepsake[]): LeafPass | undefined {
    if (actors.length!==2 || actors.some(a=>a.flight || w.nav.isWater(a))) return;
    const [a,b]=actors, gap=distance(a,b);
    if (gap<18 || gap>65) return;
    const dx=(b.x-a.x)/gap, dy=(b.y-a.y)/gap, side=a.x<=b.x?1:-1;
    const existing=traces.find(t=>t.kind==='leaf' && distance(a,t)<23 && openGround(w,t));
    for (const sign of [1,-1]) for (const shift of [15,22]) {
        const nx=-dy*sign, ny=dx*sign;
        const firstGoal=existing?{x:existing.x-side*7,y:existing.y-5}:
            {x:a.x+nx*shift,y:a.y+ny*shift};
        const first=station(w,a,a,firstGoal,side,actors,existing);
        const second=station(w,b,b,{x:b.x+nx*shift+dx*4,y:b.y+ny*shift+dy*4},-side,actors);
        if (!first || !second || !rollable(w,first.leaf,second.leaf) ||
            distance(b,second.goal)<9 || distance(first.goal,second.goal)<21) continue;
        const last=station(w,a,first.goal,{x:a.x-nx*11-dx*5,y:a.y-ny*11-dy*5},side,actors);
        if (!last || !rollable(w,second.leaf,last.leaf) || distance(first.goal,last.goal)<14 ||
            distance(last.goal,second.goal)<21) continue;
        const clearance=Math.max(13,(a.species.size+b.species.size)*.34);
        if (first.path.some(p=>distance(p,b)<clearance) || second.path.some(p=>distance(p,first.goal)<clearance) ||
            last.path.some(p=>distance(p,second.goal)<clearance)) continue;
        return { stage:'approach', first,second,last,existing, object:{...first.leaf,kind:'leaf'},
            launched:false,began:0,rolling:0,duration:1.55 };
    }
}

function approach(p: Player, station: Station) {
    p.goal=station.goal;
    p.path=station.path.slice();
    facing(p.a,station.leaf);
}
function touching(a: Resident, p: Point) {
    return distance(a,p)<=12;
}
function tap(pass: LeafPass, w: World, actor: Resident, stage: 'outward'|'return') {
    pass.stage=stage;
    pass.rolling=0;
    pass.launched=false;
    pass.began=w.time;
    pass.duration=clamp(1.95-w.env.gustAt(pass.object.x)*.5,1.55,1.95);
    pass.lastTouch={uid:actor.uid,x:pass.object.x,y:pass.object.y,time:w.time};
    facing(actor,stage==='outward'?pass.second.leaf:pass.last.leaf);
}
export function stepLeafPass(w: World, pass: LeafPass, players: Player[], elapsed: number, dt: number) {
    const [a,b]=players;
    pass.object.previous = undefined;
    if (elapsed>31 || players.some(p=>p.a.visitLeft<1)) return 'abort';
    if (pass.stage==='approach') {
        if (!pass.launched) {
            pass.launched=true;
            approach(a,pass.first);
            facing(b.a,pass.object);
        }
        if (!a.path.length && elapsed>=1 && touching(a.a,pass.object)) {
            tap(pass,w,a.a,'outward');
            return 'signal';
        }
        return;
    }
    if (pass.stage==='receiving') {
        facing(a.a,pass.object);
        if (!b.path.length && touching(b.a,pass.object) && w.time-pass.began>.75) {
            tap(pass,w,b.a,'return');
            return 'response';
        }
        return;
    }
    if (pass.stage==='settled') {
        if (!a.path.length && touching(a.a,pass.object) && w.time-pass.began>2) {
            facing(a.a,pass.object); facing(b.a,a.a);
            return 'finish';
        }
        return;
    }
    const outward=pass.stage==='outward', from=outward?pass.first.leaf:pass.second.leaf;
    const to=outward?pass.second.leaf:pass.last.leaf;
    pass.rolling+=dt;
    const u=clamp(pass.rolling/pass.duration,0,1), glide=1-(1-u)**1.4;
    pass.object.previous = { x: pass.object.x, y: pass.object.y, lift: pass.object.lift ?? 0 };
    pass.object.x=from.x+(to.x-from.x)*glide;
    pass.object.y=from.y+(to.y-from.y)*glide;
    pass.object.lift=Math.sin(Math.PI*u)*(3+w.env.gustAt(pass.object.x)*2.5);
    const receiver=outward?b:a;
    if (!pass.launched && u>=.36) {
        approach(receiver,outward?pass.second:pass.last);
        pass.launched=true;
    }
    if (u===1) {
        pass.object.lift=0;
        pass.stage=outward?'receiving':'settled';
        pass.began=w.time;
        const passer=outward?a:b;
        facing(passer.a,receiver.a);
        setState(passer.a,'look',3);
    }
}
