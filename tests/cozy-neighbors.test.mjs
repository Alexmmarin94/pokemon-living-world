import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { previewAir, previewResident } from '../dist/modules/cozy-preview.js';
import { cleanCozy } from '../dist/modules/cozy-scenes.js';
import { branches } from '../dist/modules/orchard.js';
import { signaturePreview } from '../dist/modules/signature-preview.js';

const read = p => JSON.parse(fs.readFileSync(new URL('../public/art/' + p + '.json', import.meta.url)));
const map = read('map'), species = read('species'), shiny = new Set(species.map(s => s.id));
const stamp = Date.UTC(2026, 11, 5, 15);
function create(extra = {}, saved) {
    const w = new World(map, species, settings({seed: 5200, time:'fixed', hour:14, weather:'clear', ...extra}), stamp, shiny, saved);
    w.residents.length = 0;
    return w;
}
function until(w, ready, limit = 80) {
    for(let i=0; i<limit/STEP && !ready(); i++) w.step(STEP, stamp+w.time*1000);
    assert.ok(ready());
}

test('All six actual trees pass their individual cultivar, occupied branch and fixed world origin to the eating resident', () => {
    for(const [tree,coords] of map.berries.entries()) {
        const w = create({weather:tree%2 ? 'rain':'clear'}), [x,y] = coords;
        const a = previewResident(w,25,tree === 3 ? 265 : x+9,tree === 3 ? 276 : y+6,'land');
        w.env.orchard.growth.fill(.1);
        w.env.orchard.growth[tree] = 1;
        const crop = w.env.orchard.crops[tree];
        crop.picked = tree%3;
        const slot = crop.picked, kind = crop.kind;
        assert.ok(w.cozy.startSolo(w,a,'forage',{id:'G-02',beats:[],length:8,elapsed:0,cursor:0}));
        until(w,()=>a.state==='eat');
        assert.equal(w.env.orchard.bites,1);
        assert.deepEqual(a.snack,{tree,slot,kind,origin:{ x:x+branches[slot][0],y:y+branches[slot][1] }});
        assert.equal(a.timeLeft, 2.4);
        for (let i = 0; i < 8; i++) w.step(STEP, stamp+w.time*1000);
        assert.equal(a.timeLeft, 1.4);
        until(w, () => a.state !== 'eat', 2);
        assert.equal(w.env.orchard.bites, 1);
    }
});

test('Two picnic guests can use the one ripe tree or wait at its last fruit without spending an extra unit', () => {
    for(const remaining of [1,2]) {
        const w = create();
        const a = previewResident(w,25,63,208,'land'), b = previewResident(w,417,91,213,'land');
        const tree=0;
        w.env.orchard.growth.fill(.1);
        w.env.orchard.growth[tree]=1;
        w.env.orchard.crops[tree].picked=3-remaining;
        assert.ok(w.cozy.startPair(w,[a,b],'gift','G-24',{x:64,y:208}));
        until(w,()=>w.cozy.completed.has('G-24'));
        assert.equal(w.env.orchard.bites,remaining);
        assert.equal(w.env.orchard.ready(tree),false);
        assert.ok(a.berry===undefined && b.berry===undefined);
        assert.ok(a.state==='rest' && b.state==='rest' && Math.min(a.timeLeft,b.timeLeft)>20);
    }
});

test('A carried fruit dropped by an interruption keeps its source tree; one later recipient eats from the saved patch of grass', () => {
    const w = create({weather:'rain'});
    const donor=previewResident(w,417,201,275,'land');
    w.env.orchard.growth.fill(.1);w.env.orchard.growth[2]=1;w.env.orchard.crops[2].picked=1;
    assert.ok(w.cozy.startSolo(w,donor,'gift'));
    until(w,()=>w.cozy.gifts.some(g=>g.carrying));
    w.cozy.yieldToVisitor(w);
    const snapshot=cleanCozy(w.cozy.snapshot(w));
    assert.equal(snapshot.gifts.length,1);
    const drop=snapshot.gifts[0];
    assert.equal(drop.tree,2);assert.equal(drop.slot,1);
    assert.equal(drop.carrying,undefined);
    const v=create({}, {habitat:{...w.env.snapshot(),cozy:snapshot},offline:0});
    assert.deepEqual(v.cozy.gifts,snapshot.gifts);
    const eater=previewResident(v,417,drop.x+4,drop.y,'land');
    const other=previewResident(v,25,drop.x+20,drop.y+6,'land');
    assert.ok(v.cozy.startSolo(v,eater,'gift'));
    assert.equal(v.cozy.startSolo(v,other,'gift'),false);
    until(v,()=>eater.state==='eat');
    assert.deepEqual(eater.snack,{tree:2,slot:1,kind:drop.kind,origin:{x:drop.x,y:drop.y}});
    assert.equal(v.cozy.gifts.length,0);
    assert.equal(v.env.orchard.bites,0);
});

