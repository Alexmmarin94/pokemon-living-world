import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Navigation } from '../dist/modules/navigation.js';
import { makeResident } from '../dist/modules/behaviour.js';
import { openLine } from '../dist/modules/encounters.js';
import { advanceFlight, beginFlight, planFlight, planLegendaryFlight, skirtLamp } from '../dist/modules/flight.js';
import { openSpawn } from '../dist/modules/passing.js';
import { Random } from '../dist/modules/random.js';
import { clearWater } from '../dist/modules/swimming.js';

const read = file => JSON.parse(readFileSync(new URL('../public/art/' + file + '.json', import.meta.url)));
const map = read('map'), species = read('species'), nav = new Navigation(map);
const allowed = (point, mode) => nav.can(nav.index(point), mode);

test('Only the inner part of the lamplight is reserved, from the water and from the deck', () => {
    assert.deepEqual(nav.lamp, { x: 325, y: 129 });
    const deck = { x: 300, y: 140 }, water = { x: 300, y: 132 };
    for (const [mode, point] of [['land', deck], ['water', water]]) {
        assert.ok(Math.hypot(point.x - nav.lamp.x, point.y - nav.lamp.y) < 32);
        assert.ok(allowed(point, mode));
        assert.ok(allowed(point, 'amphibious'));
    }
    for (const [mode, point, id] of [['land', {x: 324, y: 148}, 25], ['water', {x: 332, y: 140}, 86]]) {
        assert.ok(!allowed(point, mode));
        assert.ok(!allowed(point, 'amphibious'));
        const safe = openSpawn({map, nav, residents: []}, species.find(s => s.id === id), point, mode);
        assert.ok(safe && allowed(safe, mode));
    }
    assert.ok(allowed({ x: 356, y: 132 }, 'water'));
    assert.ok(!nav.wideWater({ x: 356, y: 132 }));
    assert.ok(nav.wideWater({ x: 364, y: 132 }));
    const lapras = {x: 380, y: 157, species: species.find(s => s.id === 131)};
    assert.ok(!openLine(nav, lapras, {x: 356, y: 157}, true));
    assert.ok(openLine(nav, lapras, {x: 364, y: 157}, true));
    const rng = new Random(81);
    for (let i = 0; i < 32; i++) assert.ok(!nav.atLamp(nav.nearestPerch(nav.lamp, rng)));
    const dark = new Navigation({...map, props: map.props.filter(p => p.k !== 'lantern')});
    assert.equal(dark.lamp, undefined);
    assert.ok(dark.can(dark.index({x: 324, y: 148}), 'land'));
});

test('Water glides, social shortcuts and bank crossings all go around the lantern', () => {
    const start = {x: 300, y: 132}, end = {x: 364, y: 132};
    assert.equal(clearWater(nav, start, end), false);
    assert.equal(openLine(nav, start, end, true), false);
    for (const [from,mode] of [[start,'water'], [{x: 300, y: 148},'amphibious']]) {
        const path = nav.route(from, end, mode);
        assert.deepEqual(path.at(-1), end);
        let last = from;
        for (const p of path) {
            for (let n = 1; n <= 8; n++) assert.ok(!nav.atLamp({
                x: last.x + (p.x - last.x) * n / 8, y: last.y + (p.y - last.y) * n / 8
            }));
            last = p;
        }
    }
});

test('Flyers steer clear at their drawn altitude and still reach the planned exit', () => {
    const rng = new Random(123);
    let crossings = 0;
    for (const s of species.filter(s => s.abilities.includes('fly'))) {
        const a = makeResident(1, s, 'air', {x: 0, y: 0}, rng, true, false);
        for (let i = 0; i < 100; i++) {
            const p = [144,145,146].includes(s.id) ? planLegendaryFlight(s, rng, i % 2 === 0) : planFlight(a, map, rng, 1);
            beginFlight(a, p);
            let last;
            for (a.age = 0; a.age < a.total; a.age += .125) {
                advanceFlight(a);
                const x = a.x, y = a.y;
                skirtLamp(a, nav.lamp);
                if (x !== a.x || y !== a.y) crossings++;
                const now = {x:a.x - nav.lamp.x, y:a.y - a.altitude - nav.lamp.y};
                last ??= now;
                for (let u = .25; u <= 1; u += .25) {
                    const dx = last.x + (now.x - last.x) * u;
                    const feet = last.y + (now.y - last.y) * u;
                    assert.ok(Math.abs(dx) > (s.flightMargin ?? 16) || feet < -3 || feet > s.size + 3, s.name);
                }
                last = now;
            }
            assert.ok(advanceFlight(a));
            assert.deepEqual({x:a.x, y:a.y}, p.to);
        }
    }
    assert.ok(crossings > 100);
});
