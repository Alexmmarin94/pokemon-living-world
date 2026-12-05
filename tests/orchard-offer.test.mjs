import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { signaturePreview } from '../dist/modules/signature-preview.js';
import { previewResident } from '../dist/modules/cozy-preview.js';
import { branches } from '../dist/modules/orchard.js';
const json=name=>JSON.parse(fs.readFileSync(new URL('../public/art/'+name+'.json',import.meta.url)));
const map=json('map'),catalog=json('species'), ids=new Set(catalog.map(s=>s.id));
const make=()=>new World(map,catalog,settings({seed:5200,time:'fixed',hour:14,weather:'clear'}),0,ids);
const tick=w=>w.step(STEP,w.time*1000);
function wait(w,predicate,limit=60) {
    for(let i=0;i<limit/STEP && !predicate();i++) tick(w);
    assert.ok(predicate());
}
for (const scene of ['G-02','G-24','P-01']) test(scene+' lifts a real fruit, offers it across an open place and consumes it once',()=>{
    const w=make();
    signaturePreview(w,'signature-pair',new URLSearchParams({scene}));
    const pair=w.cozy.scene;
    assert.ok(pair);
    wait(w,()=>pair.gift?.carrying);
    const g=pair.gift, spent=w.env.orchard.bites;
    assert.ok(w.cozy.gifts.includes(g));
    const tree=map.berries[g.tree], branch=branches[g.slot];
    assert.deepEqual(g.origin,{x:tree[0]+branch[0],y:tree[1]+branch[1]});
    const from={x:g.x,y:g.y};
    wait(w,()=>!g.carrying);
    assert.ok(Math.hypot(g.x-from.x,g.y-from.y)>=6);
    assert.equal(w.nav.isWater(g),false);
    const dropped=w.time, offered={x:g.x,y:g.y};
    const diner=pair.players.find(p=>p.a.uid===g.owner).a;
    const viewer=pair.players.find(p=>p.a!==diner).a;
    wait(w,()=>!w.cozy.gifts.includes(g));
    assert.ok(w.time-dropped>=3.25);
    assert.equal(diner.state,'eat');
    assert.deepEqual(diner.snack,{tree:g.tree,slot:g.slot,kind:g.kind,origin:offered});
    assert.ok((viewer.x-g.x)*(diner.x-g.x)<0);
    assert.ok(Math.abs(diner.x-g.x)>=10 && Math.abs(viewer.x-g.x)>=10);
    assert.equal(w.env.orchard.bites,spent);
});
test('The guest can approach and eat the final berry even after the tree resets',()=>{
    const w=make(); w.residents.length=0;
    const donor=previewResident(w,25,63,208,'land'), guest=previewResident(w,417,91,213,'land');
    w.env.orchard.growth.fill(.1);w.env.orchard.growth[0]=1;w.env.orchard.crops[0].picked=2;
    assert.ok(w.cozy.startPair(w,[donor,guest],'gift','G-24',{x:64,y:208}));
    wait(w,()=>guest.snack?.slot===2);
    assert.equal(guest.state,'eat');assert.equal(guest.snack.tree,0);
    assert.ok(!w.env.orchard.ready(0));assert.equal(w.env.orchard.bites,1);
    assert.equal(w.cozy.gifts.length,0);
});

test('A shared harvest starts beside the waiting neighbors and uses a real pondside berry', () => {
    const w = make();
    w.residents.length = 0;
    previewResident(w, 25, 117, 207, 'land');
    previewResident(w, 417, 134, 218, 'land');
    const local = [previewResident(w, 263, 240, 121, 'land'), previewResident(w, 650, 268, 124, 'land')];
    w.env.orchard.growth.fill(1);
    assert.ok(w.cozy.tryCommunity(w, 'G-24'));
    const scene = w.cozy.scene;
    assert.deepEqual(new Set(scene.players.map(p => p.a)), new Set(local));
    wait(w, () => scene.gift?.carrying);
    const gift = scene.gift;
    assert.ok([4, 5].includes(gift.tree));
    wait(w, () => local.some(a => a.state === 'eat' && a.snack?.origin?.x === gift.x));
    assert.ok(!w.cozy.gifts.includes(gift));
});
