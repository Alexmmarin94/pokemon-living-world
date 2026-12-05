// Passive production-step observer. Run from either checkout; see LIVING_MEADOW_VALIDATION.md.
import fs from 'node:fs';
import { originalCasts, isExactCast } from '../dist/modules/original-casts.js';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const [build = '.', output = '/tmp/meadow-audit', hoursArg = '8', onlySeed, onlyPreset] = process.argv.slice(2);
const root = resolve(build), hours = Number(hoursArg);
if (!Number.isFinite(hours) || hours <= 0 || hours > 100) throw Error('Expected 0–100 active hours per seed.');
fs.mkdirSync(output, { recursive: true });
const load = name => import(pathToFileURL(join(root, 'dist/modules', name + '.js')));
const [{ World, STEP }, { settings }, { moments, leadMoments }, { fits }] = await Promise.all(
    ['world', 'settings', 'signatures', 'signature-phases'].map(load));
const read = file => JSON.parse(fs.readFileSync(join(root, 'dist', file)));
const map = read('art/map.json'), catalog = read('art/species.json');
const clips = read('local-assets/residents/gestures.json');
const ids = new Set(catalog.map(s => s.id));
const depthBytes = execFileSync('python3', [fileURLToPath(new URL('./meadow-occlusion.py', import.meta.url)), root]);
const depth = new Uint16Array(depthBytes.buffer, depthBytes.byteOffset, depthBytes.byteLength / 2);
const fingerprint = createHash('sha256');
for (const name of fs.readdirSync(join(root, 'dist/modules')).filter(n=>n.endsWith('.js')).sort()) {
    fingerprint.update(name).update(fs.readFileSync(join(root, 'dist/modules', name)));
}
const moduleSHA256 = fingerprint.digest('hex');
const revision = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const seeds = { natural: [4101,5200,6954,321,42,777,67081,90703], 'ultra-chill':[4100,5200,321,67081,90703], lively:[4102,5200,321,67081,90703] };
const blocked = new Set(['arrive','depart','hide','eat','approach','social','leap','submerge']);
const supportedPose = a => a.gesture && a.age - a.gesture.started < a.gesture.duration &&
    (!a.flight || a.state === 'perch') && !a.path.length && clips[a.species.id]?.[a.gesture.key]?.directions.includes(a.dir);
const add = (o,k,n = 1) => { o[k] = (o[k] ?? 0) + n; };
const median = (a,p) => a.length ? a.slice().sort((x,y) => x-y)[Math.floor((a.length-1)*p)] : null;
const small = n => Math.round(n * 100) / 100;
const visible = (a, left=0, right=512) => {
    if (!a || a.state === 'hide' || a.depth >= .6 || (a.shelterAlpha ?? 1) < .5) return false;
    const h = Math.max(6, a.species.size * .72), foot = a.y - a.altitude;
    let hits = 0;
    for (const f of [.17,.52,.86]) for (const dx of [-.22,0,.22]) {
        const x = Math.round(a.x + h * dx), y = Math.round(foot - h * f);
        if (x >= left && x < right && y >= 0 && y < 300 && (a.flight || depth[y*512+x] <= a.y)) hits++;
    }
    return hits >= 5;
};
function physical(before,after,beat) {
    if (after.pose !== -1 && before.pose !== after.pose) return 'pose';
    if (after.offset && (!before.offset || Math.hypot(before.offset.x-after.offset.x,before.offset.y-after.offset.y)>1)) return 'flight-lane';
    if (before.dance !== after.dance) return 'dance';
    if (before.snack !== after.snack && after.snack) return 'fruit';
    if (before.path !== after.path && after.path) return 'walk';
    if (before.dir !== after.dir) return 'face';
    if (before.state !== after.state && ['sleep','rest','surface','submerge','eat'].includes(after.state)) return 'body';
    return null;
}
// The contract predates the new informal alternatives in several P scenes.
const isExact=(id,source,actor)=>isExactCast(id,source.species.id,actor.species.id);
const isWitness=e=>e.label==='witness' && (e.specific || moments[e.id] || /^S\d{4}$/.test(e.id)) ||
    e.label==='pair' && !!moments[e.id] && !e.exact;
