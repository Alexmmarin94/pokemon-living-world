import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { Random } from '../dist/modules/random.js';
import { meet } from '../dist/modules/behaviour.js';
import { planFlight } from '../dist/modules/flight.js';
import { cleanNeighborhood } from '../dist/modules/neighborhood.js';
import { readHabitat, saveHabitat } from '../dist/modules/persistence.js';

const asset = path => JSON.parse(fs.readFileSync(new URL('../dist/art/'+path+'.json',import.meta.url)));
const map = asset('map'), species = asset('species');
const shiny = new Set(species.map(s => s.id));
const make = (seed=42, saved, options={}) => new World(map,species,settings({seed,...options}),0,shiny,saved);
function memory(w, offline=0) {
    const data = new Map(), storage = {getItem:k => data.get(k), setItem:(k,v) => data.set(k,v)};
    saveHabitat(storage,w.cfg.seed,0,w.snapshot());
    return readHabitat(storage,w.cfg.seed,offline*1000);
}
function visit(w,id,x,y) {
    // Fix the species and position only. The physical visit, shiny roll and
    // individual association still pass through the production spawn path.
    w.spawner.pick = () => species.find(s => s.id === id);
    const a = w.spawn('land',true);
    const p = w.nav.nearest({x,y},'land');
    Object.assign(a,p,{prev:p,path:[],socialLeft:0,visitLeft:200});
    return a;
}
function neighbors(seed=42) {
    const w=make(seed);
    w.residents.length=0;
    w.neighbors.rng.next=() => .01;
    const a=visit(w,831,195,169), b=visit(w,744,217,169);
    return {w,a,b};
}

test('A later physical visit waits for a known individual at a safe slot; identical strangers walk on', () => {
    const {w,a,b}=neighbors();
    assert.equal(w.neighbors.familiar(a,b),false);
    assert.ok(meet(a,b,w.fx,w.rng),'strangers can meet');
    for(let i=0;i<100 && !w.neighbors.familiar(a,b);i++) w.step(STEP,w.time*1000);
    assert.ok(w.neighbors.familiar(a,b),'the completed friendly exchange creates memory');
    const before=[a.identity,b.identity], visitIds=[a.uid,b.uid];
    w.residents.length=0;
    const c=visit(w,831,195,169),d=visit(w,744,217,169);
    assert.deepEqual([c.identity,d.identity],before);
    assert.ok(c.uid>visitIds[1] && d.uid>c.uid);
    const notices=[];
    w.neighbors.observe=e=>notices.push(e.kind);
    assert.ok(w.neighbors.decide(w,c));
    assert.deepEqual(notices.filter(k=>k==='recognition'),['recognition']);
    assert.ok(c.waitFor===d.uid || c.state==='look');
    assert.ok(!c.path.length || !w.nav.isWater(c.path.at(-1)));
    assert.ok(c.recognized.includes(d.uid) && d.recognized.includes(c.uid),'one outcome per physical pair');
    const reload=make(w.cfg.seed,memory(w));
    const [cc,dd]=reload.residents;
    assert.ok(reload.neighbors.familiar(cc,dd));
    assert.ok(cc.recognized.includes(dd.uid));
    const control=neighbors();
    control.a.homeAt=control.a.age+100;
    assert.equal(control.w.neighbors.decide(control.w,control.a),false);
    assert.equal(control.a.waitFor,undefined);
    assert.equal(control.a.path.length,0);
});

