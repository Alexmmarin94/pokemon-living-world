import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { makeResident, setState } from '../dist/modules/behaviour.js';
import { advanceRoute, openSpawn } from '../dist/modules/passing.js';
import { passingPreview } from '../dist/modules/preview.js';
import { landEntrance } from '../dist/modules/resident-visits.js';
import { settings } from '../dist/modules/settings.js';
import { distance } from '../dist/modules/types.js';
import { STEP, World } from '../dist/modules/world.js';

const read = name => JSON.parse(readFileSync(new URL('../dist/art/' + name + '.json', import.meta.url)));
const map = read('map'), species = read('species');
function clearing() {
    const w = new World(map, species, settings({ seed: 4101, time: 'fixed', hour: 12, density: 0, events: 0 }), 0, new Set());
    w.residents.length = 0;
    return w;
}
function place(w, id, point, goal, water = false) {
    const a = makeResident(w.nextUid++, species.find(s => s.id === id), water ? 'water' : 'land', point, w.rng, true, false);
    setState(a, !goal ? 'sleep' : water ? 'swim' : 'walk', 100);
    a.path = goal ? [goal] : [];
    a.visitLeft = a.socialLeft = 100;
    a.speedFactor = 1;
    w.residents.push(a);
    return a;
}
const step = w => w.step(STEP, (w.time + STEP) * 1000);
const point = a => ({ x: a.x, y: a.y });

test('Pikachu goes around a sleeping Eevee without shifting it or losing the original destination', () => {
    const w = clearing();
    passingPreview(w);
    const [walker, sleeper] = w.residents, nap = point(sleeper), goal = walker.path.at(-1);
    for (let i = 0; walker.path.length && i < 200; i++) {
        step(w);
        assert.deepEqual(point(sleeper), nap);
        assert.equal(sleeper.state, 'sleep');
        assert.ok(distance(walker, sleeper) >= 18);
        assert.ok(distance(walker, walker.prev) <= STEP * walker.species.speed * w.cfg.speed + .001);
        assert.ok(w.nav.can(w.nav.index(walker), 'land'));
    }
    assert.deepEqual(point(walker), goal);
});

for (const [kind, start, goal, other, end] of [
    ['horizontal', { x: 121, y: 165 }, { x: 229, y: 165 }],
    ['vertical', { x: 230, y: 130 }, { x: 230, y: 215 }],
    ['perpendicular', { x: 120, y: 160 }, { x: 228, y: 160 }, { x: 174, y: 114 }, { x: 174, y: 206 }],
    ['lake', { x: 335, y: 172 }, { x: 422, y: 172 }]
]) test('Both residents complete a ' + kind + ' crossing without swapping places through each other', () => {
    const w = clearing(), water = kind === 'lake';
    const a = place(w, water ? 129 : 25, start, goal, water);
    const b = place(w, water ? 370 : 133, other ?? goal, end ?? start, water);
    let turns = 0, closest = Infinity, still = 0;
    for (let i = 0; (a.path.length || b.path.length) && i < 300; i++) {
        const da = a.dir, db = b.dir;
        step(w);
        turns += Number(a.dir !== da) + Number(b.dir !== db);
        closest = Math.min(closest, distance(a, b));
        still = [a,b].some(r => r.path.length && r.gait === r.prevGait) ? still + STEP : 0;
        if (!water) assert.ok(still <= 1, 'A head-on walker steps aside promptly');
        assert.ok(distance(a, b) >= 12);
        for (const actor of [a, b]) {
            assert.ok(w.nav.can(w.nav.index(actor), actor.mode));
            if (!actor.path.length) setState(actor, 'sleep', 100);
        }
    }
    assert.ok(turns < 12, 'The pair should not repeatedly mirror a detour');
    if (kind === 'horizontal') assert.ok(closest < 14, 'Two awake walkers can pass at close range');
    assert.deepEqual(point(a), goal);
    assert.deepEqual(point(b), end ?? start);
});

test('Fast movement cannot skip through an occupied point, even when the goal itself is blocked', () => {
    const w = clearing(), goal = { x: 180, y: 164 };
    const a = place(w, 25, { x: 140, y: 164 }, goal);
    const sleeper = place(w, 133, goal);
    a.path.unshift({ x: 156, y: 164 });
    advanceRoute(w, a, 1, 60);
    assert.ok(distance(a, sleeper) >= 21 && a.x > 156 && a.x < goal.x);
    assert.equal(a.path.length, 0);
    assert.deepEqual(point(sleeper), goal);
});

