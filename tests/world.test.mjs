import { lineFor, meetingSpots, startConversation } from '../dist/modules/encounters.js';
import { option, visitors, laneFor } from '../dist/modules/quick.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Navigation } from '../dist/modules/navigation.js';
import { Random } from '../dist/modules/random.js';
import { Spawner, RATES, fits, rarityRates } from '../dist/modules/spawning.js';
import { World, FixedClock, STEP } from '../dist/modules/world.js';
import { Environment, periodWeight } from '../dist/modules/environment.js';
import { Effects, EFFECT_LIMIT, occasion } from '../dist/modules/events.js';
import { fromURL, settings, DEFAULTS, caps, wallpaperLink } from '../dist/modules/settings.js';
import { readPrefs, readHabitat, savePrefs, saveHabitat } from '../dist/modules/persistence.js';
import { viewport, Renderer } from '../dist/modules/renderer.js';
import { validFrame } from '../dist/modules/assets.js';
import { makeResident, meet, depart, move, setState } from '../dist/modules/behaviour.js';
import { trailLeg } from '../dist/modules/resident-visits.js';
const dist = new URL('../dist/', import.meta.url);
const file = path => fs.readFileSync(new URL(path, dist));
const map = JSON.parse(file('art/map.json')), species = JSON.parse(file('art/species.json'));
const pack = JSON.parse(file('local-assets/residents/pack.json'));
const shiny = new Set(species.filter(s => pack[s.art].shiny).map(s => s.id));
const stamp = Date.UTC(2026, 6, 9, 12);
const cfg = (obj = {}) => settings({ time: 'fixed', hour: 12, seed: 42, ...obj });
function create(opts = {}) {
    return new World(map, species, cfg(opts), stamp, shiny);
}
const memory = () => {
    const m = new Map();
    return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
};
test('Wallpaper links preserve custom settings in another browser profile', () => {
    const active = settings({
        preset: 'ultra-chill', density: 1.08, weather: 'mist', time: 'cycle', cycleMinutes: 87, hour: 6.25, shinyChance: 0, seed: 0, fps: 15
    });
    const link = new URL(wallpaperLink(active, 'http://127.0.0.1:4190/?settings=1&debug=1#menu'));
    assert.equal(link.port, '4190');
    assert.equal(link.hash, '');
    assert.equal(link.searchParams.get('wallpaper'), '1');
    assert.equal(link.searchParams.has('settings'), false);
    assert.equal(link.searchParams.has('debug'), false);
    const other = settings({ preset: 'lively', time: 'local', speed: 1.5, seed: 123 });
    assert.deepEqual(fromURL(link.searchParams, other, 8), { ...active, shinyChance: 1 / 2048 });
});
test('Wind displacement does not jump when settings change after a long session', () => {
    const opts = cfg({ weather: 'breeze' }), environment = new Environment(new Random(8), opts, stamp);
    environment.elapsed = environment.animationTime = 86400;
    environment.windDistance = 40000;
    environment.gust = 1.5;
    opts.ambient = .70;
    environment.step(STEP, opts, stamp);
    assert.ok(environment.animationTime - 86400 < .10);
    assert.ok(environment.windDistance > 40000 && environment.windDistance < 40001);
});
test('Every eligible species has matching local directional pixel sheets', () => {
    assert.equal(new Set(species.map(s => s.id)).size, species.length);
    assert.ok(species.length >= 50);
    for (const s of species) {
        assert.ok(pack[s.art]?.walk, s.name);
        for (const f of Object.values(pack[s.art])) {
            assert.ok(validFrame(f), s.name + ': ' + f.file);
            const png = file(f.file);
            assert.equal(png.readUInt32BE(16), f.w * f.frames);
            assert.equal(png.readUInt32BE(20), f.h * f.dirs);
        }
        assert.ok(s.special === 'mythic' || s.appearance === 'extraordinary' ? s.visit[1] <= 12 : s.visit[0] >= 60 && s.visit[1] <= 300);
        assert.ok(s.speed > 0);
    }
    assert.ok(shiny.size > 25);
    assert.equal(validFrame({ file: '../outside.png' }), false);
});
test('Navigation respects shorelines, tree trunks, fences and the landing', () => {
    const nav = new Navigation(map);
    assert.equal(nav.isWater({ x: 385, y: 150 }), true);
    assert.equal(nav.can(nav.index({ x: 383, y: 149 }), 'land'), false);
    assert.equal(nav.can(nav.index({ x: 301, y: 148 }), 'land'), true);
    assert.equal(nav.can(nav.index({ x: 301, y: 148 }), 'water'), false);
    assert.equal(nav.isWater({ x: 301, y: 148 }), false);
    assert.equal(nav.isWater({ x: 309, y: 148 }), false);
    assert.equal(nav.can(nav.index({ x: 309, y: 148 }), 'land'), false, 'The boards near the glass stay clear');
    const a = nav.nearest({ x: 177, y: 204 }, 'land'), b = nav.nearest({ x: 177, y: 236 }, 'land');
    const route = nav.route(a, b, 'land');
    assert.ok(route.length > Math.abs(a.y - b.y) / map.cell, 'The route must go around the lower fence');
    let prev = a;
    for (const p of route) {
        const dx = Math.abs(p.x - prev.x), dy = Math.abs(p.y - prev.y);
        assert.ok(dx <= 8 && dy <= 8);
        assert.ok(nav.can(nav.index(p), 'land'));
        if (dx && dy) {
            assert.ok(nav.can(nav.index({ x: p.x, y: prev.y }), 'land'));
            assert.ok(nav.can(nav.index({ x: prev.x, y: p.y }), 'land'));
        }
        prev = p;
    }
    assert.equal(map.grid.some(row => row.includes('#')), true);
    const src = nav.nearest({ x: 303, y: 153 }, 'land'), dest = nav.nearest({ x: 345, y: 148 }, 'water');
    assert.equal(nav.route(src, dest, 'land').length, 0);
    assert.ok(nav.route(src, dest, 'amphibious').length > 0);
});
test('Rarity lottery follows tier masses independent of the number of eligible species', () => {
    const sample = Object.keys(RATES).flatMap((rarity, j) => Array.from({ length: 1 + 3 * j }, (_, i) => ({ ...species[0], id: j * 100 + i, rarity, period: 'any', abilities: ['walk'] })));
    const sp = new Spawner(sample), r = new Random(712);
    const counts = {};
    for (let i = 0; i < 65000; i++) {
        const s = sp.pick(r, 'land', 12, 'clear', 0, []);
        counts[s.rarity] = (counts[s.rarity] ?? 0) + 1;
    }
    for (const [tier, rate] of Object.entries(RATES))
        assert.ok(Math.abs(counts[tier] / 65000 - rate / 100) < (tier === 'exceptional' ? .0007 : .008), tier);
    const subset = new Spawner(sample.filter(s => ['rare', 'uncommon'].includes(s.rarity)));
    let rare = 0;
    for (let i = 0; i < 18000; i++)
        if (subset.pick(r, 'land', 12, 'clear', 0, []).rarity === 'rare')
            rare++;
    assert.ok(Math.abs(rare / 18000 - 8 / 33) < .012);
});
test('Climate, niche and cooldown gate spawns and recent diversity stays bounded', () => {
    const speciesA = { ...species[0], period: 'night', abilities: ['swim'] }, sp = new Spawner([speciesA]);
    const r = new Random(2);
    assert.equal(sp.pick(r, 'land', 23, 'clear', 0, []), undefined);
    assert.equal(sp.pick(r, 'water', 12, 'rain', 0, []), undefined);
    assert.equal(sp.pick(r, 'water', 23, 'rain', 0, []).id, speciesA.id);
    sp.record(speciesA, 0);
    assert.equal(sp.pick(r, 'water', 23, 'rain', speciesA.cooldown - 1, []), undefined);
    assert.ok(sp.pick(r, 'water', 23, 'rain', speciesA.cooldown, []));
    for (let i = 0; i < 400; i++)
        sp.record(speciesA, i);
    assert.equal(sp.recent.length, 14);
});
test('Profiles, explicit URL overrides and the 1024 × 600 pixel scale', () => {
    const old = cfg({ speed: 1.55, seed: 8 });
    const v = fromURL(new URLSearchParams('preset=ultra-chill&seed=0&time=18:30&fps=15'), old, 19);
    assert.equal(v.speed, .63);
    assert.equal(v.hour, 18.5);
    assert.equal(v.time, 'fixed');
    assert.equal(v.seed, 0);
    assert.equal(v.fps, 15);
    assert.equal(settings({ fps: 999, speed: 'NaN' }).speed, DEFAULTS.speed);
    assert.deepEqual(viewport(1024, 600, 1), { width: 1024, height: 600, scale: 2 });
    assert.deepEqual(viewport(1024, 576, 1), { width: 983.04, height: 576, scale: 1.92 });
    assert.deepEqual(viewport(512, 300, 2), { width: 512, height: 300, scale: 2 });
    for (const [x, y, dpr] of [[1920, 1080, 1], [1440, 900, 2], [320, 450, 1]]) {
        const r = viewport(x, y, dpr);
        assert.ok(r.width <= x && r.height <= y);
        assert.ok(Math.abs(r.width / r.height - 512 / 300) < .00001);
    }
});
test('Time modes, gradual cloud cover and weather-compatible events', () => {
    const v = cfg({ time: 'cycle', cycleMinutes: 2, hour: 3, weather: 'clear' }), e = new Environment(new Random(5), v, stamp);
    e.step(30, v, stamp);
    assert.ok(e.hour > 8.5 && e.hour < 10);
    const rain = { ...v, weather: 'rain' };
    e.step(.125, rain, stamp);
    assert.ok(e.current.rain < .01);
    e.step(36, rain, stamp);
    assert.equal(e.current.rain, .88);
    e.step(2, { ...rain, time: 'fixed', hour: 21 }, stamp);
    assert.equal(e.hour, 21);
    const actual = new Date(2026, 2, 2, 17, 30, 0).getTime();
    e.step(1, { ...v, time: 'local' }, actual);
    assert.equal(e.hour, 17.5);
    assert.equal(periodWeight('night', 12), 0);
    assert.equal(periodWeight('day', 0), 0);
    const r = new Random(133);
    for (let i = 0; i < 200; i++) {
        assert.notEqual(occasion(r, 12, 'clear'), 'meteor');
        assert.notEqual(occasion(r, 23, 'rain'), 'fireflies');
    }
});
test('Clock uses identical simulation time at 15, 30 and 60 FPS and bounds resume work', () => {
    const totals = [15, 30, 60].map(fps => {
        const c = new FixedClock();
        let t = 0;
        c.advance(0, () => {
        }, () => {
        });
        for (let i = 1; i <= fps * 60; i++)
            c.advance(i * 1000 / fps, d => t += d, () => {
            });
        return t;
    });
    for (const t of totals)
        assert.ok(Math.abs(t - 60) <= STEP);
    const c = new FixedClock();
    let ticks = 0, resumes = 0;
    c.advance(0, () => {
    }, () => {
    });
    c.advance(3600000, () => ticks++, d => resumes = d);
    assert.equal(ticks, 0);
    assert.equal(resumes, 3600);
    c.advance(3600125, () => ticks++, () => {
    });
    assert.equal(ticks, 1);
});
test('Seeded simulation produces repeatable states', () => {
    const a = create(), b = create(), c = create({ seed: 43 });
    for (let i = 0; i < 2800; i++)
        for (const w of [a, b, c])
            w.step(STEP, stamp + i * STEP * 1000);
    assert.deepEqual(a.residents, b.residents);
    assert.deepEqual(a.fx.items, b.fx.items);
    assert.notDeepEqual(a.residents, c.residents);
});
test('Settings and ecology survive reload; corrupt or stale data is harmless', () => {
    const s = memory(), w = create(), v = w.cfg;
    savePrefs(s, v);
    assert.deepEqual(readPrefs(s), v);
    const h = w.env.snapshot();
    h.berries[0] = .2;
    saveHabitat(s, v.seed, stamp, h);
    const snap = readHabitat(s, v.seed, stamp + 3600000);
    assert.equal(snap.offline, 3600);
    assert.deepEqual(snap.habitat.berries, h.berries);
    assert.equal(readHabitat(s, 100, stamp), undefined);
    const restored = new Environment(new Random(8), v, stamp, snap.habitat, snap.offline);
    assert.ok(restored.berries[0] > .2);
    s.setItem('living-world.habitat.v1', '{broken');
    assert.equal(readHabitat(s, v.seed, stamp), undefined);
    s.setItem('living-world.habitat.v1', JSON.stringify({ seed: v.seed, version: 1, stamp, habitat: { ...h, berries: [{}] } }));
    assert.equal(readHabitat(s, v.seed, stamp), undefined);
    const locked = {
        getItem() {
            throw Error('disabled');
        }, setItem() {
            throw Error('disabled');
        }
    };
    assert.equal(readPrefs(locked), undefined);
    savePrefs(locked, v);
});
test('Social contact, natural departure and rain ripples respect limits', () => {
    const w = create();
    const pikachu = species.find(s => s.id === 25);
    const a = makeResident(20, pikachu, 'land', { x: 128, y: 148 }, w.rng, true, false);
    const b = { ...a, x: 136, uid: 21 };
    a.socialLeft = b.socialLeft = 0;
    assert.equal(meet(a, b, w.fx, w.rng), true);
    assert.equal(a.state, 'social');
    assert.equal(b.partner, a.uid);
    assert.notEqual(a.dir, b.dir);
    const water = species.find(s => s.id === 129);
    const fish = makeResident(22, water, 'water', { x: 384, y: 145 }, w.rng, true, false);
    depart(fish, w.nav, w.rng);
    assert.equal(fish.state, 'hide');
    const effects = new Effects();
    for (let i = 0; i < 1000; i++)
        effects.add('ripple', fish, 2);
    assert.equal(effects.items.length, EFFECT_LIMIT);
    effects.step(3);
    assert.equal(effects.items.length, 0);
    w.react({ x: 380, y: 140 });
    assert.ok(w.fx.items.some(e => e.kind === 'ripple'));
});
test('A zero density world remains autonomous and free of residents', () => {
    const w = create({ density: 0 });
    for (let i = 0; i < 2000; i++)
        w.step(.5, stamp + i * 500);
    assert.equal(w.residents.length, 0);
    assert.ok(w.env.berries[0] > .86);
});
test('A full simulated day at production tick resolution stays bounded', () => {
    const w = create({ seed: 20261201, time: 'cycle' }), seen = new Set(), states = new Set(), weathers = new Set();
    const activity = { east: 0, west: 0, showers: 0, rainSeconds: 0, reactions: 0, puddleGames: 0 };
    const max = { land: 0, water: 0, air: 0, effects: 0 };
    let empty = 0;
    const limit = caps(w.cfg);
    const lanes = ['land', 'water', 'air'];
    const start = performance.now();
    let ticks = 0;
    for (let t = 0; t < 86400; t += STEP) {
        const raining = w.env.showers;
        w.step(STEP, stamp + t * 1000);
        if (w.env.showers) {
            if (!raining) activity.showers++;
            activity.rainSeconds += STEP;
        }
        ticks++;
        const count = { land: 0, water: 0, air: 0 };
        for (const a of w.residents) {
            assert.ok(Number.isFinite(a.x + a.y + a.timeLeft + a.altitude));
            seen.add(a.species.id);
            states.add(a.state);
            count[a.lane]++;
            assert.ok(fits(a.species, a.lane));
            if (a.crossing?.elapsed === 0) activity[a.crossing.to.x > a.crossing.from.x ? 'east' : 'west']++;
            if (a.rainExit?.at === w.time) activity.reactions++;
            if (a.splash?.elapsed === 0) activity.puddleGames++;
            if (a.lane !== 'air') {
                const outside = a.y < 0 || a.y >= w.map.height;
                const crossing = a.passage === 'trail' && ['arrive', 'depart'].includes(a.state) && trailLeg(w.nav, a);
                const hop = a.crossing?.elapsed >= 0 && a.x >= 380 && a.x <= 420 &&
                    a.y >= 248 && a.y <= 252 && a.depth === 0;
                assert.ok(crossing || hop || !outside && w.nav.can(w.nav.index(a), a.mode),
                    'Invalid movement for ' + a.species.name + ' at ' + a.x + ',' + a.y);
            }
        }
        for (const l of lanes) {
            max[l] = Math.max(max[l], count[l]);
            assert.ok(count[l] <= limit[l]);
        }
        if (!w.residents.length)
            empty += STEP;
        weathers.add(w.env.weather);
        max.effects = Math.max(max.effects, w.fx.items.length);
        assert.ok(max.effects <= EFFECT_LIMIT);
    }
    assert.ok(seen.size >= 40);
    assert.ok(weathers.size >= 5);
    assert.ok(w.eventCount > 0 && w.meetings > 0);
    assert.ok(activity.east && activity.west && activity.reactions && activity.puddleGames);
    for (const key of ['submerge', 'surface', 'leap', 'fly', 'perch', 'eat', 'social', 'shelter', 'hide'])
        assert.ok(states.has(key), key);
    console.log(JSON.stringify({
        hours: 24, ticks, seed: w.cfg.seed, activity, uniqueSpecies: seen.size, visits: w.spawnCount, weatherStates: weathers.size,
        weatherChanges: w.weatherChanges, events: w.eventCount, meetings: w.meetings, emptySeconds: empty, peak: max, states: [...states].sort(), wallSeconds: +((performance.now() - start) / 1000).toFixed(2)
    }));
});
test('Local rarity settings, empty tiers and entry habitats remain independent', () => {
    const v = rarityRates({ common: 0, rare: 3, uncommon: -4, exceptional: 'invalid' });
    assert.equal(v.common, 0);
    assert.equal(v.rare, 3);
    assert.equal(v.uncommon, 25);
    assert.equal(v.exceptional, .2);
    const rng = new Random(40), sp = new Spawner(species);
    for (let i = 0; i < 100; i++) {
        const a = sp.pick(rng, 'land', 12, 'clear', 0, [], 'shore');
        assert.ok(a.habitats.includes('shore'));
    }
    const blank = new Spawner(species, Object.fromEntries(Object.keys(RATES).map(k => [k, 0])));
    assert.equal(blank.pick(rng, 'land', 12, 'clear', 0, []), undefined);
});
test('Every species keeps its native pixels through walking, resting and water occlusion', () => {
    const w = create();
    let calls = 0;
    const ctx = {
        fillRect() {
        }, drawImage(_, sx, sy, width, height, x, y, drawnW, drawnH) {
            assert.deepEqual([drawnW, drawnH], [width, height]);
            assert.ok([sx, sy, x, y, width, height].every(Number.isInteger));
            if (width > 3 && height > 0) calls++;
        }
    };
    const assets = {
        reference: s => pack[s.art].walk,
        get: (s, k) => ({ frame: pack[s.art][k] ?? pack[s.art].walk, image: null })
    };
    for (const s of species) {
        for (const [i, state] of ['idle', 'walk', 'sleep', 'surface', 'submerge', 'hide'].entries()) {
            const lane = s.abilities.includes('fly') ? 'air' : s.abilities.includes('swim') ? 'water' : 'land';
            const pos = lane === 'water' ? { x: 390, y: 122 } : { x: 181, y: 180 };
            const a = makeResident(1, s, lane, pos, w.rng, true, false);
            a.state = state;
            a.timeLeft = 2;
            a.total = 4;
            a.dir = i;
            a.depth = state === 'submerge' ? .5 : .21;
            if (state === 'walk')
                a.path = [pos];
            Renderer.prototype.resident.call({ ctx, assets, picking: { body() {} }, landscape: { reflectActor() {} } }, a, w, .25, 12);
        }
    }
    assert.ok(calls >= species.length * 6);
});
test('Swimming fish stay in profile in all travel directions and glide over traversable water', async () => {
    const { waterPose } = await import('../dist/modules/swimming.js');
    const w = create({ seed: 5200, hour: 13, weather: 'clear' });
    w.residents.length = 0;
    const fish = w.spawn('water', true, species.find(s => s.id === 129));
    assert.ok(fish);
    for (let dir = 0; dir < 8; dir++)
        for (let i = 0; i < 20; i++) {
            const pose = waterPose({ ...fish, dir }, pack['129'].swim, i / 3);
            assert.ok([2, 6].includes(pose.dir) && pose.frame >= 0 && pose.frame < 4);
        }
    let distance = 0;
    for (let i = 0; i < 80 / STEP; i++) {
        w.step(STEP, stamp + i * STEP * 1000);
        assert.ok(w.nav.can(w.nav.index(fish), 'water'));
        assert.ok(!['rest', 'sleep'].includes(fish.state));
        distance += Math.hypot(fish.x - fish.prev.x, fish.y - fish.prev.y);
    }
    assert.ok(distance > 90);
    assert.equal(pack['129'].shinyIdle.frames, 4);
});
test('Birds enter fully offscreen, cross to the other side and only pause on tree crowns', async () => {
    const { planFlight, beginFlight, advanceFlight } = await import('../dist/modules/flight.js');
    const w = create();
    const a = w.spawn('air', false, species.find(s => s.id === 276));
    assert.equal(pack['276'].fly.frames, 2);
    for (let i = 0; i < 150; i++) {
        const perch = i % 2 === 0;
        const p = planFlight(a, map, w.rng, 1, perch);
        beginFlight(a, p);
        const xs = [p.from.x, p.to.x], ys = [p.from.y, p.to.y];
        assert.ok(Math.min(...xs) < -35 && Math.max(...xs) > 545 || Math.min(...ys) < 0 && Math.max(...ys) > 374);
        assert.ok(a.total < 32);
        if (perch) {
            a.age = p.first + p.pause / 2;
            assert.equal(advanceFlight(a), false);
            assert.equal(a.state, 'perch');
            assert.ok(map.props.some(t => t.k === 'tree' && t.x === a.x && t.y === a.y));
            assert.equal(a.altitude, 24);
        }
        else
            assert.equal(p.stop, undefined);
        a.age = a.total;
        assert.equal(advanceFlight(a), true);
        assert.deepEqual({ x: a.x, y: a.y }, p.to);
    }
});
test('Mew uses only the rare active-time timer, resumes after sleep and leaves in seconds', () => {
    const w = create();
    const mew = species.find(s => s.id === 151);
    assert.equal(new Spawner([mew]).pick(w.rng, 'air', 12, 'clear', 0, []), undefined);
    assert.ok(w.mewIn >= 3600);
    w.mewIn = .25;
    w.cfg.events = 0;
    w.step(STEP, stamp);
    assert.equal(w.mewIn, .25);
    w.cfg.events = 1;
    const storage = memory();
    saveHabitat(storage, w.cfg.seed, stamp, w.snapshot());
    const wake = stamp + 86400000;
    const v = new World(map, species, w.cfg, wake, shiny, readHabitat(storage, w.cfg.seed, wake));
    assert.equal(v.mewIn, .25);
    for (const instance of [v, w]) {
        instance.step(STEP, wake);
        instance.step(STEP, wake + 125);
        assert.equal(instance.mythicalVisits, 1);
        assert.ok(instance.mewIn >= 3600);
        const visitor = instance.residents.find(a => a.species.id === 151);
        assert.ok(visitor.flight.mythical && visitor.total >= 10 && visitor.total <= 12);
        for (let i = 0; i < 13 / STEP; i++)
            instance.step(STEP, wake + i * 125);
        assert.ok(!instance.residents.includes(visitor));
    }
    assert.equal(v.mewIn, w.mewIn);
});
test('The default clock advances 25% faster and completes a day in 28 minutes 48 seconds', () => {
    const config = settings({});
    assert.equal(config.time, 'cycle');
    assert.equal(config.cycleMinutes, 28.8);
    const e = new Environment(new Random(17), config, stamp);
    const start = e.hour;
    for (let i = 1; i <= 36; i++) {
        e.step(48, config, stamp);
        if (i === 18)
            assert.ok(e.hour > 19 && e.hour < 22);
        assert.ok(e.weatherLeft <= 480);
    }
    assert.ok(Math.abs(e.hour - start) < 1e-6);
});
function socialFixture(w, id, lane, x, y) {
    const a = w.spawn(lane, true, species.find(s => s.id === id));
    Object.assign(a, { x, y, prev: { x, y }, state: 'idle', path: [], visitLeft: 90, socialLeft: 0 });
    return a;
}
test('Stories fit the season, weather and habitat, skip the last subject and finish through changes', () => {
    const subjects = new Set();
    for (const [season,hour,weather,wet,expected] of [
        ['spring',13,'clear',false,'blossom'], ['summer',13,'clear',false,'shade'],
        ['autumn',13,'clear',false,'harvest'], ['winter',13,'clear',false,'snowball'],
        ['spring',13,'rain',false,'rainbow'], ['summer',22,'clear',true,'wish'],
        ['summer',13,'clear',true,'pearl']
    ]) {
        const w = create({seed:6954, season, time:'fixed', hour, weather});
        w.residents.length = 0;
        const a = wet ? socialFixture(w,194,'water',411,150) : socialFixture(w,255,'land',219,174);
        const b = wet ? socialFixture(w,258,'water',381,150) : socialFixture(w,133,'land',247,174);
        const chosen = new Set();
        let previous;
        for (let i=0; i<160; i++) {
            for (const p of [a,b]) { p.socialLeft = 0; p.state = 'idle'; }
            assert.ok(startConversation(w,a,b,previous));
            assert.equal(a.topic,b.topic);
            assert.notEqual(a.topic,previous);
            previous = a.topic;
            subjects.add(a.topic);
            chosen.add(a.topic);
            if (hour===22) assert.ok(!['rainbow','sunshine','shade'].includes(a.topic));
            if (wet) assert.ok(!['race','harvest','surprise','present'].includes(a.topic));
        }
        assert.ok(chosen.has(expected),expected);
        const before = lineFor(a,a.total*.65);
        w.env.season.preview = 'winter';
        assert.deepEqual(lineFor(a,a.total*.65),before);
    }
    assert.equal(subjects.size,22);
});

