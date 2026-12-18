import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { firefly } from '../dist/modules/atmosphere.js';
import { depart, setState } from '../dist/modules/behaviour.js';
import { previewResident } from '../dist/modules/cozy-preview.js';
import { blossom } from '../dist/modules/cozy-sites.js';
import { cleanHabitat } from '../dist/modules/environment.js';
import { readPrefs, savePrefs } from '../dist/modules/persistence.js';
import { steppingStonePreview } from '../dist/modules/preview.js';
import { pools, splashLift } from '../dist/modules/rain.js';
import { approachStone } from '../dist/modules/resident-visits.js';
import { fromURL, settings, wallpaperLink } from '../dist/modules/settings.js';
import { grassTypes, puddlePlayer, rainFriendly, Spawner } from '../dist/modules/spawning.js';
import { stoneLift } from '../dist/modules/stepping-stone.js';
import { STEP, World } from '../dist/modules/world.js';

const read = name => JSON.parse(readFileSync(new URL('../dist/art/' + name + '.json', import.meta.url)));
const map = read('map'), species = read('species');
const clock = Date.UTC(2026, 11, 17, 13);
function create(cfg = {}, saved) {
    const s = settings({ seed: 5282, time: 'fixed', hour: 13, weather: 'clear', season: 'summer', ...cfg });
    const w = new World(map, species, s, clock, new Set(), saved);
    if (!saved) w.residents.length = 0;
    return w;
}
function advance(w, seconds = STEP) {
    for (let i = 0; i < seconds / STEP; i++) w.step(STEP, clock + (w.time + STEP) * 1000);
}
function restore(w, seconds = 0) {
    return create(w.cfg, { habitat: cleanHabitat(w.snapshot()), offline: seconds });
}

test('Both banks reach the same stone without opening a normal walking route through water', () => {
    const w = create(), nav = w.nav;
    const { west, stone, east } = nav.crossing;
    assert.ok(nav.isWater(stone) && !nav.isWater(west) && !nav.isWater(east));
    assert.deepEqual(nav.route(east, west, 'land'), []);
    for (const p of nav.points.land.filter(p => nav.eastBank(p))) {
        assert.ok(nav.index(p) === nav.index(east) || nav.route(p, east, 'land').length, JSON.stringify(p));
    }
    for (const end of nav.trailEnds) assert.ok(nav.route(west, end.landing, 'land').length);
    assert.ok(!nav.can(nav.index(stone), 'amphibious'));
});

test('All 93 walkers pause, hop twice and clear the landing on either bank, including Slakoth', () => {
    const w = create({ events: 0 });
    let count = 0;
    for (const s of species.filter(s => s.abilities.includes('walk') && s.appearance !== 'extraordinary')) {
        for (const east of [false, true]) {
            steppingStonePreview(w, s.id, east);
            const a = w.residents[0], { from, to, stone } = a.crossing;
            assert.equal(a.species.id, s.id);
            let takeoff = 0, midway = 0, peaks = 0, up = false;
            for (let i = 0; i < 80 && a.crossing; i++) {
                advance(w);
                if (!a.crossing || a.crossing.elapsed < 0) continue;
                if (a.x === from.x) takeoff++;
                if (a.x === stone.x && a.y === stone.y) midway++;
                const lift = stoneLift(a.crossing, 1);
                if (lift > 3 && !up) peaks++;
                up = lift > 3;
                assert.equal(a.depth, 0);
                assert.ok(a.x >= 380 && a.x <= 420 && a.y >= 248 && a.y <= 252);
            }
            assert.ok(takeoff >= 5 && midway >= 4 && peaks === 2, s.name);
            assert.deepEqual([a.x, a.y], [to.x, to.y]);
            assert.ok(a.path.length && !a.crossing);
            count++;
        }
    }
    assert.equal(count, 186);
});

