import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { previewResident } from '../dist/modules/cozy-preview.js';
import { exchange } from '../dist/modules/dialogue.js';
import { quietFrame, restPoses } from '../dist/modules/quiet-poses.js';
import { cleanHabitat, solarHour } from '../dist/modules/environment.js';
import { SEASONS } from '../dist/modules/seasons.js';
import { fromURL, settings, wallpaperLink } from '../dist/modules/settings.js';
import { STEP, World } from '../dist/modules/world.js';

const read = name => JSON.parse(readFileSync(new URL('../dist/art/' + name + '.json', import.meta.url)));
const map = read('map'), species = read('species'), shiny = new Set(species.map(s => s.id));
const clock = Date.UTC(2026, 11, 6, 12);
function create(options = {}, saved) {
    const cfg = settings({ seed: 5255, time: 'fixed', hour: 13, weather: 'clear', ...options });
    return new World(map, species, cfg, clock, shiny, saved);
}
const change = (w, v) => { w.cfg = settings(v, w.cfg); };
function advance(w, seconds = STEP) {
    for (let i = 0; i < seconds / STEP; i++) w.step(STEP, clock + (w.time + STEP) * 1000);
}

test('Old links stay awake by default. A Plash link overrides both saved choices in either direction', () => {
    const legacy = settings({ rest: 'true', season: 'rain' });
    assert.equal(legacy.rest, false);
    assert.equal(legacy.season, 'auto');
    for (const season of ['auto', ...SEASONS]) for (const rest of [true, false]) {
        const url = new URL(wallpaperLink(settings({ season, rest }), 'https://example.test/?preview=rest'));
        const cfg = fromURL(url.searchParams, { season: 'spring', rest: !rest }, 1);
        assert.ok(!url.searchParams.has('preview'));
        assert.equal(cfg.season, season);
        assert.equal(cfg.rest, rest);
    }
});

test('Pinning the season does not rewind the underlying cycle or change the ground map', () => {
    const w = create({ season: 'autumn' });
    const terrain = [...map.grid];
    for (const season of SEASONS) {
        change(w, { season });
        advance(w);
        assert.equal(w.env.season.blend.from, season);
        assert.equal(w.env.season.blend.mix, 0);
    }
    const s = w.env.season;
    s.step(30, clock + 5 * 86400000, 5);
    assert.equal(s.blend.from, 'winter');
    change(w, { season: 'auto' });
    advance(w);
    assert.equal(s.blend.from, 'autumn');
    assert.deepEqual(map.grid, terrain);
});

test('A group says goodnight, one host kindles a dry hearth, and the same residents wake in place', () => {
    const w = create();
    w.residents.length = 0;
    previewResident(w, 4, 213, 168, 'land');
    previewResident(w, 133, 248, 177, 'land');
    previewResident(w, 155, 124, 252, 'land');
    previewResident(w, 129, 384, 185, 'water').depth = .9;
    const positions = () => w.residents.map(a => [a.uid, a.x, a.y, a.visitLeft, a.age]);
    const start = positions();
    change(w, { rest: true });
    advance(w, 1);
    assert.ok(w.residents.every(a => w.rest.cue(a, w.time)?.kind === 'goodnight'));
    for (const a of w.residents) {
        if (w.nav.isWater(a)) {
            assert.equal(a.quietPose, undefined);
            continue;
        }
        const { start, duration } = a.quietPose;
        assert.equal(quietFrame(a, start + duration / 2).kind, 'yawn');
        assert.equal(quietFrame(a, start - .01), undefined);
        assert.equal(quietFrame(a, start + duration + .01), undefined);
    }
    assert.ok(w.env.hour > 13 && w.env.hour < 22.5);
    const hearth = w.rest.hearth;
    assert.equal(hearth.host.species.id, 155);
    assert.ok(hearth.host.quietPose.start > hearth.lit);
    assert.ok(!w.nav.isWater(hearth.origin) && !w.nav.inTrailMargin(hearth.origin));
    assert.equal(hearth.warmth, 0);
    advance(w, 6);
    assert.equal(hearth.warmth, 1);
    assert.ok(w.residents.every(a => a.state === 'sleep' && !a.quietPose && !w.rest.cue(a, w.time)));
    assert.equal(w.residents.at(-1).depth, .21);
    assert.equal(w.env.hour, 22.5);
    assert.deepEqual(positions(), start);
    advance(w, 50);
    assert.equal(hearth.warmth, .56);
    change(w, { weather: 'rain' });
    advance(w, 90);
    assert.equal(hearth.warmth, 0);
    change(w, { rest: false });
    advance(w, 4);
    assert.equal(w.env.hour, 13);
    assert.equal(w.rest.hearth, undefined);
    assert.ok(w.residents.every(a => a.state !== 'sleep' && a.visitLeft < 120));
    assert.equal(w.invite(25, 'land'), 'arriving');
});

