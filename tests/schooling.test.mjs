import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { signaturePreview } from '../dist/modules/signature-preview.js';
import { previewResident } from '../dist/modules/cozy-preview.js';
import { schoolPass } from '../dist/modules/schooling.js';
import { clearWater } from '../dist/modules/swimming.js';

const read = file=>JSON.parse(fs.readFileSync(new URL('../public/'+file,import.meta.url)));
const map=read('art/map.json'), catalog=read('art/species.json'), ids=new Set(catalog.map(s=>s.id));
const make=()=>new World(map,catalog,settings({seed:5200,time:'fixed',hour:13,weather:'clear'}),0,ids);
const point=a=>({x:a.x,y:a.y}), distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const tick=w=>w.step(STEP,w.time*1000);

test('Two ordinary swimmers join late, travel together through a bend, then separate and resume independently',()=>{
    const w=make();
    signaturePreview(w,'signature-pair',new URLSearchParams({scene:'G-15'}));
    assert.equal(w.cozy.scene?.id,'G-15');
    const [lead,peer]=w.cozy.scene.players.map(p=>p.a);
    const started=[null,null], traveled=[0,0], bend=new Set();
    let concurrent=0, closest=Infinity, joined=Infinity, last=Infinity;
    while(w.cozy.scene){
        const prev=[point(lead),point(peer)], age=w.cozy.scene.age;
        tick(w);
        const movers=[lead,peer].map((a,i)=>{
            const d=distance(prev[i],a);
            if(d>.05 && started[i]===null) started[i]=w.time;
            traveled[i]+=d;
            assert.ok(clearWater(w.nav,prev[i],a),'every swept segment stays in the navigable lake');
            return {x:a.x-prev[i].x,y:a.y-prev[i].y,d};
        });
        const [l,p]=movers;
        if(l.d>.15 && p.d>.15 && (l.x*p.x+l.y*p.y)/(l.d*p.d)>.88){
            concurrent+=STEP;
            if(Math.abs(l.y)>.05) bend.add(Math.sign(l.y));
            joined=Math.min(joined,distance(lead,peer));
        }
        if(age>1) closest=Math.min(closest,distance(lead,peer));
        last=distance(lead,peer);
    }
    assert.ok(started[1]-started[0]>.75,'the second body responds after the first');
    assert.ok(Math.min(...traveled)>63,'both complete the two-leg swim');
    assert.ok(concurrent>=5 && bend.size===2,'overlapping movement follows both headings');
    assert.ok(closest>=15 && last>joined+7,'silhouettes stay separate and the final gap opens');
    assert.ok(!w.cozy.owns(lead)&&!w.cozy.owns(peer));
    assert.ok(lead.path!==peer.path);
    assert.ok(w.cozy.completed.has('G-15'));
});

test('A school cannot recruit a walker or use blocked water',()=>{
    const w=make(); w.residents.length=0;
    const swimmer=previewResident(w,746,370,148,'water'), walker=previewResident(w,133,229,169,'land');
    assert.equal(schoolPass(w,[swimmer,walker]),undefined);
    const second=previewResident(w,458,410,158,'water');
    const nav=Object.create(w.nav); nav.can=()=>false;
    assert.equal(schoolPass({...w,nav},[swimmer,second]),undefined);
    assert.ok(!w.cozy.owns(swimmer) && !w.cozy.owns(second));
});

test('An actual witnessed pairing cools down across replacement visits and leaves alternate partners eligible',()=>{
    const w=make();
    const cast=()=>{
        w.residents.length=0;
        return [previewResident(w,270,352,173,'water'), previewResident(w,194,385,158,'water')];
    };
    const first=cast();
    assert.ok(w.cozy.startMoment(w,first,'P-08'));
    while(w.cozy.scene) tick(w);
    const ended=w.time;
    const next=cast();
    assert.ok(next[0].uid!==first[0].uid);
    // Inspect the active-time cooldown with two new visits. The named scene stays
    // available nearby when another actual species can provide its response.
    w.time=ended+360;
    assert.equal(w.cozy.startMoment(w,next,'P-08'),false);
    const caterpie=previewResident(w,10,312,148,'land');
    assert.ok(w.cozy.startMoment(w,[next[0],caterpie],'P-08'));
});
