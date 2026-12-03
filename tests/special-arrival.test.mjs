import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {World,STEP} from '../dist/modules/world.js';
import {settings} from '../dist/modules/settings.js';
import {cleanHabitat} from '../dist/modules/environment.js';
import {legendaryPath,pathDistance} from '../dist/modules/special-visits.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../public/'+p,import.meta.url)));
const map=read('art/map.json'),species=read('art/species.json'),shinies=new Set(species.map(s=>s.id)),stamp=1796299200000;
function make(seed=5200,preset='natural'){return new World(structuredClone(map),species,settings({seed,preset}),stamp,shinies);}
function tick(w){w.step(STEP,stamp+w.time*1000);}
function place(w,id,x,y,lane='land'){
 const a=w.spawn(lane,true,species.find(s=>s.id===id));assert.ok(a);
 Object.assign(a,{x,y,prev:{x,y},state:'idle',path:[],timeLeft:100,visitLeft:100,depth:lane==='water'?.21:0});return a;
}
function wait(w,predicate,seconds=25){for(let i=0;i<seconds/STEP&&!predicate();i++)tick(w);assert.ok(predicate());}
test('The whole road clears by walking to separate reachable slots before the runner starts',()=>{
 const w=make();w.residents.length=0;
 const group=[place(w,25,224,40),place(w,133,176,120),place(w,255,128,236)];
 const fish=place(w,129,390,155,'water');
 const before=w.shinyRandom.state,timer=w.specials.runnerLeft;
 assert.equal(w.invite(243,'land'),'preparing');
 assert.equal(w.specials.active,undefined);assert.equal(w.shinyRandom.state,before);
 assert.equal(w.fx.items.filter(e=>e.kind==='surprise').length,4);
 const goals=[...w.specials.arrival.retreats.values()].filter(p=>p.route.length).map(p=>p.goal);
 assert.equal(goals.length,3);for(const p of goals)assert.ok(pathDistance(p,legendaryPath())>=28);
 for(let i=0;i<200&&!w.specials.active;i++){
  const previous=group.map(a=>({x:a.x,y:a.y}));tick(w);
  group.forEach((a,n)=>{assert.ok(Math.hypot(a.x-previous[n].x,a.y-previous[n].y)<=46*STEP+.001);assert.ok(w.nav.can(w.nav.index(a),'land'));});
 }
 assert.ok(w.specials.active);assert.equal(w.specials.active.actor.dir,0);
 assert.ok(group.every(a=>pathDistance(a,legendaryPath())>=24));
 assert.ok(Math.abs(w.specials.runnerLeft-(timer-w.time))<.001);
 const held=group.map(a=>[a.x,a.y]);
 while(w.specials.active){tick(w);if(w.specials.active)assert.deepEqual(group.map(a=>[a.x,a.y]),held);}
 assert.equal(w.specials.arrival,undefined);assert.ok(group.every(a=>a.timeLeft<2));
 assert.ok(w.residents.includes(fish));
});
test('Gyarados warns the lake, fish flee and amphibians reach land before emergence',()=>{
 const w=make();w.residents.length=0;
 const fish=place(w,129,390,155,'water'),amphibian=place(w,258,420,174,'water');
 const ids=w.residents.map(a=>a.uid),before=w.shinyRandom.state;
 assert.equal(w.invite(130,'water'),'preparing');assert.equal(w.specials.active,undefined);
 assert.equal(w.specials.arrival.kind,'lake');assert.equal(w.fx.items.filter(e=>e.kind==='surprise').length,2);
 assert.equal(w.shinyRandom.state,before);
 wait(w,()=>!!w.specials.active);
 assert.ok(!w.nav.isWater(amphibian));
 assert.ok(Math.hypot(fish.x-390,fish.y-155)>=72 || fish.depth>.85);
 assert.deepEqual(w.residents.map(a=>a.uid),ids);
 wait(w,()=>!w.specials.busy);
 assert.ok(w.residents.includes(fish)&&w.residents.includes(amphibian));
 assert.ok(fish.timeLeft<2&&amphibian.timeLeft<2);
});
test('An isolated swimmer submerges safely and resurfaces after the visit',()=>{
 const w=make();w.residents.length=0;
 const fish=place(w,129,364,124,'water'),i=w.nav.index(fish),x=i%w.nav.width,y=Math.floor(i/w.nav.width);
 for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
  const row=w.map.grid[y+dy].split('');row[x+dx]='#';w.map.grid[y+dy]=row.join('');
 }
 assert.equal(w.invite(130,'water'),'preparing');assert.equal(w.specials.arrival.retreats.get(fish.uid).dive,true);
 wait(w,()=>!!w.specials.active);assert.ok(fish.depth>=.85);assert.equal(fish.x,364);
 wait(w,()=>!w.specials.busy);for(let i=0;i<24;i++)tick(w);
 assert.ok(fish.depth<.5);assert.ok(w.residents.includes(fish));
});
test('An amphibian waits for a dry exit instead of being forced underwater',()=>{
 const w=make();w.residents.length=0;
 const frog=place(w,258,364,124,'water'),i=w.nav.index(frog),x=i%w.nav.width,y=Math.floor(i/w.nav.width);
 const grid=[...w.map.grid];
 for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
  const row=w.map.grid[y+dy].split('');row[x+dx]='#';w.map.grid[y+dy]=row.join('');
 }
 assert.equal(w.invite(130,'water'),'preparing');
 assert.equal(w.specials.arrival,undefined);assert.equal(w.specials.queued.id,130);
 assert.equal(frog.state,'idle');assert.equal(frog.depth,.21);
 w.map.grid=grid;wait(w,()=>!!w.specials.active);
 assert.ok(!w.nav.isWater(frog));assert.ok(frog.depth<.5);
});
test('A request waits for the current visitor, survives reload and cancels cleanly',()=>{
 const w=make();w.residents.length=0;assert.ok(w.showMew());
 assert.equal(w.invite(245,'land'),'preparing');assert.equal(w.specials.arrival,undefined);
 assert.equal(w.invite(245,'land'),'preparing');assert.equal(w.invite(244,'land'),'occupied');
 const habitat=cleanHabitat(w.snapshot());assert.equal(habitat.specials.request.id,245);
 const restored=new World(map,species,w.cfg,stamp+86400000,shinies,{habitat,offline:14400});
 assert.equal(restored.specials.queued.id,245);
 wait(w,()=>!!w.specials.active);assert.equal(w.specials.active.actor.species.id,245);
 assert.ok(!w.residents.some(a=>a.species.id===151));
 w.cfg.events=0;tick(w);assert.equal(w.specials.busy,false);assert.equal(w.specials.arrival,undefined);
});
test('Natural and manual arrivals finish across profiles and seeds without stranding residents',()=>{
 for(const preset of ['ultra-chill','natural','lively'])for(let seed=1;seed<=12;seed++)for(const id of [130,243]){
  const w=make(seed,preset);const natural=seed%2===0;
  assert.ok(w.specials.start(w,id,natural));
  wait(w,()=>!!w.specials.active,30);
  const timer=id===130?w.specials.lakeLeft:w.specials.runnerLeft;
  if(natural)assert.ok(timer>=(id===130?7200:43200));
  wait(w,()=>!w.specials.busy,20);
  assert.equal(w.specials.arrival,undefined);
 }
});
