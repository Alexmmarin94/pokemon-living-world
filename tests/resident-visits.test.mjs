import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { depart, makeResident } from '../dist/modules/behaviour.js';
import { edgeOpacity } from '../dist/modules/frame-edges.js';
import { landEntrance, trailLeg } from '../dist/modules/resident-visits.js';
import { Random } from '../dist/modules/random.js';
import { settings } from '../dist/modules/settings.js';
import { STEP, World } from '../dist/modules/world.js';

const read = name => JSON.parse(readFileSync(new URL('../dist/art/' + name + '.json', import.meta.url)));
const map = read('map'), species = read('species');
const pack = JSON.parse(readFileSync(new URL('../dist/local-assets/residents/pack.json', import.meta.url)));
const clock = Date.UTC(2026, 11, 6, 12);
const shiny = new Set(species.map(s => s.id));
function create(opts = {}, saved) {
    return new World(map, species, settings({ seed: 4205, time: 'fixed', hour: 13, weather: 'clear', density: 0, events: 0, ...opts }),
        clock, shiny, saved);
}
const advance = w => w.step(STEP, clock + w.time * 1000);
function until(w, done, seconds = 60) {
    for (let i = 0; i < seconds / STEP && !done(); i++) advance(w);
    assert.ok(done(), 'The transition failed to finish within ' + seconds + ' seconds');
}

test('Invited walkers enter through both paved openings and walk all the way out', () => {
    const w = create();
    assert.equal(w.invite(25, 'land'), 'arriving');
    assert.equal(w.invite(133, 'land'), 'arriving');
    const guests = w.residents.slice();
    assert.deepEqual(guests.map(a => a.y).sort((a, b) => a - b), [0, 299]);
    const openings = guests.map(a => trailLeg(w.nav, a));
    assert.ok(openings.every(Boolean));
    until(w, () => {
        for (const a of guests) if (a.state === 'arrive') assert.equal(a.visitLeft, 95);
        return guests.every(a => a.state !== 'arrive');
    }, 12);
    for (const [i, a] of guests.entries()) {
        assert.deepEqual({ x: a.x, y: a.y }, openings[i].landing);
        a.visitLeft = 0;
    }
    const wentOutside = new Set();
    until(w, () => {
        for (const a of w.residents) if (a.y < 0 || a.y >= map.height) wentOutside.add(a.uid);
        return !w.residents.length;
    }, 13);
    for (const [i, a] of guests.entries()) {
        assert.equal(a.state, 'depart');
        assert.equal(a.x, openings[i].outside.x);
        assert.equal(a.y, openings[i].outside.y);
    }
    assert.equal(wentOutside.size, 2);
});

test('Ordinary dry navigation and the largest poses stay clear of both fade bands', () => {
    const { nav } = create();
    const [north, south] = nav.trailEnds;
    const frame = { top: true, bottom: true, left: false, right: false };
    for (const end of [north, south]) {
        assert.ok(nav.inTrailMargin(end.edge));
        assert.ok(!nav.inTrailMargin(end.landing));
        for (const mode of ['land', 'amphibious']) {
            assert.equal(nav.can(nav.index(end.edge), mode), false);
            assert.deepEqual(nav.route(end.landing, end.edge, mode), []);
            assert.ok(!nav.inTrailMargin(nav.nearest(end.edge, mode)));
        }
    }
    const alongNorth = (_, row) => nav.can(nav.index({ x: north.edge.x, y: row * map.cell }), 'land');
    const alongSouth = (_, row) => nav.can(nav.index({ x: south.edge.x, y: row * map.cell }), 'land');
    const top = map.grid.findIndex(alongNorth) * map.cell;
    const bottom = (map.grid.findLastIndex(alongSouth) + 1) * map.cell - 1;
    for (const s of species.filter(s => s.appearance !== 'extraordinary' && s.abilities.includes('walk'))) {
        for (const key of ['walk', 'shiny', 'idle', 'shinyIdle', 'sleep', 'shinySleep', 'dance', 'shinyDance']) {
            const sheet = pack[s.art][key];
            if (!sheet) continue;
            const feet = sheet.feet ?? [sheet.anchorY];
            assert.equal(edgeOpacity(frame, north.edge.x, top - Math.max(...feet), sheet.w, sheet.h), 1, s.name + ' ' + key);
            assert.equal(edgeOpacity(frame, south.edge.x, bottom - Math.min(...feet), sheet.w, sheet.h), 1, s.name + ' ' + key);
        }
    }
});

test('An invited walker keeps moving through the fade band during legendary flyovers and runs', () => {
    for (const [id, lane] of [[144, 'air'], [245, 'land']]) {
        const w = create({ density: .65, events: 1 });
        w.residents.length = 0;
        w.rng.next = () => .01;
        assert.equal(w.invite(161, 'land'), 'arriving');
        const guest = w.residents[0];
        until(w, () => guest.y >= 29.5, 6);
        assert.equal(w.invite(id, lane), 'preparing');
        let flyover = false;
        for (let i = 0; i < 7 / STEP && w.nav.inTrailMargin(guest); i++) {
            const before = guest.y;
            advance(w);
            assert.ok(guest.y > before);
            assert.ok(!w.specials.watching(guest));
            flyover ||= !!w.specials.active?.roared;
        }
        assert.ok(!w.nav.inTrailMargin(guest));
        if (lane === 'air') assert.ok(flyover);
        else until(w, () => w.specials.active?.actor.species.id === id, 12);
    }
});

