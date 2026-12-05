import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { signaturePreview } from '../dist/modules/signature-preview.js';
import { previewAir, previewResident } from '../dist/modules/cozy-preview.js';
import { castBeat } from '../dist/modules/moment-direction.js';
import { dailyHabits, habitBeats, habitSite } from '../dist/modules/daily-habits.js';
import { identities } from '../dist/modules/signatures.js';
import { fits, keepsake } from '../dist/modules/signature-phases.js';
import { wideWater } from '../dist/modules/cozy-sites.js';

const read = p => JSON.parse(fs.readFileSync(new URL('../public/'+p, import.meta.url)));
const map = read('art/map.json'), catalog = read('art/species.json');
const stamp = new Date(2026, 11, 5, 18).getTime(), distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const make = (cfg = {}) => new World(map, catalog, settings({seed: 5200, time:'fixed',hour:22,weather:'clear', ...cfg}),
    stamp, new Set(catalog.map(s => s.id)));
function take(w,id) {
    signaturePreview(w,'signature-pair',new URLSearchParams({scene:id}));
    assert.equal(w.cozy.scene?.id,id);
    const snapshots = [];
    while (w.cozy.scene && w.time < 75) {
        const s = w.cozy.scene;
        if (s.cue >= 0) snapshots.push({t:s.age, actors: s.players.map(({a})=>({...a})), effects: w.fx.items.map(e=>({...e}))});
        w.step(STEP,stamp+w.time*1000);
    }
    assert.ok(w.cozy.completed.has(id));
    return snapshots;
}
function sample(rows,t,n=0) { return rows.find(p => p.t >= t)?.actors[n]; }

test('The four lake moments have distinct physical trajectories without particle or bubble input', () => {
    const lotad = take(make(),'P-08');
    assert.ok(lotad.every(p=>distance(p.actors[0],sample(lotad,5)) < 10));
    assert.ok(distance(sample(lotad,4,1),sample(lotad,9,1)) > 12);
    const w=make(), rays=take(w,'P-15');
    assert.ok(rays.every(p=>wideWater(w,p.actors[0])));
    assert.ok(sample(rays,7).x < sample(rays,2).x - 15);
    assert.ok(sample(rays,15).x > sample(rays,7).x + 30);
    assert.ok(sample(rays,8,1).x < sample(rays,3,1).x - 15);
    assert.ok(sample(rays,14,1).x > sample(rays,8,1).x + 10);
    const school = take(make(),'P-30');
    const gap = row => distance(...row.actors);
    assert.ok(gap(school.find(p=>p.t>=8)) < gap(school[0]) - 15);
    assert.ok(Math.min(...school.map(gap)) > 10);
    assert.ok(gap(school.at(-1)) > gap(school.find(p=>p.t>=8)) + 15);
    const current=take(make(),'P-31');
    const effort=sample(current,4), drift=sample(current,12);
    assert.ok(effort.x < sample(current,1).x - 14);
    assert.ok(drift.x > effort.x + 10 && drift.swimDir === effort.swimDir);
    assert.ok(current.every(row=>row.actors.every(a=>w.nav.can(w.nav.index(a),'water') && a.y < w.nav.lakeSouthLimit)));
});

test('The listener hears two phrases before sleeping and only a present Munna can produce its dream', () => {
    const w = make(), song=take(w,'P-09');
    assert.ok(song.filter(p=>p.t<5).every(p=>p.actors[1].state!=='sleep'));
    assert.equal(sample(song,12,1).state,'sleep');
    const dream = song.find(p=>p.effects.some(e=>e.kind==='dream'));
    assert.equal(dream.actors[2].species.id,517);
    assert.ok(distance(dream.effects.find(e=>e.kind==='dream'), {x:dream.actors[1].x,y:dream.actors[1].y-dream.actors[1].species.size}) < 1);
    const w2=make(); w2.residents.length=0;
    const singer=previewResident(w2,39,219,170,'land'), listener=previewResident(w2,133,250,169,'land');
    assert.equal(w2.cozy.startMoment(w2,[singer,listener],'P-09'),true);
    let slept=false;
    while(w2.cozy.scene) {
        w2.step(STEP,stamp+w2.time*1000); slept ||= listener.state==='sleep';
        assert.ok(!w2.fx.items.some(e=>e.kind==='dream'));
    }
    assert.ok(slept);
    assert.equal(castBeat(w2,'P-04',listener,{at:3,effect:'sonar'}).effect,undefined);
    assert.equal(castBeat(w2,'P-25',listener,{at:5,effect:'glow'}).effect,undefined);
});