test('Sentret can visit both banks and prefers a fresh entrance on a later visit', () => {
    const sentret = species.find(s => s.id === 161);
    let east = 0, flips = 0;
    const goals = new Set();
    for (let seed = 1; seed <= 160; seed++) {
        const w = create({seed});
        const starter = w.spawn('land', true, sentret);
        if (w.nav.eastBank(starter)) east++;
        w.residents.length = 0;
        const first = w.spawn('land', false, sentret);
        w.residents.length = 0;
        const memory = cleanHabitat(w.snapshot());
        assert.equal(memory.lastTrails[161], first.y);
        assert.equal(memory.visitRandom, w.rng.state);
        const next = restore(w);
        const second = next.spawn('land', false, sentret);
        if (second.y !== first.y) flips++;
        steppingStonePreview(w, 161, false);
        const a = w.residents[0];
        for (let i = 0; i < 80 && a.crossing; i++) advance(w);
        const goal = a.path.at(-1);
        assert.ok(goal && w.nav.eastBank(goal) && !w.nav.isWater(goal));
        goals.add(w.nav.index(goal));
        assert.equal(restore(w).snapshot().lastEast, 161);
    }
    assert.ok(east > 1 && east < 25 && flips > 114 && flips < 160 && goals.size > 12,
        JSON.stringify({east,flips,goals:goals.size}));
});

test('A visitor returns from the northeast to leave by a trail. A reload never strands it on water', () => {
    const w = create();
    const a = previewResident(w, 161, 484, 84, 'land');
    depart(a, w.nav, w.rng);
    assert.ok(a.crossing?.exit);
    let landed = false, trail = false;
    for (let t = 0; t < 95 && w.residents.includes(a); t += STEP) {
        advance(w);
        if (a.crossing?.elapsed === 1.375) {
            landed = true;
            const reloaded = restore(w);
            const b = reloaded.residents.find(b => b.species.id === 161);
            assert.ok(b && !reloaded.nav.isWater(b) && reloaded.nav.eastBank(b));
        }
        if (a.passage === 'trail') trail = true;
    }
    assert.ok(landed && trail && !w.residents.includes(a));
});

test('A blocked landing is never used and Rest lets a jump finish before sleep', () => {
    const w = create();
    steppingStonePreview(w, 287, false);
    const b = previewResident(w, 133, 420, 252, 'land');
    advance(w, 4);
    const a = w.residents[0];
    assert.ok(!a.crossing && a.x < 381 && b.x === 420);
    steppingStonePreview(w, 287, true);
    const c = w.residents[0];
    advance(w, 3.25);
    assert.ok(c.crossing.elapsed > .625);
    w.cfg.rest = true;
    advance(w, 15);
    assert.ok(!c.crossing && !w.nav.isWater(c) && c.x <= 380 && c.state === 'sleep');
});

test('A wader leaving the shallows loses its last bit of swim depth before the approach', () => {
    const w = create();
    const a = previewResident(w, 341, 428, 252, 'land');
    a.depth = .00875;
    a.prevDepth = .04;
    assert.ok(approachStone(a, w.nav));
    assert.equal(a.depth, 0);
    assert.equal(a.prevDepth, 0);
});

for (const manual of [true, false]) test((manual ? 'Rain button' : 'Natural drizzle') +
    ' sends walkers out via the trails and brings amphibians while preserving plants, flights and swimmers', () => {
    const w = create({ events: 0 });
    const west = previewResident(w, 25, 220, 152, 'land');
    const east = previewResident(w, 161, 444, 188, 'land');
    const plant = previewResident(w, 1, 140, 180, 'land');
    const friend = previewResident(w, 194, 180, 196, 'land');
    const fish = previewResident(w, 129, 368, 180, 'water');
    const bird = previewResident(w, 276, 0, 0, 'air');
    if (manual) {
        w.cfg.weather = 'rain';
        w.env.quickWeather();
    } else {
        w.cfg.weather = 'auto';
        w.env.weatherLeft = 0;
        w.env.autoWeather = 'overcast';
        w.env.rng.pick = () => 'drizzle';
    }
    for (let i = 0; i < 48 && !west.rainExit; i++) advance(w);
    assert.ok(west.rainExit && east.rainExit && w.env.current.rain >= .04);
    assert.ok([plant, friend, fish, bird].every(a => !a.rainExit));
    const trails = new Set();
    let hopped = false;
    for (let i = 0; i < 60 / STEP; i++) {
        advance(w);
        for (const a of [west, east]) if (a.passage === 'trail') trails.add(a.uid);
        hopped ||= east.crossing?.elapsed > 1;
    }
    assert.equal(trails.size, 2);
    assert.ok(hopped && !w.residents.includes(west) && !w.residents.includes(east));
    assert.ok([plant, friend, fish].every(a => w.residents.includes(a)));
    const newcomers = w.residents.filter(a => a.lane === 'land' && a !== plant && a !== friend);
    assert.ok(newcomers.length >= 2 && newcomers.every(a => rainFriendly(a.species)));
    assert.ok(newcomers.filter(a => puddlePlayer(a.species)).length >= 2);
    w.cfg.weather = 'clear';
    advance(w);
    assert.ok(newcomers.every(a => w.residents.includes(a) && !a.rainExit));
    assert.equal(w.rain.replacements, 0);
});