test('Loading or resuming preserves physical identity, variant, pending exceptional clocks and gift ownership', () => {
    const {w,a,b}=neighbors();
    w.neighbors.remember(w,a,b);
    w.env.orchard.growth[0]=1;
    const fruit=w.env.orchard.pick(0);
    w.cozy.gifts.push({id:1,x:a.x,y:a.y,kind:fruit.kind,left:121,owner:a.uid,carrying:true});
    const save=memory(w,86400);
    const restored=make(w.cfg.seed,save);
    // Closed time may grow the orchard. It cannot consume fruit, award a
    // second gift, simulate stories or spend the exceptional/shiny clocks.
    for(const field of ['mewLeft','mewRandom','shinyRandom','specials'])
        assert.deepEqual(restored.snapshot()[field],w.snapshot()[field],field);
    const visits=actors=>actors.map(a=>[a.uid,a.identity,a.shiny,a.age,a.visitLeft]);
    assert.deepEqual(visits(restored.residents),visits(w.residents));
    assert.ok(restored.neighbors.familiar(...restored.residents));
    assert.equal(restored.cozy.gifts.length,1);
    assert.equal(restored.cozy.gifts[0].owner,undefined);
    assert.equal(restored.env.orchard.crops[0].picked,w.env.orchard.crops[0].picked);
    assert.equal(restored.neighbors.snapshot(restored,10).elapsed,save.habitat.neighborhood.elapsed);
    const next=w.shinyRandom.state;
    assert.equal(restored.shinyRandom.state,next);
    assert.equal(restored.rollShiny(),w.rollShiny());
    const changed=make(w.cfg.seed+1,save);
    assert.equal(changed.neighbors.familiar(...changed.residents.slice(0,2)),false);
    assert.equal(make(w.cfg.seed,save,{density:0}).residents.length,0);

    const legacy={...save.habitat}; delete legacy.neighborhood;
    const migrated=make(w.cfg.seed,{habitat:legacy,offline:0});
    assert.ok(migrated.residents.length>0);
    assert.ok(migrated.residents.every(p=>Number.isSafeInteger(p.identity)));
    assert.equal(migrated.mewIn,legacy.mewLeft);
});

test('A regular can return only when the independent shiny roll matches, and never occupies two visits', () => {
    const {w,a,b}=neighbors();
    w.neighbors.remember(w,a,b);
    const normal=a.identity;
    w.cfg.shinyChance=1;
    w.residents.length=0;
    const shinyVisit=visit(w,831,195,169);
    assert.ok(shinyVisit.shiny);
    assert.notEqual(shinyVisit.identity,normal);
    w.cfg.shinyChance=0;
    const normalReturn=visit(w,831,217,169);
    assert.equal(normalReturn.shiny,false);
    assert.equal(normalReturn.identity,normal);
    const second=visit(w,831,230,169);
    assert.notEqual(second.identity,normal);
    assert.notEqual(second.identity,shinyVisit.identity);
    const reloaded=make(w.cfg.seed,memory(w),{shinyChance:0});
    assert.ok(reloaded.residents.find(p=>p.identity===shinyVisit.identity).shiny);
});

test('The cove has room for a companion, a route to dry shore and a stable seeded location', () => {
    for(const seed of [42,321,4101,777]) {
        const w=make(seed), w2=make(seed);
        const wooper=species.find(s=>s.id===194), lotad=species.find(s=>s.id===270);
        const cove=w.neighbors.home(w,{species:wooper});
        const beside=w.nav.nearest({x:cove.x+14,y:cove.y+6},'water'), bank=w.nav.nearest(cove,'land');
        assert.deepEqual(cove,w2.neighbors.home(w2,{species:lotad}));
        assert.ok(w.nav.isWater(cove) && !w.nav.isWater(bank) && !w.nav.outsideLake(cove));
        assert.ok(Math.hypot(bank.x-cove.x,bank.y-cove.y)<=35);
        assert.ok(Math.hypot(beside.x-cove.x,beside.y-cove.y)>=12);
        assert.ok(w.nav.route(cove,beside,'water').length && w.nav.route(cove,bank,'amphibious').length);
    }
});
test('Rowlet selects a different real tree when its preferred branch is occupied', () => {
    const bird={species:species.find(s=>s.id===722)};
    const free=planFlight(bird,map,new Random(79),1,true);
    const reserved=planFlight(bird,map,new Random(79),1,true,.4,[free.stop]);
    assert.ok(free.stop && reserved.stop);
    assert.notDeepEqual(free.stop,reserved.stop);
    assert.ok(map.props.some(t=>t.k==='tree' && t.x===reserved.stop.x && t.y===reserved.stop.y));
    assert.ok(free.first>0 && free.last>0 && reserved.first>0 && reserved.last>0);
});

