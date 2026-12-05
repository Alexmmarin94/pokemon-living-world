import type { Resident } from './behaviour.js';
import { largeSwimmer } from './cozy-profiles.js';
import { routeTo, wideWater } from './cozy-sites.js';
import { clearWater } from './swimming.js';
import type { Beat } from './signatures.js';
import { distance, type Point } from './types.js';
import type { World } from './world.js';

export const lakeReply = (key?: string) => ['P-08','G-14','G-17','G-18'].includes(key ?? '');

function spacing(a: Resident, other: Point) {
    const size = 'species' in other ? (other as Resident).species.size : 18;
    return Math.max(12, Math.min(34, (a.species.size + size) * .41));
}

function visibleFeet(w: World, a: Resident, point: Point, others: readonly Point[]) {
    if (others.some(b => {
        const gap = spacing(a,b);
        // Keep two profiles from stacking behind each other or underneath a busy pier.
        return Math.abs(b.x-point.x) < gap && Math.abs(b.y-point.y) < gap * .67;
    })) return false;
    return !w.map.props.some(prop => {
        if (prop.k !== 'rock' && prop.k !== 'lantern' && prop.k !== 'tree') return false;
        const radius = prop.k === 'tree' ? 16 : prop.k === 'rock' ? 8 : 5;
        return Math.abs(point.x-prop.x) < radius && point.y <= prop.y + 3 && point.y > prop.y - radius * 2;
    });
}

function leg(w: World, a: Resident, requested: Point, others: Point[], max: number) {
    const wet = w.nav.isWater(a), mode = wet ? 'water' : 'land';
    const goal = w.nav.point(w.nav.index(requested));
    if (!w.nav.can(w.nav.index(goal),mode) || distance(a,goal)>max || !visibleFeet(w,a,goal,others) || w.nav.isWater(goal)!==wet) return;
    const safe = largeSwimmer(a.species.id) ? (q:Point)=>wideWater(w,q) : undefined;
    if (wet && (!safe || safe(goal)) && clearWater(w.nav,a,goal,safe)) return {goal,path:distance(a,goal)<1?[]:[goal]};
    const path = routeTo(w,a,goal,mode,12);
    if (!path || wet && path.some((q,i)=>!clearWater(w.nav,i?path[i-1]:a,q,safe))) return;
    return {goal,path};
}

export function clearOpening(w: World, a: Resident, other: Point[], center?: Point) {
    if (!center && w.nav.can(w.nav.index(a),w.nav.isWater(a)?'water':'land') && visibleFeet(w,a,a,other)) return {goal:{x:a.x,y:a.y},path:[]};
    const base = center ?? a;
    // Prefer open bank at either side of the occupied dock. Try the nearest
    // opening first, so selecting a scene cannot pull a swimmer across the lake.
    for (const [dx,dy] of [[0,0],[-16,8],[16,8],[-24,0],[24,0],[-16,16],[16,-16],[0,24],[0,-24],[-32,8],[32,8]]) {
        const slot = leg(w,a,{x:base.x+dx,y:base.y+dy},other,76);
        if (slot) return slot;
    }
}

export function lakeReplyLeg(w: World, key: string, a: Resident, b: Beat, peer: Resident | undefined, used: Point[]) {
    const wet = w.nav.isWater(a), current = a.x < 390 ? 1 : -1;
    const left = peer && a.x < peer.x ? -1 : 1;
    const gap = peer ? Math.max(17,spacing(a,peer)+4) : 22;
    const separation = peer ? distance(a,peer) : 0;
    let dx = 0, dy = 0;
    if (key === 'P-08' && !b.role) {
        dx = 6 * current;
    } else if (key === 'G-14' && !b.role) {
        dx = -28; dy = -8;
    } else if (b.motion === 'near' || b.motion === 'trail') {
        if (!peer) return;
        // Approach from the loose side. Close visitors first give the signal room.
        const side = separation < gap+6 ? -left : left;
        dx = peer.x + side * gap - a.x;
        dy = peer.y + (a.y > peer.y ? 10 : -10) - a.y;
    } else if (key === 'G-14') {
        dx = 28; dy = 7;
    } else if (key === 'G-17') {
        dx = left * 24; dy = -8;
    } else {
        dx = wet ? current * 19 : -left * 17; dy = 10;
    }
    const length = Math.hypot(dx,dy), limit = key === 'P-08'&&!b.role ? 8 : 32;
    const factor = Math.min(1,limit/Math.max(1,length));
    dx *= factor; dy *= factor;
    // An angled alternative stays on the actor's original side of the bank.
    const toward = Math.sign(dx) || current;
    for (const [x,y] of [[dx,dy],[dx,dy+8],[dx,dy-8],[dx*.7,dy+13],[dx*.7,dy-13],
        [toward*16,0],[toward*16,-12],[toward*16,12],[-dx*.65,dy],[0,18],[0,-18],[-toward*16,0]]) {
        const slot = leg(w,a,{x:a.x+x,y:a.y+y},used,limit+5);
        if (slot && distance(a,slot.goal) >= (limit===8 ? 3 : 12)) return slot;
    }
}