test('The forecast uses the actual upcoming transition and an hour call requires a perched bird and a real tick', () => {
    const w=make({weather:'auto'});
    signaturePreview(w,'signature-pair',new URLSearchParams({scene:'P-16'}));
    assert.equal(w.cozy.scene?.id,'P-16');
    assert.ok(w.env.current.rain < .03 && w.env.rainDue(w.cfg,14));
    const roll=w.env.rng.state;
    for(let i=0;i<20;i++) w.env.rainDue(w.cfg);
    assert.equal(w.env.rng.state,roll);
    for(let i=0;i<45/STEP;i++) w.step(STEP,stamp+w.time*1000);
    assert.ok(w.env.current.rain>.25);
    const fixed=make(); fixed.residents.length=0;
    const owl=previewResident(fixed,163,205,151,'air');
    previewAir(owl,205,151,35);
    assert.ok(!fits(fixed,'P-22',owl));
    const owls=take(fixed,'P-22');
    assert.ok(owls.some(p=>p.actors[1].state==='perch'&&p.actors[1].gesture?.key==='Shake'));
});

test('The remaining catalog has reachable, authored habits and a displaced object requires physical contact', () => {
    assert.deepEqual(Object.keys(dailyHabits), Object.keys(identities));
    const w=make(); w.residents.length=0;
    const b=previewResident(w,399,216,178,'land'), q=previewResident(w,400,280,178,'land');
    const twig=keepsake(w,b,0,'twig');
    assert.ok(twig);
    assert.equal(keepsake(w,q,1,'twig',twig),twig);
    for(const a of catalog.filter(s=>dailyHabits[s.id])) {
        const actor={...b,species:a};
        const site=habitSite(w,actor);
        assert.ok(Number.isFinite(site.x)&&Number.isFinite(site.y),a.name);
        assert.ok(habitBeats(w,actor).length>=2,a.name);
    }
});

test('A familiar onlooker can answer Piplup without becoming an original exact cast', () => {
    for (const [species, expected] of [[133,false],[311,true]]) {
        const w=make(); w.residents.length=0;
        const piplup=previewResident(w,393,304,171,'land');
        const walker=previewResident(w,species,277,162,'land');
        const responses=[];
        w.cozy.observe = e => {
            if (e.stage==='response' && e.family==='P-12' && e.actor===walker) responses.push(e);
        };
        assert.ok(w.cozy.startMoment(w,[piplup,walker],'P-12'));
        while(w.cozy.scene) w.step(STEP,stamp+w.time*1000);
        assert.ok(responses.length,species);
        assert.ok(responses.every(e=>e.exact===expected),species);
    }
});

test('Lake and shore replies keep separate silhouettes and include an observable approach, pause and second heading', () => {
    for (const [id, before, arrived, held, leaving] of [
        ['G-14',3.5,8.5,10,15], ['G-17',3,7.5,10.5,15.7], ['G-18',4,8,10,14.7],
        ['P-08',4,9.5,12,16]
    ]) {
        const w=make(), rows=take(w,id);
        const first=sample(rows,before,1), stop=sample(rows,arrived,1);
        const rest=sample(rows,held,1), end=sample(rows,leaving,1);
        assert.ok(distance(first,stop)>=12,id+' first physical reply');
        assert.ok(distance(stop,rest)<1,id+' holds the response');
        assert.ok(distance(rest,end)>=12,id+' second visible leg');
        assert.ok((stop.x-first.x)*(end.x-rest.x)<0,id+' changes heading');
        assert.ok(rows.every(r=>distance(r.actors[0],r.actors[1])>=14),id+' keeps space');
        assert.ok(rows.every(r=>w.nav.isWater(r.actors[1])===w.nav.isWater(first)),id+' stays in its medium');
    }
});

test('A shoreline response reserves open feet away from a bystander on the dock', () => {
    const w=make(); w.residents.length=0;
    const slowpoke=previewResident(w,79,315,148,'land');
    const passerby=previewResident(w,133,315,148,'land');
    const shellder=previewResident(w,90,339,164,'water');
    assert.ok(distance(slowpoke,passerby)<1);
    assert.ok(w.cozy.startPair(w,[slowpoke,shellder],'shore','G-18'));
    const [ground,water]=w.cozy.scene.players;
    assert.ok(ground.path.length);
    assert.ok(distance(ground.goal,passerby)>=14);
    assert.ok(distance(water.goal,ground.goal)>=16);
    assert.ok(!w.nav.isWater(ground.goal) && w.nav.isWater(water.goal));
});