test('A downpour prevents ignition. A held visit waits through a full sleep cycle', () => {
    const w = create({ weather: 'rain' });
    w.residents.length = 0;
    previewResident(w, 4, 213, 168, 'land');
    assert.equal(w.invite(130, 'water'), 'preparing');
    change(w, { rest: true });
    advance(w, 45);
    assert.equal(w.rest.hearth, undefined);
    assert.equal(w.specials.active, undefined);
    assert.equal(w.specials.snapshot().request.id, 130);
    assert.equal(w.invite(243, 'land'), 'occupied');
    change(w, { rest: false });
    for (let i = 0; i < 160 && !w.specials.active; i++) advance(w);
    assert.equal(w.specials.active?.actor.species.id, 130);
});

test('A trail arrival crosses the whole margin before stopping for the night', () => {
    const w = create({ speed: .3 });
    w.residents.length = 0;
    assert.equal(w.invite(4, 'land'), 'arriving');
    const guest = w.residents[0];
    assert.equal(guest.passage, 'trail');
    change(w, { rest: true });
    for (let i = 0; i < 45 / STEP; i++) {
        advance(w);
        if (w.nav.inTrailMargin(guest)) assert.equal(guest.state, 'arrive');
    }
    assert.equal(guest.state, 'sleep');
    assert.ok(!w.nav.inTrailMargin(guest));
    assert.ok(w.rest.hearth);
});

test('Bedtime releases an interrupted shared berry and leaves no reservation or witness behind', () => {
    const w = create();
    w.residents.length = 0;
    const a = previewResident(w, 25, 63, 208, 'land'), b = previewResident(w, 417, 91, 213, 'land');
    w.env.orchard.growth.fill(.1);
    w.env.orchard.growth[0] = 1;
    assert.ok(w.cozy.startPair(w, [a,b], 'gift', 'G-24', { x: 64, y: 208 }));
    change(w, { rest: true });
    advance(w, 10);
    assert.ok(!w.cozy.busy && !w.cozy.event);
    assert.ok([a,b].every(p => p.state === 'sleep' && !w.cozy.owns(p) && p.berry === undefined && !p.partner));
});