test('A group can give way near the same trail instead of restarting their detours', () => {
    const w = create({ events: 0 });
    const group = [[417,228,92],[446,212,76],[831,196,92],[610,220,116]].map(([id,x,y]) =>
        previewResident(w,id,x,y,'land'));
    w.cfg.weather = 'rain';
    w.env.quickWeather();
    advance(w, 45);
    assert.ok(group.every(a => !w.residents.includes(a)));
    assert.ok(w.residents.filter(a => a.lane === 'land').every(a => rainFriendly(a.species)));
});

test('Every eligible amphibian splashes twice on contact, including on an ordinary walk. Grass takes priority', () => {
    const w = create({ weather: 'rain', events: 0 });
    w.env.wetness = 1;
    for (const p of pools) assert.ok(w.nav.can(w.nav.index(p), 'land') && !w.nav.isWater(p));
    let jumping = 0;
    for (const s of species.filter(s => s.abilities.includes('walk') && s.abilities.includes('swim'))) {
        w.residents.length = 0;
        const a = previewResident(w, s.id, 156, 172, 'land');
        w.rain.next = w.time + 60;
        a.path = [{x: 196, y: 168}];
        setState(a, 'walk', 9999);
        let last = 0, peaks = 0;
        for (let t = 0; t < 11; t += STEP) {
            advance(w);
            const jump = a.splash ? splashLift(a.splash.elapsed) : 0;
            if (jump && !last) peaks++;
            last = jump;
        }
        assert.equal(peaks, grassTypes.has(s.id) ? 0 : 2, s.name);
        if (peaks) jumping++;
    }
    assert.equal(jumping, 21);
});

test('Puddles dry over one real minute, including reloads. New showers restart the clock', () => {
    const w = create({ weather: 'rain', density: 0, speed: .3, ambient: 0, cycleMinutes: 2 });
    advance(w, 30);
    assert.equal(w.env.wetness, 1);
    w.cfg.weather = 'clear';
    advance(w, 30);
    assert.ok(Math.abs(w.env.wetness - .5) < 1e-8);
    const resumed = restore(w, 29);
    assert.ok(resumed.env.wetness > 0);
    advance(resumed, 1);
    assert.equal(resumed.env.wetness, 0);
    w.cfg.weather = 'drizzle';
    advance(w, 12);
    w.cfg.weather = 'mist';
    advance(w, 59.875);
    assert.ok(w.env.wetness > 0);
    advance(w);
    assert.equal(w.env.wetness, 0);
});

test('Rest keeps flowers, pauses a wet forecast and prevents new rain', () => {
    const w = create({weather: 'rain'});
    const flowers = () => map.flowers.map((_, i) => blossom(w,i));
    const before = flowers();
    w.cfg.rest = true;
    advance(w, 7);
    assert.ok(!w.env.showers && w.env.weather === 'clear' && !w.env.current.rain);
    assert.deepEqual(flowers(), before);
    w.cfg.weather = 'auto';
    w.env.autoWeather = 'rain';
    const remaining = w.env.weatherLeft;
    advance(w, 7);
    assert.equal(w.env.weatherLeft, remaining);
    assert.ok(!w.env.current.rain && !w.env.showers);
    w.cfg.rest = false;
    advance(w, 24);
    assert.ok(w.env.showers && w.env.current.rain > .8);
});