test('A replacement visit lets the incoming walker reach the interior before sending it away', () => {
    const w = create();
    assert.equal(w.invite(25, 'land'), 'arriving');
    const guest = w.residents[0];
    const end = trailLeg(w.nav, guest);
    advance(w);
    depart(guest, w.nav, w.rng);
    assert.equal(guest.state, 'arrive');
    assert.deepEqual(guest.path, [end.landing]);
    until(w, () => guest.state !== 'arrive', 12);
    assert.equal(guest.y, end.landing.y);
    until(w, () => guest.state === 'depart', 4);
});

test('Only reviewed small visitors can fade at an actual grass tuft', () => {
    const w = create({ density: .65 });
    w.residents.length = 0;
    const r = new Random(1);
    r.next = () => .01;
    for (const id of [25, 143, 18]) assert.equal(landEntrance(w.nav, id, [], r, false).passage, 'trail');
    assert.equal(landEntrance(w.nav, 595, [], r, true).passage, 'trail');
    w.rng.next = () => .01;
    const a = w.spawn('land', false, species.find(s => s.id === 595));
    assert.equal(a.passage, 'grass');
    assert.equal(a.path.length, 0);
    assert.ok(map.props.some(p => p.k === 'grass' && p.x === a.x && p.y === a.y + 1));
    assert.ok(w.fx.items.some(f => f.kind === 'rustle'));
    until(w, () => a.state !== 'arrive', 3);
    const spot = { x: a.x, y: a.y };
    const start = [{ x: spot.x + 7, y: spot.y }, { x: spot.x - 7, y: spot.y }, { x: spot.x, y: spot.y + 6 }]
        .find(p => w.nav.can(w.nav.index(p), 'land'));
    assert.ok(start);
    Object.assign(a, start);
    a.visitLeft = 0;
    advance(w);
    assert.equal(a.passage, 'grass');
    assert.equal(a.state, 'depart');
    until(w, () => a.state === 'hide', 3);
    advance(w);
    assert.ok(w.fx.items.some(f => f.kind === 'rustle'));
    until(w, () => !w.residents.includes(a), 3);
    assert.deepEqual({ x: a.x, y: a.y }, spot);
});

test('Lake arrivals and farewells cross the waterline in opposite directions', () => {
    const w = create();
    assert.equal(w.invite(129, 'water'), 'arriving');
    const a = w.residents[0];
    assert.equal(a.depth, 1);
    const rise = [], sink = [];
    until(w, () => {
        rise.push(a.depth);
        assert.ok(w.nav.isWater(a));
        return a.state !== 'arrive';
    }, 4);
    assert.ok(rise.every((d, i) => !i || d <= rise[i - 1]));
    assert.equal(a.depth, .21);
    assert.ok(w.fx.items.some(f => f.kind === 'ripple'));
    w.fx.items.length = 0;
    a.visitLeft = 0;
    let ripple = false;
    until(w, () => {
        sink.push(a.depth);
        assert.ok(w.nav.isWater(a));
        ripple ||= w.fx.items.some(f => f.kind === 'ripple');
        return !w.residents.includes(a);
    }, 4);
    assert.ok(sink.every((d, i) => !i || d >= sink[i - 1]));
    assert.equal(a.passage, 'lake');
    assert.equal(sink.at(-1), 1);
    assert.ok(ripple);
});

test('An amphibious lake visitor heads into the water from the bank before diving', () => {
    const w = create(), s = species.find(s => s.id === 258);
    const bank = w.nav.nearest({ x: 345, y: 207 }, 'land');
    const a = makeResident(42, s, 'water', bank, w.rng, true, true);
    w.residents.push(a);
    a.visitLeft = a.depth = 0;
    advance(w);
    assert.equal(a.state, 'depart');
    assert.equal(a.passage, 'lake');
    until(w, () => a.state === 'hide', 24);
    assert.ok(w.nav.isWater(a));
    until(w, () => !w.residents.includes(a), 4);
    assert.equal(a.depth, 1);
});

test('Reopening the world continues an arrival at its current position and depth', () => {
    const opts = { density: .65 };
    const w = create(opts);
    w.residents.length = 0;
    w.invite(25, 'land');
    w.invite(129, 'water');
    for (let i = 0; i < 10; i++) advance(w);
    const snapshot = w.snapshot();
    const copy = create(opts, { habitat: snapshot, offline: 3 });
    assert.equal(copy.residents.length, 2);
    for (const [i, a] of copy.residents.entries()) {
        const prior = w.residents[i];
        assert.equal(a.x, prior.x);
        assert.equal(a.y, prior.y);
        assert.equal(a.depth, prior.depth);
        assert.equal(a.state, 'arrive');
        assert.equal(a.passage, prior.passage);
    }
    until(copy, () => copy.residents.every(a => a.state !== 'arrive'), 12);
});

test('An older save with a walker resting at the faded border reopens in the interior', () => {
    const opts = { density: .65 }, w = create(opts);
    w.residents.length = 0;
    assert.equal(w.invite(161, 'land'), 'arriving');
    const guest = w.residents[0];
    Object.assign(guest, { state: 'idle', passage: undefined, path: [] });
    assert.ok(w.nav.inTrailMargin(guest));
    const copy = create(opts, { habitat: w.snapshot(), offline: 3 });
    const restored = copy.residents[0];
    assert.equal(restored.identity, guest.identity);
    assert.equal(restored.lane, 'land');
    assert.ok(!copy.nav.inTrailMargin(restored));
    assert.ok(copy.nav.can(copy.nav.index(restored), 'land'));
});