test('Eight hours of rest keep residents and the solar clock, with only brief solo stirs and passing flights', t => {
    const w = create({ time: 'cycle', hour: 10.49, rest: true, weather: 'auto' });
    const start = w.residents.slice(), guests = new Set();
    const cycle = w.env.cycleHour, schedule = w.specials.snapshot(), mew = w.mewIn;
    const residentTime = () => start.map(a => [a.uid, a.x, a.y, a.visitLeft, a.age]);
    const before = residentTime();
    assert.equal(w.invite(25, 'land'), 'occupied');
    assert.equal(w.spawn('water'), undefined);
    assert.equal(w.spawn('air'), undefined);
    advance(w, 8);
    let active = 0, longest = 0, waking = 0, stirs = 0, lastActor, lastTime, moved = 0;
    const poses = new Set();
    for (let i = 0; i < (8 * 3600 - 8) / STEP; i++) {
        advance(w);
        let awake = 0;
        for (const a of w.residents) {
            if (a.flight) {
                guests.add(a.uid);
                assert.ok(!a.flight.stop && !a.flight.mythical && !a.invited);
            } else {
                assert.ok(start.includes(a));
                const [, x, y] = before[start.indexOf(a)];
                assert.equal(a.y, y);
                assert.ok(Math.abs(a.x - x) <= 7.001);
                assert.equal(w.nav.isWater(a), w.nav.isWater({x, y}));
                if (a.state !== 'sleep') {
                    if (!waking) {
                        assert.notEqual(a.uid, lastActor);
                        if (lastTime) assert.ok(w.time - lastTime >= 32 && w.time - lastTime <= 64.125);
                        lastTime = w.time;
                        lastActor = a.uid;
                    }
                    if (Math.abs(a.x - x) >= 3.99) moved++;
                    if (quietFrame(a, w.time)) poses.add(a.quietPose);
                    awake++;
                } else {
                    assert.equal(a.x, x);
                    assert.ok(!a.quietPose);
                }
            }
        }
        assert.ok(awake <= 1 && !w.specials.active && !w.cozy.busy);
        if (awake && !waking) stirs++;
        waking = awake ? waking + STEP : 0;
        longest = Math.max(longest, waking);
        active += awake * STEP;
    }
    t.diagnostic(JSON.stringify({ stirs, longest, active, poses: poses.size, flights: guests.size, sleepers: start.length }));
    assert.ok(longest <= 6 && stirs > 510 && stirs < 700 && moved > 0);
    assert.ok(active > 8 * 3600 * .07 && active < 8 * 3600 * .14);
    if (waking) advance(w, 6);
    assert.ok(guests.size > 0 && guests.size <= 96);
    assert.deepEqual(residentTime(), before);
    assert.deepEqual(w.specials.snapshot(), schedule);
    assert.equal(w.mewIn, mew);
    assert.equal(w.env.cycleHour, cycle);
    const habitat = cleanHabitat(w.snapshot());
    const reloaded = create(w.cfg, { habitat, offline: 600 });
    assert.equal(reloaded.env.hour, 22.5);
    assert.deepEqual(reloaded.residents.filter(a => !a.flight).map(a => a.uid), start.map(a => a.uid));
    advance(reloaded, 8);
    assert.ok(reloaded.residents.every(a => a.flight || a.state === 'sleep'));
    change(w, { rest: false });
    for (let i = 0; i < 4 / STEP; i++) {
        const before = w.env.hour;
        advance(w);
        assert.ok(Math.abs((w.env.hour - before + 36) % 24 - 12) < 1);
    }
    assert.equal(w.env.hour, solarHour(w.env.cycleHour));
    assert.notEqual(w.env.cycleHour, cycle);
});

test('A mixed group stretches and yawns before sleep and during stirs. Turning Rest off cancels the gesture', () => {
    const w = create({ rest: true });
    w.residents.length = 0;
    const cast = [previewResident(w, 133, 248, 177, 'land'), previewResident(w, 403, 190, 188, 'land')];
    advance(w);
    assert.deepEqual(cast.map(a => restPoses[a.species.id].kind), ['yawn', 'stretch']);
    assert.ok(cast.every(a => a.quietPose));
    const seen = new Set();
    for (let i = 0; i < 900 / STEP && seen.size < 2; i++) {
        advance(w);
        for (const a of cast) {
            const pose = quietFrame(a, w.time);
            if (w.time > 8 && pose) seen.add(pose.kind);
        }
    }
    assert.equal(seen.size, 2);
    change(w, { rest: false });
    advance(w);
    assert.ok(cast.every(a => !a.quietPose && a.state !== 'sleep'));
});

test('Normal activity allows occasional solo poses in dry pauses and honors the event switch', () => {
    const w = create(), poses = new Set(), kinds = new Set();
    for (let i = 0; i < 3600 / STEP; i++) {
        advance(w);
        const active = w.residents.filter(a => quietFrame(a, w.time));
        assert.ok(active.length <= 1);
        for (const a of active) {
            assert.ok(!w.nav.isWater(a) && !a.flight && !a.path.length && !a.gesture);
            kinds.add(quietFrame(a, w.time).kind);
            poses.add(a.quietPose);
        }
    }
    assert.ok(poses.size > 20 && poses.size < 100);
    assert.equal(kinds.size, 2);
    change(w, { events: 0 });
    advance(w, 4);
    for (let i = 0; i < 120 / STEP; i++) {
        advance(w);
        assert.ok(w.residents.every(a => !quietFrame(a, w.time)));
    }
});

test('A playmate answers the first hop later, with feet returning to the same spot', () => {
    const a = { uid: 1, partner: 2, total: 10, interaction: 'play', dir: 2 };
    const b = { ...a, uid: 2, partner: 1, dir: 6 };
    const t = 5.65 + .42;
    assert.ok(exchange(a, t).lift > 3 && exchange(b, t).lift < .1);
    assert.ok(exchange(a, t + 1.25).lift < .1 && exchange(b, t + 1.25).lift > 3);
    for (const p of [a,b]) assert.ok(Math.abs(exchange(p, 10).x) + Math.abs(exchange(p, 10).lift) < .001);
});
