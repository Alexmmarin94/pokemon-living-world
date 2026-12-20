import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings, caps } from '../dist/modules/settings.js';
import { EFFECT_LIMIT } from '../dist/modules/events.js';
import { largeSwimmer } from '../dist/modules/cozy-profiles.js';
const at = p => JSON.parse(fs.readFileSync(new URL('../dist/' + p, import.meta.url)));
const map = at('art/map.json'), species = at('art/species.json'), pack = at('local-assets/residents/pack.json');
const shinies = new Set(species.filter(s => pack[s.art].shiny).map(s => s.id));
const hours = Number(process.argv[2] ?? 72);
if (!Number.isInteger(hours) || hours < 1 || hours > 1200)
    throw Error('Pass an integer between 1 and 1200 hours.');
for (const [idx, preset] of ['ultra-chill', 'natural', 'lively'].entries()) {
    const cfg = settings({ seed: 4100 + idx, time: 'cycle', preset });
    const w = new World(map, species, cfg, 0, shinies), limits = caps(cfg), seen = new Set(), climates = new Set();
    const peak = { land: 0, water: 0, air: 0, effects: 0, identities: 0, witnesses: 0, traces: 0, bonds: 0 };
    const heap = [], specialSeen = new Set();
    let lastLake=-Infinity,lastRunner=-Infinity,lastSky=-Infinity,lastSpecial;
    for (let hour = 1; hour <= hours; hour++) {
        for (let i = 0; i < 3600 / STEP; i++) {
            w.step(STEP, (w.time + STEP) * 1000);
            if (i % 8 === 0) {
                const n = { land: 0, water: 0, air: 0 };
                for (const a of w.residents) {
                    n[a.lane]++;
                    if (!a.flight) assert.ok(!w.nav.atLamp(a, largeSwimmer(a.species.id)),
                        `${a.species.name} at lamp (${a.x}, ${a.y}) in ${a.state} at ${w.time}s`);
                    seen.add(a.species.id);
                }
                for (const lane of ['land', 'water', 'air']) {
                    assert.ok(n[lane] <= limits[lane]);
                    peak[lane] = Math.max(peak[lane], n[lane]);
                }
                const special=w.specials.active;
                if(special) {
                    specialSeen.add(special.actor.species.id);
                    assert.ok(!w.residents.some(a=>a.species.special==='mythic'||a.state==='social'));
                    if(special.actor.uid!==lastSpecial) {
                        if(special.kind==='lake'){assert.ok(w.time-lastLake>=7200);lastLake=w.time;}
                        else if(special.kind==='sky'){assert.ok(w.time-lastSky>=43200);lastSky=w.time;}
                        else {assert.ok(w.time-lastRunner>=43200);lastRunner=w.time;}
                        lastSpecial=special.actor.uid;
                    }
                }
                assert.ok(w.fx.items.length <= EFFECT_LIMIT && w.specials.trail.length <= 16);
                assert.ok(w.cozy.gifts.length <= 2 && w.cozy.solos.size <= 2);
                assert.ok(w.neighbors.records.size <= 28 && w.cozy.witnesses.active.size <= 2 && w.cozy.traces.length <= 2);
                peak.identities = Math.max(peak.identities, w.neighbors.records.size);
                peak.witnesses = Math.max(peak.witnesses, w.cozy.witnesses.active.size);
                peak.traces = Math.max(peak.traces, w.cozy.traces.length);
                peak.effects = Math.max(peak.effects, w.fx.items.length);
                climates.add(w.env.weather);
                assert.ok(w.spawner.last.size <= species.length && w.spawner.recent.length <= 14);
            }
        }
        for (const neighbor of w.neighbors.records.values()) {
            assert.ok(neighbor.bonds.length <= 3);
            peak.bonds = Math.max(peak.bonds, neighbor.bonds.length);
        }
        if (global.gc) {
            global.gc();
            heap.push(process.memoryUsage().heapUsed);
        }
    }
    const mib = b => +(b / 1048576).toFixed(2);
    console.log(JSON.stringify({
        profile: preset, hours, seed: cfg.seed, visits: w.spawnCount, species: seen.size, climates: climates.size,
        events: w.eventCount, meetings: w.meetings, mythicalVisits: w.mythicalVisits, changes: w.weatherChanges, berriesEaten: w.env.orchard.bites, harvests: w.env.orchard.crops.map(c=>c.round),
        specialVisits: { gyarados: w.specials.naturalLake, legendary: w.specials.naturalRunners, sky: w.specials.naturalSky, species: [...specialSeen] },
        cozy: [...w.cozy.completed].length, peak, heapMiB: heap.length ? { first: mib(heap[0]), last: mib(heap.at(-1)), max: mib(Math.max(...heap)) } : null
    }));
}
