// Passive full-map observations from the compiled release. See JOINT_ACTIONS.md.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [checkout = '.', target = '/tmp/joint-action-frequency', hoursInput = '8', seedInput] = process.argv.slice(2);
const fresh=hoursInput==='--fresh'||seedInput==='--fresh';
const root = resolve(checkout), hours = hoursInput==='--fresh'?.25:Number(hoursInput);
if(fresh&&hours!==.25)throw Error('Use --fresh to run the fixed 24-seed 15-minute sample.');
if (!Number.isFinite(hours) || hours <= 0 || hours > 72) throw Error('Expected 0–72 active hours per seed.');
fs.mkdirSync(target, {recursive:true});
const load = name => import(pathToFileURL(join(root, 'dist/modules', name + '.js')));
const [{World, STEP}, {settings}] = await Promise.all(['world', 'settings'].map(load));
const read = file => JSON.parse(fs.readFileSync(join(root, 'dist', file), 'utf8'));
const map=read('art/map.json'), catalog=read('art/species.json'), clips=read('local-assets/residents/gestures.json');
const pack=read('local-assets/residents/pack.json');
const shiny=new Set(catalog.filter(s=>pack[s.art]?.shiny).map(s=>s.id));
const depthBytes=execFileSync('python3',[fileURLToPath(new URL('./meadow-occlusion.py',import.meta.url)),root]);
const depth=new Uint16Array(depthBytes.buffer,depthBytes.byteOffset,depthBytes.byteLength/2);
const seedList=[4101,5200,6954,321,42,777,67081,90703,15683,85219];
const selected=fresh?Array.from({length:24},(_,i)=>61000+i):seedInput===undefined?seedList:[Number(seedInput)];
if(selected.some(seed=>!Number.isInteger(seed)||seed<0||seed>0xffffffff))throw Error('The seed must be an unsigned 32-bit integer.');
const stamp=0, stepCount=Math.floor(hours*3600/STEP), footprintSeconds=12;
const maxFrames=Math.round(footprintSeconds/STEP);
const SHA=createHash('sha256');
for(const name of fs.readdirSync(join(root,'dist/modules')).filter(n=>n.endsWith('.js')).sort()){
    SHA.update(name).update(fs.readFileSync(join(root,'dist/modules',name)));
}
const moduleSHA256=SHA.digest('hex');
const revision=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const round=n=>Math.round(n*100)/100;
const quantile=(values,q)=>values.length?round(values.slice().sort((a,b)=>a-b)[Math.floor((values.length-1)*q)]):null;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const add=(counts,key,n=1)=>counts[key]=(counts[key]??0)+n;
const simpleMoves=new Set(['idle','look','surface','rest','sleep','perch','hide','depart','arrive','approach','social','shelter']);
const majorGestures=new Set(['Trip','Tumble','Eat','RearUp','Withdraw','Hop','Emit','Special0','Charge','Shoot','Rotate']);
const visible=a=>{
    if(!a || a.state==='hide' || a.depth>=.6 || (a.shelterAlpha??1)<.5 || a.state==='arrive'||a.state==='depart')return false;
    const h=Math.max(6,a.species.size*.72), foot=a.y-a.altitude;
    let hits=0;
    for(const dy of [.17,.52,.86])for(const dx of [-.22,0,.22]){
        const x=Math.round(a.x+h*dx),y=Math.round(foot-h*dy);
        if(x>=0&&x<512&&y>=0&&y<300&&(a.flight||depth[y*512+x]<=a.y))hits++;
    }
    return hits>=5;
};
function pose(w,a){
    if(a.dance&&a.species.id===35)return 'dance';
    if(a.flight&&a.state!=='perch'||a.path.length||(!a.flight&&w.nav.isWater(a)))return '';
    const g=a.gesture;
    if(g && majorGestures.has(g.key) && a.age-g.started<g.duration &&
        clips[a.species.id]?.[g.key]?.directions.includes(a.dir))return g.key;
    return '';
}
const sameFruit=(left,right)=>left&&right&&left.tree===right.tree&&left.slot===right.slot&&left.kind===right.kind;
function timeStats(bits, step){
    let duration=0,current=0;const runs=[];
    for(const on of bits){
        if(on){duration+=step;current+=step;}
        else if(current){runs.push(current);current=0;}
    }
    if(current)runs.push(current);
    return {seconds:round(duration),medianRun:quantile(runs,.5),p90Run:quantile(runs,.9),longest:round(Math.max(0,...runs))};
}
function run(seed){
    const w=new World(map,catalog,settings({preset:'natural',seed}),stamp,shiny);
    const stories=new Map(), trackers=new Map(), activity=new Uint8Array(stepCount), talk=new Uint8Array(stepCount),
        quiet=new Uint8Array(stepCount), eligible=new Set();
    const proposed={}, mechanisms={}, familyTotals={};
    const fruit={byTree:{},bySharedFamily:{},firstSharedAtTree:{}};
    const pick=w.env.orchard.pick.bind(w.env.orchard);
    const stepPair=w.cozy.stepPair.bind(w.cozy);
    let actingScene;
    w.cozy.stepPair=(world,dt)=>{
        actingScene=w.cozy.scene;
        try{return stepPair(world,dt);}finally{actingScene=undefined;}
    };
    w.env.orchard.pick=(tree,position)=>{
        const snack=pick(tree,position);
        if(!snack)return snack;
        add(fruit.byTree,tree);
        const scene=actingScene, family=scene?.id;
        if(family==='G-02'||family==='G-24'){
            const byTree=fruit.bySharedFamily[family]??={};
            add(byTree,tree);
            const key=family+'/'+tree;
            fruit.firstSharedAtTree[key]??={time:w.time,episode:scene.episode,tree,slot:snack.slot,
                at:map.berries[tree],cast:scene.players.map(p=>p.a.species.id)};
        }
        return snack;
    };
    const touches=new WeakMap();
    const advanceProgram=w.cozy.advanceProgram.bind(w.cozy);
    w.cozy.advanceProgram=(world,program,dt,apply)=>advanceProgram(world,program,dt,(beat,index)=>{
        const scene=w.cozy.scene;
        const actor=scene?.program===program?scene.players[beat.role??0]?.a:null;
        const old=actor&&scene.object?{...scene.object}:null;
        const result=apply(beat,index);
        const object=actor&&scene.object;
        if(object&&visible(actor)&&dist(actor,object)<=24&&(!old||dist(old,object)>=5)){
            const actions=touches.get(scene)??[];
            actions.push({uid:actor.uid,time:w.time,created:!old,kind:object.kind,x:object.x,y:object.y});
            touches.set(scene,actions);
        }
        return result;
    });
    let step=0;
    function credit(t,kind,frames,details){
        const matched=frames.filter(f=>f.visible);
        if(!matched.length)return;
        for(const f of matched)activity[f.step]=1;
        const key=t.episode;
        let story=stories.get(key);
        if(!story){
            const f=matched[0], a=t.lead, b=t.peer;
            story={episode:key,family:t.family,cast:[a.species.id,b.species.id],uids:[a.uid,b.uid],
                start:round(f.step*STEP),confirmed:round(w.time),end:round(w.time),
                at:[Math.round(f.ax),Math.round(f.ay)],area:a.flight?'air':w.nav.isWater(a)?'lake':'land',
                mechanisms:[],proof:{}};
            stories.set(key,story);
            add(familyTotals,t.family);
        }
        story.end=round(w.time);
        if(!story.mechanisms.includes(kind)){
            story.mechanisms.push(kind);
            story.proof[kind]={...details,at:round(w.time),uids:[t.lead.uid,t.peer.uid]};
            add(mechanisms,kind);
        }
    }
    function pair(scene,lead,peer,p1,p2,kind,episode,family){
        const key=episode+'/'+lead.uid+'/'+peer.uid;
        let t=trackers.get(key);
        if(!t){
            t={episode,family,lead,peer,last:step-1,window:[],gift:null,past:null};
            trackers.set(key,t);
            if(!eligible.has(episode)){eligible.add(episode);add(proposed,family);}
        }
        t.last=step;
        const a=lead,b=peer;
        const gap=Math.hypot(a.x-b.x,a.y-a.altitude-b.y+b.altitude);
        const clear=visible(a)&&visible(b)&&gap>=.30*(a.species.size+b.species.size)&&gap<=75;
        const previous=t.past;
        const ax=a.x,ay=a.y-a.altitude,bx=b.x,by=b.y-b.altitude;
        t.past={ax,ay,bx,by};
        if(!previous)return;
        const route=(actor,role)=>!actor.flight&&(role?.path?.length||actor.path.length||!simpleMoves.has(actor.state));
        const dx=ax-previous.ax,dy=ay-previous.ay,ex=bx-previous.bx,ey=by-previous.by;
        // Independent, continuously crossing flight paths cannot earn duet credit.
        const da=route(a,p1)?Math.hypot(dx,dy):0,db=route(b,p2)?Math.hypot(ex,ey):0;
        const coordinated=clear&&da>.12&&db>.12&&(dx*ex+dy*ey)/(da*db)>=.35;
        const f={step,visible:clear,ax,ay,bx,by,da,db,ad:a.depth,bd:b.depth,
            pa:clear?pose(w,a):'',pb:clear?pose(w,b):'',eating:a.state==='eat'||b.state==='eat',coordinated};
        if(!clear){t.window.length=0;return;}
        t.window.push(f);
        if(t.window.length>maxFrames)t.window.shift();
        // Object-specific joint actions require observable physics or consumption.
        if(scene?.gift&&scene.players[0].a===a&&scene.offer){
            const g=scene.gift;
            if(g.carrying&&g.owner===a.uid)t.gift??={id:g.id,tree:g.tree,slot:g.slot,kind:g.kind,reserve:[],placed:0};
            const tracked=t.gift;
            if(tracked?.id===g.id){
                if(!g.carrying&&dist(g,a)<37&&dist(g,b)<60&&w.cozy.gifts.includes(g))tracked.placed+=STEP;
                tracked.reserve.push(f);
                if(tracked.reserve.length>maxFrames*3)tracked.reserve.shift();
                if(tracked.placed>=1 && scene.offer.eater===b.uid && b.state==='eat' && sameFruit(tracked,b.snack) &&
                    !w.cozy.gifts.includes(g) && dist(g,b)<=24){
                    credit(t,'shared fruit',tracked.reserve,{fruitId:g.id,tree:g.tree,slot:g.slot,shownSeconds:round(tracked.placed)});
                    t.gift=null;
                }
            }
        }
        if(!t.fireCredited && scene?.style==='fire' && w.cozy.event?.fire?.warmth>.45 && a===scene.players[0].a && t.arrivedAtFire){
            const near=dist(a,scene.origin)<=36&&dist(b,scene.origin)<=36;
            if(near&&['rest','sleep'].includes(a.state)&&['rest','sleep'].includes(b.state)){
                t.fireSeats=(t.fireSeats??0)+STEP;
                if(t.fireSeats>=2){
                    credit(t,'gather at lit fire',t.window.slice(-Math.round(2/STEP)),{
                        guestTravel:round(t.arrivedAtFire),fireWarmth:round(w.cozy.event.fire.warmth)});
                    t.fireCredited=true;
                }
            }
        }
        if(scene?.style==='fire'&&db>0){
            t.fireTravel=(t.fireTravel??0)+db;
            if(t.fireTravel>=10)t.arrivedAtFire=t.fireTravel;
        }
        if(scene){
            // Distinct fruits consumed visibly by both diners during the same authored meal.
            if(a.state==='eat' && a.snack?.tree!==undefined){
                t.mealA??={seconds:0,fruit:a.snack};
                t.mealA.seconds+=STEP;t.mealA.time=w.time;
            }
            if(b.state==='eat' && b.snack?.tree!==undefined){
                t.mealB??={seconds:0,fruit:b.snack};
                t.mealB.seconds+=STEP;t.mealB.time=w.time;
            }
            if(!t.mealCredited && t.mealA?.seconds>=1 && t.mealB?.seconds>=1 &&
                Math.abs(t.mealA.time-t.mealB.time)<=12 && !sameFruit(t.mealA.fruit,t.mealB.fruit)){
                credit(t,'shared meal',t.window.filter(f=>f.eating),{
                    initiatorTree:t.mealA.fruit.tree,responderTree:t.mealB.fruit.tree,
                    initiatorSlot:t.mealA.fruit.slot,responderSlot:t.mealB.fruit.slot});
                t.mealCredited=true;
            }
            const touch=scene.leaf?.lastTouch, object=scene.object;
            if(touch&&object&&!t.objectCredited){
                const contact=touch.uid===a.uid?a:touch.uid===b.uid?b:null;
                if(t.tapTime!==touch.time && touch.time===w.time && contact && dist(contact,object)<=14){
                    t.tapTime=touch.time;
                    t.currentTap={uid:contact.uid,time:w.time,x:object.x,y:object.y,kind:object.kind};
                }
                const current=t.currentTap;
                if(current&&!current.moved&&dist(current,object)>=5){
                    current.moved=true;
                    const first=t.pastTap;
                    if(first&&first.uid!==current.uid&&current.kind===first.kind&&current.time-first.time<=12){
                        credit(t,'object exchange',t.window.filter(f=>f.step*STEP>=first.time-STEP),{
                            kind:object.kind,initiator:first.uid,responder:current.uid,objectTravel:round(dist(current,object)),
                            firstPush:round(first.measuredTravel),firstContact:first.time,secondContact:current.time});
                        t.objectCredited=true;
                    }
                    t.pastTap=current;
                }
                if(current)current.measuredTravel=Math.max(current.measuredTravel??0,dist(current,object));
            }
            if(!t.objectCredited){
                const acts=touches.get(scene)??[],second=acts.at(-1);
                if(second&&second.time===w.time&&!second.created){
                    const first=acts.slice(0,-1).reverse().find(e=>e.uid!==second.uid && e.kind===second.kind &&
                        e.time>=w.time-12&&[a.uid,b.uid].includes(e.uid)&&[a.uid,b.uid].includes(second.uid));
                    if(first&&dist(first,second)>=5){
                        credit(t,'object exchange',[f],{kind:second.kind,initiator:first.uid,responder:second.uid,
                            objectTravel:round(dist(first,second))});
                        t.objectCredited=true;
                    }
                }
            }
        }
        if(!coordinated&&!f.pa&&!f.pb&&a.depth<.32&&b.depth<.32)return;
        let overlap=0,leadDistance=0,peerDistance=0,leadPose=0,peerPose=0,walkA=0,walkB=0;
        let amin=1,amax=0,bmin=1,bmax=0;
        for(const f of t.window){
            if(f.coordinated){overlap+=STEP;leadDistance+=f.da;peerDistance+=f.db;}
            if(f.pa)leadPose+=STEP;
            if(f.pb)peerPose+=STEP;
            walkA+=f.da;walkB+=f.db;amin=Math.min(amin,f.ad);amax=Math.max(amax,f.ad);
            bmin=Math.min(bmin,f.bd);bmax=Math.max(bmax,f.bd);
        }
        if(coordinated&&overlap>=2.5&&leadDistance>=12&&peerDistance>=12){
            credit(t,'coordinated travel',t.window.filter(f=>f.coordinated),{
                overlappingSeconds:round(overlap),initiatorPixels:round(leadDistance),responderPixels:round(peerDistance)});
        }
        if(kind==='cast'&&((leadPose>=1&&peerPose>=1)||(leadPose>=1&&walkB>=10)||(peerPose>=1&&walkA>=10))){
            credit(t,'gesture exchange',t.window.filter(f=>f.pa||f.pb||f.da>.12||f.db>.12),{
                initiatorPoseSeconds:round(leadPose),responderPoseSeconds:round(peerPose),initiatorPixels:round(walkA),responderPixels:round(walkB)});
        }
        if(kind==='cast'&&((amax-amin>=.30&&walkB>=10)||(bmax-bmin>=.30&&walkA>=10))){
            credit(t,'dive and partner movement',t.window.filter(f=>f.ad>=.30||f.bd>=.30||f.da>.12||f.db>.12),{
                initiatorDepthChange:round(amax-amin),responderDepthChange:round(bmax-bmin),initiatorPixels:round(walkA),responderPixels:round(walkB)});
        }
    }
    for(step=0;step<stepCount;step++){
        w.step(STEP,(step+1)*STEP*1000);
        const scene=w.cozy.scene,residents=w.residents;
        const social=residents.find(a=>a.state==='social'&&a.partner!==undefined&&visible(a)&&
            residents.some(b=>b.uid===a.partner&&visible(b)));
        talk[step]=Number(!!social);
        quiet[step]=Number(!scene&&!social&&!w.cozy.solos.size&&!w.cozy.airPrograms?.size&&
            !w.cozy.event&&!w.cozy.witnesses?.active.size&&!w.specials.busy);
        if(scene&&scene.cue>=0&&!w.specials.busy){
            const [lead,...peers]=scene.players;
            for(const peer of peers)pair(scene,lead.a,peer.a,lead,peer,'cast',scene.episode,scene.program?.id??scene.id);
        }
        if(!w.specials.busy)for(const r of w.cozy.witnesses?.active.values()??[]){
            if(!r.source||!r.reacted||!residents.includes(r.source)||!residents.includes(r.actor))continue;
            const sourceJob=w.cozy.solos.get(r.source.uid)??scene?.players.find(p=>p.a===r.source);
            if(sourceJob)pair(null,r.source,r.actor,sourceJob,r,'witness',r.episode,r.family);
        }
        for(const [key,t] of trackers)if(t.last!==step)trackers.delete(key);
    }
    const episodes=[...stories.values()].sort((a,b)=>a.start-b.start);
    const starts=new Set(episodes.map(e=>Math.floor(e.start/300))),nWindows=Math.ceil(hours*12);
    const noJoint=activity.map(k=>1-k);
    const gaps=episodes.slice(1).map((e,i)=>e.start-episodes[i].start);
    const output={source:'ordinary',preset:'natural',seed,hours,settings:w.cfg,revision,moduleSHA256,
        start:{stamp,season:'summer',hour:10},fruit,conversations:w.meetings,proposedCastsOrWitnesses:eligible.size,
        byCandidateFamily:proposed,episodes:episodes.length,mechanisms,families:familyTotals,startsInFiveMinutes:starts.size,
        windows:nWindows,attention:timeStats(activity,STEP),withoutJointAction:timeStats(noJoint,STEP),
        visibleConversation:timeStats(talk,STEP),quiet:timeStats(quiet,STEP),gapMedian:quantile(gaps,.5),gapP90:quantile(gaps,.9),
        episodesList:episodes};
    fs.writeFileSync(join(target,'natural-'+seed+'.json'),JSON.stringify(output)+'\n');
    console.error(seed,episodes.length,'strict joint episodes;',w.meetings,'conversations');
}
for(const seed of selected)run(seed);