const zone = (w,a) => a.flight?'air':w.nav.isWater(a)?'water':a.x < 130?'grove':a.x>283?'bank':'meadow';

function run(preset,seed) {
    const climate = process.env.MEADOW_CLIMATE;
    const cases = { 'winter-night':{hour:22,weather:'clear',season:'winter'},
        'spring-dawn':{hour:7,weather:'drizzle',season:'spring'}, 'autumn-dusk':{hour:18.5,weather:'mist',season:'autumn'} };
    if (climate && !cases[climate]) throw Error('Unknown diagnostic climate.');
    const c = cases[climate];
    const cfg = settings({preset,seed,...(c && {hour:c.hour,weather:c.weather,time:'fixed'})}), w = new World(map,catalog,cfg,0,ids);
    if(c) w.env.season.preview = c.season;
    const startSeason = w.env.season.blend.from, startHour = w.env.hour, startWeather = w.env.weather;
    const trace = process.env.MEADOW_AUDIT_TRACE ? fs.openSync(join(output, preset+'-'+seed+'.trace.jsonl'), 'w') : undefined;
    const facingRow=a=>a.lane!=='air'&&w.nav.isWater(a)?a.swimDir:a.dir;
    const body=(a,p)=>({dir:facingRow(a), state:a.state,
        pose:(!w.nav.isWater(a)||a.flight)&&supportedPose(a)?a.gesture.started:-1,
        path:p?.path?.at(-1)??a.path.at(-1), offset:p?.offset, dance:!!a.dance, snack:a.snack});
    const slots = Math.ceil(hours * 12), nsec = Math.ceil(hours*3600);
    const windows = Array.from({length:slots},()=>({})), attention = new Uint8Array(nsec), quiet = new Uint8Array(nsec).fill(1);
    const opportunities = {}, partnerOpportunities = {}, visits={}, occupancy = {}, episodes=[], allHomes=[], reunions=[], memoryStats={};
    const soloSpecies={}, availableSpecies={}, socialSeconds={}, casts={}, rejection={}, seenIdentity=new Set();
    const completedReunions = new Set(), opportunitiesWithinTwo = new Set();
    const begun = new Map(), ages = [], oldWindows=new Set(), historical={};
    const neighbors = new Map(w.residents.filter(a=>a.identity).map(a=>[a.identity,a.uid])), homeTrack=new Map();
    const friendReport={returningVisits:0, homeRevisits:0, recognitions:0, opportunities:0};
    const samples = new Map(), pendingSignals=new Map();
    for(const id of neighbors.keys())seenIdentity.add(id);
    const sceneEvents=new WeakMap(), eventRows=new Map(), live=new Set(), poseSolo={};
    const qualifiedTime = new Map(), croppedTime = new Map();
    const beforeTick=new Map(), stages={}, attempts={}, matchingAttempts={}, accepted={}, ecologicalGates={};
    const logTrace=(stage,detail)=>{
        if(trace!==undefined)fs.writeSync(trace,JSON.stringify({time:w.time,stage,...detail})+'\n');
    };
    let probe=0;
    const startPair=w.cozy.startPair.bind(w.cozy);
    w.cozy.startPair=(world,actors,style,id,anchor)=>{
        add(attempts,id);
        if(actors[0]&&actors.slice(1).some(b=>isExact(id,actors[0],b)))add(matchingAttempts,id);
        const detail={probe:++probe,family:id,actors:actors.map(a=>a.uid)};
        logTrace('opportunity',detail);
        const obtained=startPair(world,actors,style,id,anchor);
        if(obtained){
            add(accepted,id);
            logTrace('path-accepted',{...detail,episode:w.cozy.scene?.episode??detail.probe});
        } else logTrace('cast-rejected',{...detail,reason:'cast-or-route-unavailable'});
        return obtained;
    };
    const register=(id, a, peer, label, parent)=>{
        const e={n:episodes.length, group:parent??'track-'+episodes.length, id, label, lead:a.species.id, peer:peer.species.id, uid:a.uid,
            otherUid:peer.uid, zone:zone(w,a), init:w.time, cues:[], first:null, last:null, seconds:0,
            visibleBins:{}, cropped:0, point:[Math.round(a.x),Math.round(a.y)], regular:!!(a.regular||peer.regular)};
        episodes.push(e);return e;
    };
    const seenCue=(e,stage,kind)=> {
        if(e.cues.length<30)e.cues.push([w.time,stage,kind??'']);
    };
    const additionalRoles=new Map();
    const arm=(e,a,b,kind,span=4)=>{
        if (!kind || a===b) return;
        if(b.uid!==e.otherUid){
            const key=e.group+'/'+b.uid;
            let role=additionalRoles.get(key);
            if(!role){
                role=register(e.id,a,b,e.label,e.group);
                role.cues=e.cues.filter(c=>c[1]==='signal'||c[1]==='arrival');
                additionalRoles.set(key,role);
            }
            e=role;
        }
        e.response??=w.time;
        e.kind??=kind;
        e.a=a;e.b=b;e.through=w.time+span;
        e.readable={kind,x:b.x,y:b.y,dir:facingRow(b),state:b.state,pose:b.gesture?.started};
        logTrace('response-verified',{episode:e.group,source:a.uid,actor:b.uid,kind,point:[b.x,b.y]});
        if(!e.cues.some(v=>v[1]==='response'))seenCue(e,'response',kind);
        live.add(e);
    };
    // Probe the same beat function on both builds: verify the participant's
    // body, route or orientation actually changed during its assigned turn.
    const advance=w.cozy.advanceProgram.bind(w.cozy);
    w.cozy.advanceProgram=(world,program,dt,apply)=>advance(world,program,dt,(beat,i)=>{
        const s=w.cozy.scene, p=s?.program===program ? s.players[beat.role??0] : null;
        if(!p||s.players.length<2) return apply(beat,i);
        const first=s.players[0].a, b=p.a, before=body(b,p);
        let row=sceneEvents.get(s);
        if(!row){
            const other=s.players[1].a, id=moments[program.id]?program.id:s.id;
            row=register(id,first,other,'pair',s.episode);
            seenCue(row,'arrival');
            sceneEvents.set(s,row);
        }
        apply(beat,i);
        if(b===first){
            if(!visible(first))return;
            // A movement, an emitted cue, a visible object, or an intentional hold.
            if(physical(before,body(b,p))||beat.effect || beat.cue==='object'&&s.object || beat.face || beat.cue==='look')
                seenCue(row,'signal',beat.pose??beat.cue??beat.effect??beat.face);
            return;
        }
        const kind=physical(before,body(b,p),beat);
        if(!kind || !row.cues.some(v=>v[1]==='signal') || !visible(first))return;
        arm(row,first,b,kind,kind==='pose'?b.gesture.duration:kind==='walk'?4:4);
    });
    const flightStart=new Map();
    if(w.cozy.witnesses?.air){
        const air=w.cozy.witnesses.air.bind(w.cozy.witnesses);
        w.cozy.witnesses.air=(world,a)=>{
            // Measure only the extra arc applied after the ordinary flight plan.
            if(!w.cozy.witnesses.active.has(a.uid))return air(world,a);
            flightStart.set(a.uid,{x:a.x,y:a.y,dir:a.dir});
            const result=air(world,a);
            flightStart.delete(a.uid);
            return result;
        };
    }
    w.cozy.observe=ev=>{
        const {stage,episode,family,source,actor,kind}=ev;
        add(stages,stage);
        if(stage==='abort')add(rejection,ev.reason??'unspecified');
        if(trace!==undefined)fs.writeSync(trace,JSON.stringify({time:w.time,episode,stage,family,
            source:source?.uid, actor:actor?.uid, kind, reason:ev.reason, point:ev.point})+'\n');
        if(episode===undefined)return;
        if(stage==='signal' && source && visible(source) && !actor)pendingSignals.set(episode,[w.time,stage,kind]);
        if(pendingSignals.size>64)pendingSignals.delete(pendingSignals.keys().next().value);
        const scene=w.cozy.scene;
        const isPair=scene?.episode===episode && (!actor || scene.players.some(p=>p.a===actor));
        if(isPair){
            const row=sceneEvents.get(scene);
            if(row)seenCue(row,stage,kind);
            return;
        }
        if(!source?.species || !actor?.species || source===actor)return;
        const key=episode+'/'+actor.uid;
        let e=eventRows.get(key);
        if(!e) {
            e=register(family,source,actor,'witness',episode);
            e.specific=!!ev.specific;
            const signal=pendingSignals.get(episode);
            if(signal)e.cues.push(signal);
            eventRows.set(key,e);
        }
        seenCue(e,stage,kind);
        if((stage==='response'||stage==='route'||stage==='consequence') && e.cues.some(v=>v[1]==='signal') && visible(source)) {
            const prior=beforeTick.get(actor.uid), now=body(actor);
            const flight=flightStart.get(actor.uid);
            const arc=flight && Math.hypot(actor.x-flight.x,actor.y-flight.y)>=1;
            const change=arc?'flight-lane':prior && (physical(prior,now) || (prior.path && !now.path ? 'stop' : null));
            if(change)arm(e,source,actor,change,4);
        }
        if(stage==='abort'||stage==='finish'){
            e.end=w.time;e.reason=ev.reason??stage;live.delete(e);delete e.a;delete e.b;
            eventRows.delete(key);
        }
    };
    if(w.cozy.stepFire){
        const byFire=w.cozy.stepFire.bind(w.cozy);
        w.cozy.stepFire=(world,scene,dt)=>{
            const guests=scene.players.slice(1).map(p=>[p,body(p.a,p)]);
            const result=byFire(world,scene,dt);
            const fire=w.cozy.event?.fire;
            if(!fire || fire.kindled<=0 || !visible(scene.players[0].a))return result;
            for(const [p,before] of guests){
                const change=physical(before,body(p.a,p));
                if(!change || !['rest','sleep'].includes(p.a.state))continue;
                let row=sceneEvents.get(scene);
                if(!row){
                    row=register(scene.id,scene.players[0].a,p.a,'pair',scene.episode);
                    seenCue(row,'signal','lit-fire');
                    sceneEvents.set(scene,row);
                }
                arm(row,scene.players[0].a,p.a,change);
            }
            return result;
        };
    }
    if(w.neighbors)w.neighbors.observe=ev=>{
        const a=ev.actor, b=ev.other, key=a.identity;
        add(memoryStats,ev.kind);
        if(ev.kind==='visit'||ev.kind==='restore') {
            if(neighbors.has(key)&&neighbors.get(key)!==a.uid){
                friendReport.returningVisits++;
                if(w.time<=2*cfg.cycleMinutes*60)add(friendReport,'twoCycle_returnVisits');
            }
            seenIdentity.add(key);
            neighbors.set(key,a.uid);
        }
        if(ev.kind==='home') {
            const h=homeTrack.get(key), cycle=Math.floor(w.time/(cfg.cycleMinutes*60));
            if(h && h.uid!==a.uid && h.cycle!==cycle && Math.hypot(ev.point.x-h.x,ev.point.y-h.y)<18) {
                friendReport.homeRevisits++;
                if(w.time<=2*cfg.cycleMinutes*60)add(friendReport,'twoCycle_homeRevisits');
                if(allHomes.length<16)allHomes.push({time:w.time,cycle,identity:key,actor:a.uid,prior:h.uid,point:[ev.point.x,ev.point.y]});
            }
            homeTrack.set(key,{...ev.point,uid:a.uid,cycle});
        }
        if(ev.kind==='opportunity'){
            const pair=[a.uid,b.uid].sort((x,y)=>x-y).join('/');
            if(!samples.has(pair)){samples.set(pair,true);friendReport.opportunities++;}
            if(w.time<=2*cfg.cycleMinutes*60)opportunitiesWithinTwo.add(pair);
        }
        if(ev.kind==='recognition'){
            const pair=[a.uid,b.uid].sort((x,y)=>x-y).join('/');
            if(completedReunions.has(pair))return;
            completedReunions.add(pair);
            friendReport.recognitions++;
            if(reunions.length<35)reunions.push({time:w.time,identity:key,actor:a.uid,species:a.species.id,
                peerIdentity:b.identity,peerActor:b.uid,peerSpecies:b.species.id,point:[ev.point.x,ev.point.y],
                state:a.state,goal:a.path.at(-1),pastVisits:w.neighbors.records.get(key)?.visits,priorBond:w.neighbors.records.get(key)?.bonds.find(link=>link.peer===b.identity)});
        }
        if(w.time<=2*cfg.cycleMinutes*60) add(friendReport,'twoCycle_'+ev.kind);
    };
    let histScene, lastScene, soloActive = new Map();
    const arrivals=new WeakMap();
    for(let i=0;i<Math.floor(hours*3600/STEP);i++){
        beforeTick.clear();
        if(w.cozy.witnesses?.active.size)for(const reaction of w.cozy.witnesses.active.values()){
            const a=reaction.actor;
            if(a)beforeTick.set(a.uid,body(a));
        }
        w.step(STEP,(i+1)*STEP*1000);
        const sec=Math.floor((w.time-STEP)), bin=Math.floor(sec/300), scene=w.cozy.scene;
        if(trace!==undefined&&scene){
            const seen=arrivals.get(scene)??new Set();
            for(const p of scene.players)if(!p.path.length&&!seen.has(p.a.uid)){
                seen.add(p.a.uid);
                logTrace('actor-arrived',{episode:scene.episode,actor:p.a.uid,point:[p.a.x,p.a.y]});
            }
            arrivals.set(scene,seen);
        }
        if(scene?.cue>=0) {
            if(scene!==histScene){add(historical,scene.id);histScene=scene;}
            if(moments[scene.id])oldWindows.add(bin);
        }
        if(lastScene&&lastScene!==scene) {
            const e=sceneEvents.get(lastScene);
            if(e){ e.end=w.time; live.delete(e); delete e.a; delete e.b; }
        }
        lastScene=scene;
        if(frameActivity(w,scene))attention[sec]=1;
        if(scene||w.residents.some(a=>a.state==='social'||a.state==='approach')||live.size||w.specials.busy)quiet[sec]=0;
        for(const e of live){
            if(w.time>e.through||!w.residents.includes(e.a)||!w.residents.includes(e.b)){live.delete(e);delete e.a;delete e.b;continue;}
            if(!visible(e.a)||!visible(e.b))continue;
            const r=e.readable, actor=e.b;
            if(r.kind==='face'&&facingRow(actor)!==r.dir || r.kind==='stop'&&actor.path.length ||
                r.kind==='body'&&actor.state!==r.state || r.kind==='dance'&&!actor.dance ||
                r.kind==='walk'&&Math.hypot(actor.x-r.x,actor.y-r.y)<.8 ||
                r.kind==='pose'&&(!supportedPose(actor)||actor.gesture.started!==r.pose))continue;
            e.first??=w.time;e.last=w.time;e.seconds+=STEP;
            if(e.seconds===2)logTrace('onscreen-2s',{episode:e.group,source:e.a.uid,actor:e.b.uid,kind:e.kind});
            add(e.visibleBins,bin,STEP);
            // Portrait Fill at 390 × 844 exposes this centered logical interval.
            const half=390/(844/300)/2;
            if(!visible(e.a,256-half,256+half)||!visible(e.b,256-half,256+half))e.cropped+=STEP;
            e.exact||=e.label==='pair' && isExact(e.id,e.a,e.b);
            if(e.exact || isWitness(e)){
                const row=qualifiedTime.get(e.group)??{visible:{},exact:{},duration:0, first:w.time};
                if(row.stamp!==i){add(row.visible,bin,STEP);row.duration+=STEP;row.stamp=i;}
                if(e.exact&&row.exactStamp!==i){add(row.exact,bin,STEP);row.exactStamp=i;}
                if(!visible(e.a,256-half,256+half)||!visible(e.b,256-half,256+half)){
                    const clip=croppedTime.get(e.group)??{duration:0};
                    if(clip.stamp!==i){clip.stamp=i;clip.duration+=STEP;}
                    croppedTime.set(e.group,clip);
                }
                qualifiedTime.set(e.group,row);
            }
        }
        if(i%8)continue;
        const living=new Set(w.residents.map(a=>a.uid));
        for(const [uid,v] of begun)if(!living.has(uid)){ages.push(w.time-v);begun.delete(uid);}
        const seenP=new Set(),seenPair=new Set();
        for(const a of w.residents){
            if(!begun.has(a.uid)){begun.set(a.uid,w.time);add(visits,a.species.id);}
            if(!visible(a))continue;
            const z=zone(w,a);
            (occupancy[z]??=new Set()).add(a.species.id);
            if(blocked.has(a.state)||a.berry!==undefined||w.cozy.owns(a))continue;
            add(availableSpecies,a.species.id);
            if(w.residents.some(b=>a!==b&&visible(b)&&!blocked.has(b.state)&&!w.cozy.owns(b)&&Math.hypot(a.x-b.x,a.y-b.y)<(a.flight||b.flight?115:81)))add(socialSeconds,a.species.id);
            for(const id of leadMoments.get(a.species.id)??[]){
                if(!fits(w,id,a))continue;
                seenP.add(id);
                if(!originalCasts[id]?.leads.includes(a.species.id))continue;
                const gates=ecologicalGates[id]??={};
                const partners=w.residents.filter(b=>b!==a&&originalCasts[id].partners.includes(b.species.id));
                const available=partners.filter(b=>visible(b)&&!blocked.has(b.state)&&!w.cozy.owns(b));
                if(!partners.length)add(gates,'original partner absent');
                else if(!available.length)add(gates,'partner busy or hidden');
                else if(available.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<(a.flight||b.flight?115:81)))seenPair.add(id);
                else add(gates,'outside perception radius');
            }
        }
        for(const id of seenP)add(opportunities,id);
        for(const id of seenPair)add(partnerOpportunities,id);
        for(const [uid,j] of w.cozy.solos)if(j.program?.cursor>0&&soloActive.get(uid)!==j&&visible(j.a)){soloActive.set(uid,j);add(poseSolo,j.program.id);add(soloSpecies,j.a.species.id);}
        for(const uid of soloActive.keys())if(!w.cozy.solos.has(uid))soloActive.delete(uid);
    }
    function frameActivity(w,s) {
        if(w.specials.busy)return false;
        // Salient foreground proxy. Quiet company and simple walking are excluded.
        return w.residents.some(a=>(a.state==='social'||a.dance||supportedPose(a)&&a.gesture.key!=='Sit')&&visible(a))||
            w.fx.items.some(f=>['surprise','spark','sonar','note','heart','question','dream'].includes(f.kind));
    }
    const starts={},responseKinds={},perSpecies={},gaps=[];
    const credited = new Set(), distinctiveGroups=new Set(), exactGroups=new Set(), witnessGroups=new Set(), routineGroups=new Set();
    friendReport.twoCycle_opportunityPairs=opportunitiesWithinTwo.size;
    friendReport.distinctIdentities=seenIdentity.size;
    let regularEpisodes=0, previous=null;
    for(const e of episodes) {
        delete e.a;delete e.b;
        if(e.seconds<2)continue;
        const distinct=e.exact || isWitness(e);
        e.distinct=!!distinct;
        if(e.exact&&!exactGroups.has(e.group)){exactGroups.add(e.group);add(casts,e.id);}
        if(isWitness(e))witnessGroups.add(e.group);
        if(distinct)distinctiveGroups.add(e.group);
        if(!distinct && e.label==='pair')routineGroups.add(e.group);
        if(!distinct && e.label==='witness' || credited.has(e.group)) continue;
        credited.add(e.group);
        add(starts,e.id);add(responseKinds,e.kind);
        add(perSpecies,e.lead);regularEpisodes+=Number(e.regular);

    }
    const durations=[];
    for(const e of [...qualifiedTime.values()].filter(e=>e.duration>=2).sort((a,b)=>a.first-b.first)){
        durations.push(e.duration);
        if(previous!==null)gaps.push(e.first-previous);
        previous=e.first;
        for(const [j,n] of Object.entries(e.visible))if(n>=2){
            windows[j].distinct=true;
            if(Math.floor((e.first-STEP)/300)===+j)windows[j].start=true;
        }
        for(const [j,n] of Object.entries(e.exact))if(n>=2)windows[j].exact=true;
    }
    const eligible=episodes.filter(e=>e.seconds>=2), total=windows.length;
    const repeats={}, countedFamily=new Set();let lastFamily, repeatNeighbors=0;
    for(const e of eligible.filter(e=>e.distinct).sort((a,b)=>a.first-b.first)){
        if(countedFamily.has(e.group))continue;
        countedFamily.add(e.group);
        if(lastFamily===e.id)repeatNeighbors++;
        lastFamily=e.id;add(repeats,e.id);
    }
    const metrics={hours,conversations:w.meetings, historicalScenes:historical,historicalPWindows:oldWindows.size,
        strictExact:exactGroups.size, witnessed:witnessGroups.size, routines:routineGroups.size, union:credited.size,
        distinctiveEpisodes:distinctiveGroups.size, exactFamilies:casts, repeatNeighbors, distinctiveFamilies:repeats,
        exactWindows:windows.filter(k=>k.exact).length, distinctiveWindows:windows.filter(k=>k.distinct).length,
        continuationOnly:windows.filter(k=>k.distinct&&!k.start).length,totalWindows:total,
        foregroundSeconds:attention.reduce((n,k)=>n+k,0),recognizableSeconds:small(durations.reduce((a,b)=>a+b,0)), durationP50:median(durations,.5),durationP90:median(durations,.9),
        gapMedian:median(gaps,.5),gapP90:median(gaps,.9),visits:ages.length,visitP50:median(ages,.5),visitP90:median(ages,.9),
        topFamilies:Object.entries(starts).sort((a,b)=>b[1]-a[1]).slice(0,3),responseKinds,regularEpisodes,
        opportunities,partnerOpportunities,perSpecies,visitsBySpecies:visits,soloPrograms:poseSolo,soloSpecies,availableSpecies,socialSeconds,rejection,
        croppedSeconds:small([...croppedTime.entries()].reduce((n,[k,v])=>n+((qualifiedTime.get(k)?.duration??0)>=2?v.duration:0),0)), stages, attempts, matchingAttempts, accepted, ecologicalGates,
        reunionExamples:reunions, zones:Object.fromEntries(Object.entries(occupancy).map(([z,s])=>[z,s.size])),friendReport,memoryStats,homeExamples:allHomes};
    const controls=[];
    for(const m of [30,60,90,120]){
        for(let t=m*60;t+54<quiet.length;t++){
            if(quiet.slice(t,t+54).every(Boolean)){controls.push(t);break;}
        }
    }
    const sample=eligible.map(({id,group,label,zone,lead,peer,uid,otherUid,init,first,last,cues,kind,exact,regular,seconds,distinct})=>
        ({id,group,label,zone,lead,peer,uid,otherUid,init,first,last,cues,kind,exact,regular,seconds,distinct}));
    const row={preset,seed,revision,moduleSHA256,stamp:0,startSeason,startHour,startWeather,source:climate??'ordinary',settings:cfg,metrics,controls};
    if(trace!==undefined)fs.closeSync(trace);
    fs.writeFileSync(join(output,preset+'-'+seed+'.json'),JSON.stringify(row)+'\n');
    fs.writeFileSync(join(output,preset+'-'+seed+'.episodes.json'),JSON.stringify(sample)+'\n');
    console.error(preset,seed,'distinct / exact / all windows',metrics.distinctiveWindows,metrics.exactWindows,total);
}
for(const [preset,values] of Object.entries(seeds)){
    if(onlyPreset&&preset!==onlyPreset)continue;
    for(const seed of values)if(!onlySeed||seed===Number(onlySeed))run(preset,seed);
}