test('Only receptive witnesses notice a real cue, alter a route and resume the original reachable destination', () => {
    const w = create();
    const source=previewResident(w,393,224,174,'land');
    const walker=previewResident(w,133,250,176,'land'), sleeping=previewResident(w,831,229,182,'land');
    sleeping.state='sleep';sleeping.timeLeft=99;
    walker.path = w.nav.route(walker, {x:270,y:184},'land');
    walker.state='walk';
    const dest={...walker.path.at(-1)};
    const events=[];
    w.cozy.observe=e=>events.push(e);
    assert.ok(w.cozy.notice(w,source,'stumble','P-12',source));
    assert.equal(w.cozy.witnesses.active.size,1);
    assert.ok(w.cozy.witnesses.active.has(walker.uid));
    until(w,()=>events.some(e=>e.stage==='consequence'));
    assert.ok(events.some(e=>e.stage==='response' && e.actor===walker));
    assert.ok(w.cozy.recentScare(walker));
    assert.equal(sleeping.state,'sleep');
    until(w,()=>!w.cozy.witnesses.active.has(walker.uid));
    assert.ok(walker.path.length && Math.hypot(walker.path.at(-1).x-dest.x,walker.path.at(-1).y-dest.y)<3);
});

test('A workshop leaves one bounded, recoverable object while releasing both individual reservations', () => {
    const w=create();
    signaturePreview(w,'signature-pair',new URLSearchParams({scene:'G-20'}));
    until(w,()=>w.cozy.completed.has('G-20'));
    assert.equal(w.cozy.objects.length,0);
    assert.equal(w.cozy.traces.length,1);
    const [trace]=w.cozy.traces;
    assert.ok(w.nav.can(w.nav.index(trace),'land') && trace.left>30 && trace.left<=100);
    assert.equal(cleanCozy(w.cozy.snapshot(w)).traces[0].kind,trace.kind);
    until(w,()=>!w.cozy.traces.includes(trace),102);
    assert.equal(cleanCozy({...w.cozy.snapshot(w),traces:[{kind:'twig',x:Infinity,y:8,left:3}]}).traces.length,0);
});


test('An unfamiliar ground listener crosses a readable stretch after a passing call or a light, then resumes its old goal', () => {
    for (const kind of ['call','light']) {
        const w = create();
        const source = previewResident(w, kind==='call' ? 16 : 170, 214, 166, kind==='call' ? 'air':'water');
        // Use the actual edge-to-edge flight for the call. A near-bank light is
        // stationary during the glance, just as a surfaced Lanturn can be.
        if (kind==='call') previewAir(source,217,164,28);
        else Object.assign(source,w.nav.nearest({x:342,y:169},'water'),{timeLeft:45});
        const point = kind==='call' ? {x:244,y:170} : {x:308,y:180};
        const actor = previewResident(w,133,point.x,point.y,'land');
        actor.path = w.nav.route(actor, w.nav.nearest({x:actor.x-20,y:actor.y+9},'land'),'land');
        const priorGoal = {...actor.path.at(-1)};
        actor.state='walk';
        const events=[];
        w.cozy.observe=e=>events.push({...e,x:actor.x,y:actor.y});
        assert.equal(w.neighbors.familiar(actor,source),false);
        assert.ok(w.cozy.notice(w,source,kind,kind==='call'?'G-13':'G-19',source));
        assert.equal(w.cozy.witnesses.preparingReply(w.time),true);
        until(w,()=>events.some(e=>e.stage==='consequence'));
        assert.ok(events.some(e=>e.stage==='response' && e.reason==='approached'));
        const turn = events.find(e=>e.stage==='route');
        assert.ok(turn && Math.hypot(actor.x-turn.x,actor.y-turn.y)>=11);
        assert.ok(!w.nav.isWater(actor) && !w.cozy.witnesses.preparingReply(w.time+6));
        until(w,()=>!w.cozy.witnesses.active.has(actor.uid));
        assert.ok(actor.path.length && Math.hypot(actor.path.at(-1).x-priorGoal.x,actor.path.at(-1).y-priorGoal.y)<3);
    }
});
