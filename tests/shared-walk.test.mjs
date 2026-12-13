import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { signaturePreview } from '../dist/modules/signature-preview.js';
import { previewResident } from '../dist/modules/cozy-preview.js';

const json = name => JSON.parse(fs.readFileSync(new URL('../public/art/'+name+'.json',import.meta.url)));
const map=json('map'), species=json('species'), shiny=new Set(species.map(s=>s.id));
const stamp=Date.UTC(2026,11,5,14);
function make(extra={}) {
    return new World(map,species,settings({ seed:5200,time:'fixed',hour:14,weather:'clear',...extra }),stamp,shiny);
}
function tick(w) { w.step(STEP,stamp+w.time*1000); }
const coordinates = p => ({x:p.x,y:p.y});
const gap = (p,q) => Math.hypot(p.x-q.x,p.y-q.y);

for (const id of ['G-04','G-29']) test(id+' travels as a visibly separated pair through real, simultaneous changes in position', () => {
    const w=make();
    signaturePreview(w,'signature-pair',new URLSearchParams({scene:id}));
    const scene=w.cozy.scene;
    assert.equal(scene?.id,id);
    const actors=scene.players.map(p=>p.a), before=actors.map(coordinates);
    const targets=scene.players.map(p=>p.resume), total=[0,0], together=[0,0], first=[];
    let aligned=0, minimum=Infinity;
    for(let i=0;i<60/STEP && w.cozy.scene===scene;i++) {
        const {leg,lead}=scene.walk;
        const prior=actors.map(coordinates);
        tick(w);
        const delta=actors.map((a,j)=>({x:a.x-prior[j].x,y:a.y-prior[j].y}));
        const lengths=delta.map(p=>Math.hypot(p.x,p.y));
        lengths.forEach((v,j)=>total[j]+=v);
        if (!first[leg] && lengths.some(d=>d>.05)) {
            first[leg]={role:lengths.indexOf(Math.max(...lengths)),lead};
        }
        minimum=Math.min(minimum,gap(actors[0],actors[1]));
        if (lengths.every(v=>v>.05) && delta[0].x*delta[1].x+delta[0].y*delta[1].y > lengths[0]*lengths[1]*.45) {
            aligned+=STEP;
            lengths.forEach((n,j)=>together[j]+=n);
        }
        for(const actor of actors) assert.ok(w.nav.can(w.nav.index(actor),'land') && !w.nav.isWater(actor));
    }
    assert.ok(w.cozy.completed.has(id));
    assert.deepEqual(first.map(p=>p.role),id==='G-04'?[0,1]:[0]);
    assert.ok(aligned>=3.5 && together.every(n=>n>=18),JSON.stringify({id,aligned,together}));
    assert.ok(minimum>=Math.max(14,(actors[0].species.size+actors[1].species.size)*.33));
    assert.ok(total.every(n=>n>=(id==='G-04'?54:28)));
    if (id==='G-29') assert.ok(gap(actors[0],targets[0])<2);
    const companion=actors[1];
    assert.ok(companion.path.length && gap(companion.path.at(-1),before[1])<3);
    assert.ok(!w.cozy.owns(actors[0]) && !w.cozy.owns(companion));
});

test('Poochyena and Spheal detour when their chase converges at a bend', () => {
    const w=make();
    w.residents.length=0;
    const a=previewResident(w,261,228,172,'land'), b=previewResident(w,363,251,180,'land');
    assert.ok(w.cozy.startPair(w,[a,b],'greet','G-04'));
    const scene=w.cozy.scene;
    // At this bend both next steps approached the other partner. Two independent
    // collision checks used to keep the pair in place for the entire scene.
    Object.assign(scene.walk,{stage:'travel',joined:true,replied:true});
    Object.assign(a,{x:97.5,y:177.5});
    Object.assign(b,{x:106.5,y:191});
    scene.players[0].path=[{x:100,y:180},{x:108,y:188},{x:116,y:196}];
    scene.players[1].path=[{x:116,y:180},{x:124,y:172}];
    const before=[coordinates(a),coordinates(b)];
    for (let i=0;i<1/STEP;i++) {
        tick(w);
        assert.ok(gap(a,b)>12);
    }
    assert.ok(Math.max(gap(a,before[0]),gap(b,before[1]))>3,'One partner can take a side route');
});

test('The pair keeps both original paths when there is no walkable stretch and releases a play route on interruption', () => {
    const w=make();
    w.residents.length=0;
    const a=previewResident(w,427,228,172,'land'), b=previewResident(w,831,251,180,'land');
    const old=[w.nav.nearest({x:a.x+7,y:a.y},'land')];
    a.path=old;
    assert.equal(w.cozy.startPair(w,[a,b],'affection','G-29'),false);
    assert.equal(a.path,old);
    assert.equal(w.cozy.owns(a),false);
    assert.ok(w.cozy.startPair(w,[a,b],'greet','G-04'));
    for(let i=0;i<40;i++) tick(w);
    const p=coordinates(a);
    w.cfg.events=0;
    tick(w);
    assert.equal(w.cozy.scene,undefined);
    assert.ok(!w.cozy.completed.has('G-04') && !w.cozy.owns(a) && !w.cozy.owns(b));
    assert.ok(gap(a,p)<3);
});

test('Each player reaches the real leaf before sending it back across the grass', () => {
    const w=make();
    signaturePreview(w,'signature-pair',new URLSearchParams({scene:'G-28'}));
    const s=w.cozy.scene, leaf=s?.leaf;
    assert.ok(leaf && s.object===leaf.object);
    const actors=s.players.map(p=>p.a), initial=actors.map(coordinates);
    let touch, highest=0;
    const contacts=[], travelled=[0,0];
    for(let i=0;i<32/STEP && w.cozy.scene===s;i++) {
        const before=coordinates(s.object), stage=leaf.stage;
        tick(w);
        if (leaf.lastTouch!==touch) {
            touch=leaf.lastTouch;
            const actor=actors.find(a=>a.uid===touch.uid);
            assert.ok(gap(actor,s.object)<=12);
            contacts.push({actor,point:coordinates(s.object),time:w.time});
        }
        if (stage==='outward' || stage==='return') travelled[stage==='outward'?0:1]+=gap(before,s.object);
        highest=Math.max(highest,s.object.lift ?? 0);
        assert.ok(!w.nav.isWater(s.object));
    }
    assert.ok(w.cozy.completed.has('G-28'));
    assert.deepEqual(contacts.map(c=>c.actor.uid),actors.map(a=>a.uid));
    assert.ok(contacts[1].time-contacts[0].time<12);
    assert.ok(travelled.every(d=>d>=17) && highest>=2);
    assert.ok(gap(initial[1],actors[1])>=9);
    const trace=w.cozy.traces.find(t=>t.kind==='leaf');
    assert.ok(trace && gap(trace,s.object)<1 && !trace.lift && trace.left>30);
});

test('Interrupted play lays down one leaf at its last real position and releases both actors', () => {
    const w=make();
    signaturePreview(w,'signature-pair',new URLSearchParams({scene:'G-28'}));
    const s=w.cozy.scene;
    for(let i=0;i<25/STEP && !(s.leaf.stage==='outward' && s.object.lift>1);i++) tick(w);
    assert.ok(s.object.lift>1);
    const where=coordinates(s.object);
    w.cozy.yieldToVisitor(w);
    assert.equal(w.cozy.scene,undefined);
    assert.equal(w.cozy.traces.length,1);
    assert.deepEqual(coordinates(w.cozy.traces[0]),where);
    assert.ok(!w.cozy.traces[0].lift && s.players.every(p=>!w.cozy.owns(p.a)));
});