test('An arriving swimmer reserves its spot, and occupied trail entrances wait until clear', () => {
    const w = clearing(), spot = { x: 388, y: 148 };
    const fish = place(w, 129, spot, undefined, true);
    setState(fish, 'arrive', 3);
    fish.depth = 1;
    const free = openSpawn(w, fish.species, spot, 'water');
    assert.ok(free && w.nav.isWater(free) && distance(free, spot) >= 14);
    for (const end of w.nav.trailEnds) place(w, 133, end.landing);
    assert.equal(landEntrance(w.nav, 25, w.residents, w.rng, true), undefined);
    w.residents.pop();
    assert.deepEqual(landEntrance(w.nav, 25, w.residents, w.rng, true).point, w.nav.trailEnds[1].edge);
});

test('A faster follower stays in motion behind a slower departure through either fade strip', () => {
    const w = clearing();
    for (const { outside, landing } of w.nav.trailEnds) {
        const ahead = { x: landing.x, y: landing.y + Math.sign(outside.y - landing.y) * 18 };
        const leader = place(w, 133, ahead, outside), follower = place(w, 25, landing, outside);
        leader.speedFactor = .6;
        follower.speedFactor = 2;
        for (const a of [leader, follower]) {
            setState(a, 'depart', 100);
            a.passage = 'trail';
            assert.equal(w.react(a, a), undefined);
        }
        for (let i = 0; w.residents.includes(follower) && i < 100; i++) {
            const before = point(follower);
            step(w);
            assert.ok(distance(before, follower) > 0);
            if (w.residents.includes(leader)) assert.ok(distance(leader, follower) >= 16);
        }
        assert.ok(!w.residents.includes(leader) && !w.residents.includes(follower));
    }
});

test('Both trail landings can empty even when seven walkers try to leave at once', () => {
    const w = clearing();
    w.cfg.speed = 1.17;
    // Positions from a crowded Lively run. Each landing starts within the
    // footprints of several walkers, so someone must step away first.
    for (const [id, x, y] of [[470, 208.14, 79.86], [506, 129.71, 245.09], [341, 113.95, 241.95],
        [300, 231.85, 79.85], [43, 219.46, 68.54], [179, 144.29, 252], [590, 233.97, 66.01]]) {
        const a = place(w, id, { x, y });
        setState(a, 'idle', 2);
        a.visitLeft = 0;
    }
    const walkers = [...w.residents];
    for (let tick = 0; tick < 60 / STEP && w.residents.length; tick++) {
        step(w);
        for (const a of w.residents) for (const b of w.residents)
            if (a !== b) assert.ok(distance(a, b) >= 12);
    }
    assert.equal(w.residents.length, 0);
    for (const a of walkers) assert.ok(w.nav.trailEnds.some(end => distance(a, end.outside) === 0));
});

test('Ordinary populations keep distinct positions on land and in the lake', t => {
    const seconds = Number(process.env.PASSING_SECONDS ?? 300);
    assert.ok(Number.isFinite(seconds) && seconds > 0);
    for (const [seed, preset] of [[4100, 'ultra-chill'], [4101, 'natural'], [4102, 'lively']]) {
        const cfg = settings({ seed, preset, time: 'cycle', cycleMinutes: 36 });
        const w = new World(map, species, cfg, 0, new Set(species.map(s => s.id)));
        let close = 0, sleeping = 0, stalled = 0;
        const waits = new WeakMap();
        let longestWait = 0, longWaits = 0;
        for (let tick = 0; tick < seconds / STEP; tick++) {
            step(w);
            const group = w.residents.filter(a => !a.flight && a.depth <= .75);
            for (const [i, a] of group.entries()) {
                // A spectator deliberately stands still during a legendary flyover.
                const waiting = a.path.length && a.gait === a.prevGait && !w.nav.isWater(a) && !w.specials.watching(a);
                const duration = waiting ? (waits.get(a) ?? 0) + STEP : 0;
                waits.set(a, duration);
                longestWait = Math.max(longestWait, duration);
                if (duration === 2) longWaits++;
                if (a.path.length && a.passage === 'trail' && w.nav.inTrailMargin(a) && distance(a, a.prev) < .0001)
                    stalled++;
                for (let j = i + 1; j < group.length; j++) {
                    const b = group[j];
                    if (distance(a, b) >= 8) continue;
                    close++;
                    if (a.state === 'sleep' || b.state === 'sleep') sleeping++;
                }
            }
        }
        t.diagnostic(JSON.stringify({ preset, seed, seconds, visits: w.spawnCount, close, sleeping, stalled, longestWait, longWaits }));
        assert.equal(close, 0);
        assert.equal(stalled, 0);
    }
});