test('Fireflies blink out individually and keep moving between glints', () => {
    const winter = Array(160).fill(0);
    for (let i = 0; i < 30; i++) {
        const points = new Set();
        let dark = 0, bright = 0, flashes = 0, lit = false;
        for (let frame = 0; frame < winter.length; frame++) {
            const p = firefly(frame / 8, i * .73, i);
            assert.ok(p.glow >= 0 && p.glow <= 1);
            if (!p.glow) dark++;
            bright = Math.max(bright, p.glow);
            if (p.glow >= .25) {
                if (!lit) flashes++;
                if (i < 9) winter[frame]++;
                points.add([Math.round(p.x), Math.round(p.y)].join(','));
            }
            lit = p.glow >= .25;
        }
        assert.ok(dark >= 24 && dark <= 58 && bright > .92);
        assert.ok(flashes >= 4 && flashes <= 10);
        assert.ok(points.size > 20);
    }
    assert.ok(winter.every(n => n > 0 && n < 9));
});

test('Snow multiplies the actual Ice share across rarity tiers by 1.5 and never starts a rain departure', () => {
    const w = create({season: 'winter', weather: 'clear'});
    const a = previewResident(w, 25, 140, 156, 'land');
    w.cfg.weather = 'rain';
    advance(w, 12);
    assert.equal(w.env.snow, 1);
    assert.ok(!w.env.showers && !a.rainExit && !w.env.wetness);
    for (const [lane, id, partner] of [['land',471,25],['water',131,129]]) {
        const ice = { ...species.find(s => s.id === id), period: 'any', rarity: 'rare' };
        const other = { ...species.find(s => s.id === partner), period: 'any', rarity: 'common' };
        const sp = new Spawner([ice, other]);
        let chance;
        sp.pick({ weighted(all, weight) {
            chance = weight(ice) / all.reduce((n, s) => n + weight(s), 0);
            return ice;
        } }, lane, 13, 'clear', 0, [], undefined, undefined, { snow: 1 });
        assert.ok(Math.abs(chance - 1.5 * 8 / (8 + 65)) < 1e-9);
    }
});

test('Remembered species, rain filters and clock preferences survive old and new Plash links', () => {
    const w = create(), sp = w.spawner;
    const sentret = species.find(s => s.id === 161);
    sp.record(sentret, -10000, 'land');
    const copy = restore(w);
    assert.equal(copy.spawner.previous.land, 161);
    const wet = new Set();
    for (let i = 0; i < 300; i++) {
        const s = copy.spawner.pick(w.rng, 'land', 13, 'rain', 0, [], 'shore', undefined, { showers: true });
        assert.ok(rainFriendly(s));
        wet.add(grassTypes.has(s.id) ? 'plant' : 'amphibian');
        assert.notEqual(copy.spawner.pick(w.rng, 'land', 13, 'clear', 0, []).id, 161);
    }
    assert.equal(wet.size, 2);
    assert.equal(settings({}).cycleMinutes, 28.8);
    const link = str => fromURL(new URLSearchParams(str), {}, 1).cycleMinutes;
    assert.equal(link('wallpaper=1&cycleMinutes=36'), 28.8);
    assert.equal(link('wallpaper=1&cycleMinutes=52'), 52);
    assert.equal(link(new URL(wallpaperLink(settings({cycleMinutes:36}), 'https://example.test/')).search), 36);
    let saved = '{"cycleMinutes":36}';
    const store = {getItem: () => saved, setItem: (_, value) => saved = value};
    assert.equal(readPrefs(store).cycleMinutes, 28.8);
    savePrefs(store, settings({cycleMinutes:36}));
    assert.equal(readPrefs(store).cycleMinutes, 36);
});