test('Malformed or expired memories cannot add unbounded identities, visits or peer records', () => {
    const {w,a,b}=neighbors();
    w.neighbors.remember(w,a,b);
    const save=w.snapshot().neighborhood;
    const rec=save.records.find(n=>n.id===a.identity);
    save.records.push(...Array.from({length:60},(_,i)=>({...rec,id:100+i})));
    const other=rec.bonds[0];
    rec.bonds=[{...other,until:-1},{...other,peer:rec.id},other,other,other];
    save.active.push({...save.active[0]});
    save.active.push({...save.active[0],uid:999,identity:888,lane:'air',flight:{from:null}});
    const cleaned=cleanNeighborhood(JSON.parse(JSON.stringify(save)));
    assert.ok(cleaned.records.length<=28);
    assert.equal(cleaned.active.length,w.residents.length);
    assert.equal(cleaned.records.find(n=>n.id===rec.id).bonds.length,1);
    assert.equal(cleanNeighborhood({}),undefined);
});

test('A saved visitor under the lantern keeps its identity, palette and habitat on reload', () => {
    for (const [id, lane, x, y] of [[25,'land',324,148], [194,'water',324,132],
        [86,'water',332,140], [226,'water',356,140]]) {
        const w = make(81, undefined, {shinyChance:1});
        w.residents.length = 0;
        const a = w.spawn(lane, true, species.find(s => s.id === id));
        Object.assign(a, {x,y,prev:{x,y},shiny:true});
        const restored = make(w.cfg.seed, memory(w));
        const b = restored.residents.find(p => p.uid === a.uid);
        assert.ok(b, id);
        assert.equal(b.species.id, id);
        assert.equal(b.identity, a.identity);
        assert.equal(b.shiny, true);
        assert.equal(b.visitLeft, a.visitLeft);
        assert.equal(restored.nav.isWater(b), lane === 'water');
        assert.ok(!restored.nav.atLamp(b, id === 226));
        assert.deepEqual(b.prev, {x:b.x, y:b.y});
    }
});

test('A four-tree save keeps its active visitor and dropped gift when a new trunk takes their old square', () => {
    const {w,a}=neighbors();
    const [x,y]=map.berries[4];
    // This was open grass in the four-tree map; the new left crop occupies it.
    const patch={x,y};
    assert.equal(w.nav.can(w.nav.index(patch),'land'),false);
    Object.assign(a,patch,{prev:{...patch}});
    w.cozy.gifts.push({id:1,...patch,kind:2,left:87,tree:3,slot:1});
    const old=w.snapshot(), original=w.env.orchard.crops.slice(0,4);
    old.berries=old.berries.slice(0,4); old.crops=old.crops.slice(0,4);
    const restored=make(w.cfg.seed,{habitat:old,offline:0});
    const visitor=restored.residents.find(p=>p.uid===a.uid);
    assert.ok(visitor);
    assert.equal(visitor.identity,a.identity);assert.equal(visitor.shiny,a.shiny);
    assert.equal(visitor.visitLeft,a.visitLeft);
    const fruit=restored.cozy.gifts[0];
    assert.deepEqual(restored.env.orchard.crops.slice(0,4),original);
    assert.equal(restored.env.berries.length,6);
    assert.equal(restored.cozy.gifts.length,1);
    assert.equal(fruit.kind,2);assert.equal(fruit.tree,3);assert.equal(fruit.slot,1);
    for(const entity of [visitor,fruit]) {
        assert.ok(restored.nav.can(restored.nav.index(entity),'land'));
        assert.ok(Math.hypot(entity.x-x,entity.y-y)<=16);
    }
    fruit.tree=5;
    const again=make(w.cfg.seed,memory(restored));
    assert.deepEqual(again.cozy.gifts,restored.cozy.gifts);
    assert.deepEqual(again.env.orchard.crops,restored.env.orchard.crops);
});