test('Reciprocal play uses the ordinary conversation and both participants leave it', () => {
    const w = create({ seed: 6954, hour: 13, weather: 'clear' });
    w.residents.length = 0;
    const a = socialFixture(w, 255, 'land', 219, 174);
    const b = socialFixture(w, 133, 'land', 247, 174);
    assert.ok(startConversation(w, a, b));
    assert.ok(a.topic && a.topic === b.topic);
    b.dir = 0;
    const reply = w.react(a, a);
    assert.equal(reply.subject, a);
    assert.equal(reply.partner, b);
    assert.equal(reply.symbol, 'question');
    const remaining = a.timeLeft;
    for (let i = 0; i < 5; i++) w.step(STEP, stamp + i * 125);
    assert.equal(a.timeLeft, remaining);
    assert.equal(b.timeLeft, remaining);
    w.step(STEP, stamp + 625);
    assert.equal(a.timeLeft, remaining - STEP);
    assert.equal(b.timeLeft, a.timeLeft);
    assert.equal(b.dir, 6);
    assert.equal(a.state, 'social');
    assert.equal(b.state, 'social');
    a.interaction = b.interaction = 'play';
    assert.equal(a.partner, b.uid);
    // Choose the garden story for its playful heart ending. A sleepy summer
    // conversation has its own ending even when the pair normally plays.
    a.topic = b.topic = 'garden';
    assert.equal(b.partner, a.uid);
    assert.equal(a.interaction, 'play');
    assert.ok(a.total >= 9 && a.total <= 11.5);
    assert.ok(Math.abs(a.x - b.x) >= 26 && a.y === b.y);
    assert.equal(lineFor(a, .08 * a.total)?.symbol, 'dots');
    assert.equal(lineFor(a, .22 * a.total, 'garden')?.symbol, 'sprout');
    assert.equal(lineFor(b, .48 * b.total, 'garden')?.symbol, 'flower');
    assert.equal(lineFor(a, .65 * a.total, 'garden')?.symbol, 'butterfly');
    assert.equal(lineFor(b, .22 * b.total), undefined);
    assert.equal(lineFor(b, .39 * b.total)?.symbol, 'dots');
    assert.equal(lineFor(a, .90 * a.total)?.symbol, 'heart');
    assert.equal(lineFor(b, .90 * b.total)?.symbol, 'heart');
    assert.equal(lineFor(b, b.total), undefined);
    assert.equal((a.dir + 4) % 8, b.dir);
    for (let i = 6; i < 13 / STEP; i++)
        w.step(STEP, stamp + i * 125);
    assert.notEqual(a.state, 'social');
    assert.notEqual(b.state, 'social');
});
test('All lake species keep valid profile poses, including shiny variants', async () => {
    const { waterPose } = await import('../dist/modules/swimming.js');
    const w = create();
    const swimmers = species.filter(s => s.abilities.includes('swim') && s.appearance !== 'extraordinary');
    assert.equal(swimmers.length, 43);
    for (const s of swimmers) {
        const set = pack[s.art];
        const amphibious = s.abilities.includes('walk');
        for (const shiny of [false, true]) {
            if (shiny && !set.shiny)
                continue;
            const a = makeResident(55, s, 'water', { x: 364, y: 140 }, w.rng, true, shiny);
            const f = s.id === 129 || s.primary ? (shiny ? set.shinySwim : set.swim) :
                (shiny ? set.shinyIdle ?? set.shiny : (amphibious ? set.idle : set.walk));
            assert.equal(f.dirs, 8);
            for (let tick = 0; tick < 240; tick++) {
                a.dir = tick % 8;
                a.swimDir = (tick % 2) ? 2 : 6;
                const pose = waterPose(a, f, tick * STEP);
                assert.equal(pose.dir, a.swimDir);
                assert.ok(pose.frame >= 0 && pose.frame < f.frames);
                if ([656, 258, 535].includes(s.id))
                    assert.ok(pose.frame < 3);
            }
        }
    }
});
test('Reviewed swimmers face the actual vertical movement in both palettes', async () => {
    const { waterPose } = await import('../dist/modules/swimming.js');
    const w = create();
    for (const id of [54, 79, 170, 194, 258, 270]) {
        const s = species.find(s => s.id === id), set = pack[s.art];
        for (const shiny of [false, true]) {
            const a = makeResident(55, s, 'water', { x: 388, y: 149 }, w.rng, true, shiny);
            const sheet = s.primary ? (shiny ? set.shinySwim : set.swim) : (shiny ? set.shiny : set.idle);
            a.path = [{ x: a.x, y: a.y + 16 }];
            a.state = 'swim';
            a.swimDir = 2;
            for (const direction of [0, 4]) {
                a.dir = direction;
                a.prev = { x: a.x - .1, y: a.y + (direction === 0 ? -1 : 1) };
                const frames = new Set();
                for (let tick = 0; tick < 120; tick++) {
                    const pose = waterPose(a, sheet, tick * STEP);
                    assert.equal(pose.dir, direction, s.name);
                    assert.ok(pose.frame >= 0 && pose.frame < sheet.frames);
                    frames.add(pose.frame);
                }
                assert.ok(frames.size > 1, s.name + ' animates while it faces a vertical stroke');
                assert.equal(waterPose(a, { ...sheet, file: 'local-assets/custom/walk.png' }, 1).dir, 2);
                assert.equal(waterPose({ ...a, state: 'submerge' }, sheet, 1).dir, 2);
                assert.equal(waterPose({ ...a, prev: { x: a.x - 1, y: a.prev.y } }, sheet, 1).dir, 2);
            }
        }
    }
});
test('Reviewed swimmers briefly face near or far on a genuine reversal in either palette', async () => {
    const { swimTurnSpeed, waterPose } = await import('../dist/modules/swimming.js');
    const w = create(), speed = 12;
    const profileOnly = new Set([7, 129, 158, 183, 363, 393, 456]);
    for (const s of species.filter(s => s.abilities.includes('swim') && s.appearance !== 'extraordinary')) {
        const set = pack[s.art], selected = !profileOnly.has(s.id);
        const amphibious = s.abilities.includes('walk');
        for (const shiny of [false, true]) {
            const sheet = s.primary || s.id === 129 ? (shiny ? set.shinySwim : set.swim) :
                (shiny ? (amphibious ? set.shinyIdle ?? set.shiny : set.shiny) : (amphibious ? set.idle : set.walk));
            for (const heading of [0, 4]) {
                const a = makeResident(55, s, 'water', { x: 378, y: 132 }, w.rng, true, shiny);
                let now = 0;
                const step = () => {
                    a.prev = { x: a.x, y: a.y };
                    now += STEP;
                    const actual = swimTurnSpeed(a, w.nav, now, STEP, speed);
                    move(a, STEP, actual);
                    return actual;
                };
                a.path = [{ x: 398, y: 132 }];
                setState(a, 'swim', 99);
                for (let i = 0; i < 14; i++) {
                    assert.equal(step(), speed);
                    assert.equal(waterPose(a, sheet, now).turning, false);
                }
                assert.equal(a.x, 398);
                setState(a, 'idle', 1);
                now += 1;
                a.path = [{ x: 376, y: heading === 0 ? 138 : 126 }];
                setState(a, 'swim', 99);
                assert.equal(step(), speed * (selected ? .42 : 1), s.name);
                const endsAt = now + .25;
                const pose = waterPose(a, sheet, now);
                assert.equal(pose.dir, selected ? heading : 6, s.name);
                assert.equal(pose.turning, selected, s.name);
                assert.ok(pose.frame >= 0 && pose.frame < sheet.frames, s.name);
                assert.equal(waterPose(a, { ...sheet, file: 'local-assets/custom/walk.png' }, now).dir, 6);
                assert.equal(step(), speed * (selected ? .60 : 1));
                assert.equal(waterPose(a, sheet, endsAt - .01).turning, selected);
                assert.equal(waterPose(a, sheet, endsAt).dir, 6);
                assert.equal(step(), speed);
                assert.equal(a.swimStroke?.turn, undefined);
            }
        }
    }
});
test('Ordinary motion slows at a reversal and forgets strokes interrupted by other actions', async () => {
    const { swimTurnSpeed } = await import('../dist/modules/swimming.js');
    const w = create({ density: 0, events: 0 });
    const s = species.find(s => s.id === 60), point = { x: 398, y: 132 };
    const a = makeResident(55, s, 'water', { x: 378, y: 132 }, w.rng, true, false);
    w.residents.splice(0, w.residents.length, a);
    a.path = [point];
    setState(a, 'swim', 99);
    const advance = () => w.step(STEP, stamp + w.time * 1000);
    for (let i = 0; i < 32 && a.path.length; i++) advance();
    assert.equal(a.x, point.x);
    assert.equal(a.state, 'idle');
    a.path = [{ x: 376, y: 132 }];
    setState(a, 'swim', 99);
    advance();
    const speed = s.speed * a.speedFactor;
    assert.ok(Math.abs((point.x - a.x) / STEP - speed * .42) < 1e-8);
    assert.equal(a.swimStroke.turn.heading, 0);
    setState(a, 'social', 99);
    assert.equal(a.swimStroke, undefined);
    assert.equal(swimTurnSpeed(a, w.nav, w.time, STEP, speed), speed);

    for (const details of [
        { goal: { x: 392, y: 132 } }, // A small correction.
        { goal: { x: 398, y: 153 } }, // A vertical glide.
        { goal: { x: 280, y: 132 } }, // The bank is outside the lake.
        { goal: { x: 376, y: 132 }, depth: .6 },
        { goal: { x: 376, y: 132 }, lastAt: w.time - 2 },
        { goal: { x: 376, y: 132 }, horizontal: 3 }
    ]) {
        Object.assign(a, point, {
            state: 'swim', depth: details.depth ?? .21, path: [details.goal],
            swimStroke: { side: 2, horizontal: details.horizontal ?? 20, lastAt: details.lastAt ?? w.time - STEP }
        });
        assert.equal(swimTurnSpeed(a, w.nav, w.time, STEP, speed), speed);
        assert.equal(a.swimStroke?.turn, undefined);
    }
});
test('A short open-water leg can turn north or south, then returns to lateral routes', async () => {
    const { swimPath, clearWater } = await import('../dist/modules/swimming.js');
    const w = create(), point = { x: 388, y: 149 };
    const wooper = makeResident(55, species.find(s => s.id === 194), 'water', point, w.rng, true, false);
    const draws = preferred => ({
        between: (lo, hi) => lo + (hi - lo) * (lo === 18 ? .05 : preferred)
    });
    for (const side of [.25, .75]) {
        wooper.dir = 2;
        const [end] = swimPath(wooper, w.nav, draws(side));
        assert.ok(end && Math.abs(end.x - point.x) < 4 && Math.abs(end.y - point.y) >= 18);
        assert.equal(Math.sign(end.y - point.y), side < .5 ? -1 : 1);
        assert.ok(clearWater(w.nav, point, end));
        wooper.dir = side < .5 ? 4 : 0;
        const [next] = swimPath(wooper, w.nav, draws(side));
        assert.ok(next && Math.abs(next.x - point.x) > Math.abs(next.y - point.y));
    }
});
test('Branches ripen gradually, lose one fruit per bite, and change kind after the last one', () => {
    const w = create(), o = w.env.orchard;
    assert.equal(map.berries.length, 6);
    const other = o.crops[1], seen = new Set();
    o.growth[0] = 0;
    for (let n = 0; n < 20; n++) {
        assert.ok(!o.pick(0));
        const duration = o.duration(0);
        assert.ok(duration >= 300 && duration <= 480);
        const tiles = new Set();
        for (let k = 0; k <= 100; k++) {
            const tile = o.tile(0, 0);
            tiles.add(tile);
            if (tile)
                assert.ok(map.atlas[tile]);
            o.grow(duration / 100);
        }
        assert.ok(tiles.size >= 7 && o.ready(0));
        const kind = o.crops[0].kind;
        seen.add(kind);
        for (let slot = 0; slot < 3; slot++) {
            assert.equal(o.tile(0, slot), 'ripe' + kind);
            assert.deepEqual(o.pick(0), { slot, tree: 0, kind });
            assert.equal(o.tile(0, slot), undefined);
        }
        assert.ok(!o.ready(0));
        assert.notEqual(o.crops[0].kind, kind);
        assert.notEqual(o.crops[0].kind, other.kind);
    }
    assert.equal(seen.size, 3);
    assert.equal(o.crops[1].picked, 0);
});
test('A partial crop survives sleep, and existing three-bush saves keep Mew and the clock', () => {
    const w = create(), o = w.env.orchard, store = memory();
    assert.ok(o.pick(1));
    assert.equal(o.crops[1].picked, 1);
    const resumed = () => {
        const data = readHabitat(store, w.cfg.seed, stamp + 3600000);
        return new World(map, species, w.cfg, stamp, shiny, data);
    };
    saveHabitat(store, w.cfg.seed, stamp, w.snapshot());
    const v = resumed();
    assert.equal(v.env.orchard.crops[1].picked, 1);
    assert.equal(v.env.orchard.tile(1, 0), undefined);
    assert.equal(v.env.orchard.pick(1).slot, 1);
    v.env.orchard.pick(1);
    o.pick(1);
    o.pick(1);
    assert.deepEqual(v.env.orchard.crops, o.crops);
    saveHabitat(store, w.cfg.seed, stamp, { ...w.snapshot(), berries: [.4, .6, .3], crops: undefined });
    const old = readHabitat(store, w.cfg.seed, stamp);
    assert.deepEqual(old.habitat.berries, [.4, .6]);
    assert.equal(old.habitat.mewLeft, w.mewIn);
    assert.ok(Math.abs(old.habitat.cycleHour - w.env.cycleHour) < 1e-10);
});
test('The orchard preview walks to a mature tree and eats all three fruits', async () => {
    const { orchardPreview } = await import('../dist/modules/preview.js');
    const w = create({ seed: 5201, hour: 13, weather: 'partly-cloudy' });
    orchardPreview(w);
    const eater = w.residents.find(a => a.species.id === 25), fish = w.residents.find(a => a.species.id === 129);
    const slots = new Set(), turns = new Set();
    for (let i = 0; i < 20 / STEP; i++) {
        w.step(STEP, stamp + i * 125);
        if (eater.state === 'eat') {
            slots.add(eater.snack.slot);
            assert.equal(eater.snack.tree, 1);
            assert.equal(eater.snack.kind, 1);
            assert.equal(eater.dir, 6);
        }
        assert.ok(w.nav.can(w.nav.index(fish), 'water'));
        turns.add(fish.swimDir);
    }
    assert.equal(slots.size, 3);
    assert.equal(turns.size, 2);
    assert.equal(w.env.orchard.crops[1].kind, 2);
    assert.ok(w.env.orchard.ready(1));
});
test('Daylight yields to the night lamp, heavy rain and the ambience control', async () => {
    const { daylight } = await import('../dist/modules/daylight.js');
    for (const args of [[23, 0.4, 0, 0, 1], [13, .4, 0, 0, 0], [12, .88, .88, 0, 1]]) {
        const { shade, sun } = daylight(...args);
        assert.equal(shade, 0);
        assert.equal(sun, 0);
    }
    assert.ok(daylight(12, .38, 0, 0, 1).shade > daylight(12, .04, 0, 0, 1).shade);
    assert.ok(daylight(12, .04, 0, 0, 1).sun > daylight(12, .38, 0, 0, 1).sun);
});
test('A preset applies immediately without changing time, weather, crop or Mew', () => {
    const w = create();
    let cfg = option(w.cfg, 'hour', '18.5');
    cfg = option(cfg, 'weather', 'rain');
    cfg = option(cfg, 'preset', 'lively');
    const before = w.cfg, habitat = w.snapshot();
    w.cfg = cfg;
    w.populationChanged(before);
    w.env.quickWeather();
    assert.deepEqual(w.snapshot(), habitat);
    assert.equal(cfg.time, 'fixed');
    assert.equal(cfg.hour, 18.5);
    assert.equal(cfg.weather, 'rain');
    assert.deepEqual(caps(cfg), { land: 7, water: 4, air: 3 });
    for (let i = 0; i < 3 / STEP; i++)
        w.step(STEP, stamp);
    assert.ok(w.env.current.rain > .8);
    cfg = option(cfg, 'hour', 'auto');
    assert.equal(cfg.weather, 'rain');
    assert.equal(cfg.time, 'cycle');
    cfg = option(cfg, 'weather', 'auto');
    assert.equal(cfg.weather, 'auto');
    assert.equal(cfg.preset, 'lively');
});
test('Visitor search matches names and padded IDs and offers both habitats to amphibians', () => {
    assert.equal(visitors(species, 'all', '').length, 150);
    assert.equal(visitors(species, 'water', '#0129')[0].name, 'Magikarp');
    assert.equal(visitors(species, 'land', 'MaGiKarP').length, 0);
    assert.equal(visitors(species, 'land', 'mud').some(s => s.id === 258), true);
    assert.equal(visitors(species, 'water', 'mud').some(s => s.id === 258), true);
    for (const s of species)
        assert.ok(fits(s, laneFor(s, 'all')));
});
test('Manual visits bypass rarity and schedule limits while keeping their habitat and the mythical timer', () => {
    const w = create({ hour: 22, weather: 'rain' });
    assert.equal(w.invite(129, 'land'), 'invalid');
    assert.equal(w.invite(129, 'water'), 'arriving');
    let a = w.residents.at(-1);
    assert.ok(w.nav.isWater(a) && a.depth > .8);
    assert.equal(w.invite(25, 'land'), 'arriving');
    a = w.residents.at(-1);
    assert.ok(w.nav.inTrailMargin(a) && trailLeg(w.nav, a));
    const timer = w.mewIn;
    assert.equal(w.invite(151, 'air'), 'arriving');
    a = w.residents.at(-1);
    assert.ok(a.flight && (a.x < 0 || a.x > 512));
    assert.equal(w.invite(151, 'air'), 'here');
    assert.equal(w.mewIn, timer);
    assert.equal(w.mythicalVisits, 0);
    assert.equal(w.invite(-1, 'water'), 'invalid');
});
test('Repeated invitations wait for an exit and cannot flood a habitat', () => {
    const w = create({ preset: 'ultra-chill' });
    for (let i = 0; i < 3; i++)
        assert.equal(w.invite(276, 'air'), 'arriving');
    assert.equal(w.invite(163, 'air'), 'waiting');
    assert.equal(w.invite(151, 'air'), 'occupied');
    let arrived = false;
    for (let i = 0; i < 50 / STEP; i++) {
        w.step(STEP, stamp);
        const sky = w.residents.filter(a => a.flight);
        assert.ok(sky.length <= caps(w.cfg).air + 2);
        if (sky.some(a => a.species.id === 163 && a.invited))
            arrived = true;
    }
    assert.ok(arrived);
});
test('Aquatic visitors face each other, answer in a bubble, and resume swimming', () => {
    const w = create({ seed: 39, hour: 18.2, weather: 'clear' });
    w.residents.length = 0;
    const a = socialFixture(w, 194, 'water', 411, 150);
    const b = socialFixture(w, 258, 'water', 381, 150);
    assert.ok(meet(a, b, w.fx, w.rng));
    a.interaction = b.interaction = 'bow';
    assert.ok(w.nav.isWater(a) && w.nav.isWater(b));
    assert.equal(a.swimDir, 6);
    assert.equal(b.swimDir, 2);
    assert.equal(lineFor(b, b.total * .4).symbol, 'question');
    assert.equal(lineFor(a, a.total * .81).symbol, 'happy');
    assert.equal(lineFor(b, b.total * .84).symbol, 'heart');
    assert.equal(meetingSpots(a, { ...b, x: 204, y: 141 }, w), undefined);
    for (let i = 0; i < 13 / STEP; i++)
        w.step(STEP, stamp + i * 125);
    assert.notEqual(a.state, 'social');
    assert.notEqual(b.state, 'social');
});

test('Per-sheet immersion preserves legacy sheets and rejects invalid waterlines',()=>{
    const sheet=pack['129'].swim;
    assert.equal(sheet.surfaceCut,7);assert.equal(sheet.h,28);
    assert.ok(validFrame({...sheet,surfaceCut:undefined}));
    for(const surfaceCut of [-1,27,1.5,NaN,Infinity,'7'])assert.equal(validFrame({...sheet,surfaceCut}),false);
    assert.equal(pack['129'].shinySwim.surfaceCut,7);
});

test('Special visits are discoverable by filter, name and Pokédex number',()=>{
    assert.deepEqual(visitors(species,'special','').map(s=>s.id).sort((a,b)=>a-b),[130,144,145,146,151,243,244,245]);
    for(const id of [243,244,245]) {
        const s=species.find(s=>s.id===id);
        assert.equal(visitors(species,'special',s.name)[0].id,id);
        assert.equal(visitors(species,'all','#0'+id)[0].id,id);
        assert.equal(laneFor(s,'special'),'land');
    }
});
