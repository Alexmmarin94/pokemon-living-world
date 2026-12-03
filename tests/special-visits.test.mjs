import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings, fromURL, wallpaperLink } from '../dist/modules/settings.js';
import { cleanHabitat } from '../dist/modules/environment.js';
import { SpecialVisits, legendaryPath, cleanSpecial } from '../dist/modules/special-visits.js';
import { Spawner } from '../dist/modules/spawning.js';
import { Assets } from '../dist/modules/assets.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../public/'+name,import.meta.url)));
const map=read('art/map.json'),species=read('art/species.json'),pack=read('local-assets/residents/pack.json'),stamp=1796299200000;
const create=(opts={})=>new World(map,species,settings({seed:5200,...opts}),stamp,new Set(species.map(s=>s.id)));
function empty(w){w.residents.length=0;return w;}
function arrive(w) {
    for(let i=0;i<320&&!w.specials.active;i++)w.step(STEP,stamp+w.time*1000);
    assert.ok(w.specials.active,'The reserved scene must become ready');return w.specials.active;
}
test('All 150 species have genuine shiny resources and no normal-palette fallback',()=>{
    assert.equal(species.length,150);
    for(const s of species) {
        assert.ok(pack[s.art].shiny,s.name);
        for(const key of ['shiny','shinyIdle','shinySleep','shinyFly','shinySwim','shinyRearUp']) {
            const frames=Assets.prototype.frames.call({pack,custom:{},broken:new Set()},s,key);
            assert.ok(frames.length>0,s.name+' '+key);
            assert.ok(frames.every(frame=>Object.entries(pack[s.art]).some(([k,f])=>k.startsWith('shiny')&&f===frame)));
        }
    }
    for(const id of [130,243,244,245])for(const shiny of [false,true])assert.ok(pack[id][id===130?(shiny?'shinyRearUp':'rearUp'):(shiny?'shiny':'walk')]);
});
test('The shiny threshold is universal, independent, and migrated in ordinary wallpaper links',()=>{
    assert.equal(settings({}).shinyChance,1/2048);
    assert.equal(settings({shinyChance:1/4096}).shinyChance,1/2048);
    const w=empty(create()),before=w.rng.state;
    for(const value of [0,1/2048-Number.EPSILON,1/2048,1]) {
        w.shinyRandom.next=()=>value;
        assert.equal(w.rollShiny(),value<1/2048);
    }
    assert.equal(w.rng.state,before);
    for(const chance of [0,1])for(const s of species) {
        const world=empty(create({shinyChance:chance}));
        if(s.appearance==='extraordinary') {
            assert.ok(world.specials.start(world,s.id));arrive(world);assert.equal(world.specials.active.actor.shiny,chance===1);
        } else {
            const lane=s.abilities.includes('fly')?'air':s.abilities.includes('swim')?'water':'land';
            for(const initial of [false,true]) {
                world.residents.length=0;const a=world.spawn(lane,initial,s);assert.ok(a,s.name);assert.equal(a.shiny,chance===1);
            }
            world.residents.length=0;assert.equal(world.invite(s.id,lane),'arriving');assert.equal(world.residents[0].shiny,chance===1);
        }
    }
    for(const value of [1/4096,0,1]) {
        assert.equal(fromURL(new URLSearchParams('shinyChance='+value),{},1).shinyChance,1/2048);
        assert.equal(new URL(wallpaperLink(settings({shinyChance:value}),'https://example.com')).searchParams.get('shinyChance'),String(1/2048));
    }
    assert.equal(fromURL(new URLSearchParams('preview=gyarados&shinyChance=1'),{},1).shinyChance,1);
});
test('Specials are excluded from ordinary generation and preserve natural timers on invitations',()=>{
    const w=empty(create());
    for(const s of species.filter(s=>s.appearance==='extraordinary')) {
        assert.equal(new Spawner([s]).pick(w.rng,s.id===130?'water':'land',12,'clear',0,[]),undefined);
        assert.equal(w.spawn(s.id===130?'water':'land',false,s),undefined);
    }
    for(const id of [243,244,245]) {
        const visit=empty(create()),clock=visit.specials.runnerLeft;
        assert.equal(visit.invite(id,'land'),'preparing');arrive(visit);
        assert.equal(visit.specials.active.actor.species.id,id);
        assert.ok(Math.abs(visit.specials.runnerLeft-(clock-visit.time))<.001);
    }
    const timers=w.specials.snapshot(),mew=w.mewIn;
    assert.equal(w.invite(130,'water'),'preparing');
    assert.equal(w.specials.lakeLeft,timers.lakeLeft);assert.equal(w.specials.runnerLeft,timers.runnerLeft);assert.equal(w.mewIn,mew);
    assert.equal(w.invite(243,'land'),'preparing');
    assert.equal(w.invite(244,'land'),'occupied');
    assert.equal(w.showMew(),false);
    assert.equal(w.invite(151,'air'),'waiting');
    assert.equal(w.residents.some(a=>a.species.id===151),false);
    assert.equal(w.mewIn,mew);
});
test('Shared clocks pause while disabled, survive reload and sleep, and cannot produce overlapping visits',()=>{
    const w=empty(create());w.specials.lakeLeft=.25;w.specials.runnerLeft=.25;
    const mew=w.mewIn;
    w.cfg.events=0;w.specials.step(w,100);assert.equal(w.specials.lakeLeft,.25);
    w.cfg.events=1;w.cfg.density=0;w.specials.step(w,100);assert.equal(w.specials.runnerLeft,.25);
    w.cfg.density=1;w.resume(86400);assert.equal(w.specials.lakeLeft,.25);assert.equal(w.mewIn,mew);
    const restored=empty(new World(map,species,w.cfg,stamp+86400000,w.shinyIds,{habitat:cleanHabitat(w.snapshot()),offline:14400}));
    assert.equal(restored.specials.lakeLeft,.25);assert.equal(restored.specials.runnerLeft,.25);
    restored.specials.step(restored,.25);arrive(restored);assert.equal(restored.specials.active.actor.species.id,130);
    assert.ok(restored.specials.lakeLeft>=7200);assert.equal(restored.specials.naturalRunners,0);
    restored.cfg.events=0;restored.specials.step(restored,.125);assert.equal(restored.specials.active,undefined);
    assert.ok(restored.specials.lakeLeft>=7200);
    assert.equal(cleanSpecial({lakeLeft:NaN,runnerLeft:1,random:2}),undefined);
});
test('Both directions traverse the complete road continuously in four to five visible seconds',()=>{
    for(const id of [243,244,245])for(const north of [false,true]) {
        const w=empty(create());assert.ok(w.specials.start(w,id,false,north));arrive(w);
        const a=w.specials.active.actor;assert.ok(a.y<0||a.y>300);
        let visible=0,last={...a},ticks=0;
        while(w.specials.active&&ticks++<100) {
            w.specials.step(w,STEP);
            if(a.y>=-16&&a.y<=316)visible+=STEP;
            assert.ok(Math.hypot(a.x-last.x,a.y-last.y)<16,'Interpolation steps remain bounded');
            if(a.y>=0&&a.y<300)assert.equal(map.grid[Math.floor(a.y/8)][Math.floor(a.x/8)],'p');
            last={...a};
        }
        assert.ok(visible>=4&&visible<=5.1,visible);
        assert.equal(w.specials.active,undefined);
        assert.ok(north?a.y<=-39:a.y>=339);
    }
});
test('Accepting a blocked scene does not immediately move residents or consume shiny rolls',()=>{
    const w=create();
    const blocker=w.residents[0];blocker.x=224;blocker.y=40;blocker.prev={x:224,y:40};
    const before=w.shinyRandom.state;
    assert.equal(w.specials.start(w,243),true);assert.equal(w.shinyRandom.state,before);
    assert.deepEqual([blocker.x,blocker.y],[224,40]);
    arrive(w);while(w.specials.active)w.step(STEP,stamp+w.time*1000);
    w.residents.length=0;assert.ok(w.specials.start(w,130));arrive(w);
    const a=w.specials.active.actor;assert.ok(w.nav.isWater(a));
    const shiny=a.shiny;
    for(let i=0;i<96;i++){w.specials.step(w,STEP);assert.equal(a.shiny,shiny);}
    assert.equal(w.specials.active,undefined);
});

test('Gyarados faces the meadow and nearby residents react to emergence and roar',()=>{
    const w=empty(create());
    const observer=w.spawn('land',true,species.find(s=>s.id===25));
    Object.assign(observer,{x:280,y:161,prev:{x:280,y:161},path:[],state:'idle',timeLeft:100,visitLeft:100});
    const far=w.spawn('land',true,species.find(s=>s.id===133));
    Object.assign(far,{x:45,y:200,prev:{x:45,y:200},path:[],state:'idle',timeLeft:100,visitLeft:100});
    assert.ok(w.specials.start(w,130));arrive(w);
    assert.equal(w.specials.active.actor.dir,7);
    while(w.specials.active.age<2.5){w.fx.step(STEP);w.specials.step(w,STEP);}
    assert.equal(observer.state,'look');assert.ok([1,2].includes(observer.dir));
    assert.equal(far.state,'idle');assert.equal(w.fx.items.filter(e=>e.kind==='surprise').length,1);
    while(w.specials.active.age<5.5){w.fx.step(STEP);w.specials.step(w,STEP);}
    assert.equal(w.specials.active.roared,true);
    assert.equal(w.fx.items.filter(e=>e.kind==='surprise').length,1,'The roar gets a fresh, bounded reaction after the first fades');
});
