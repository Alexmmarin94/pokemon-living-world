import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bites, drawBites, feedingPose } from '../dist/modules/feeding.js';
import { restPoses } from '../dist/modules/quiet-poses.js';
import { orchardPreview } from '../dist/modules/preview.js';
import { settings } from '../dist/modules/settings.js';
import { World, STEP } from '../dist/modules/world.js';

const read = p => JSON.parse(readFileSync(new URL('../dist/' + p + '.json', import.meta.url)));
const species = read('art/species'), map = read('art/map');
const pack = read('local-assets/residents/pack'), gestures = read('local-assets/residents/gestures');
const walkers = species.filter(s => s.abilities.includes('walk') && s.appearance !== 'extraordinary');
const stamp = Date.UTC(2026, 11, 12, 12), shiny = new Set(species.map(s => s.id));

test('Every eligible species has a meal and can reach the ripe tree in the isolated viewer', () => {
    assert.deepEqual(Object.keys(bites).map(Number), walkers.map(s => s.id).sort((a,b) => a-b));
    const cfg = settings({ seed: 5201, time: 'fixed', hour: 13, weather: 'clear', season: 'autumn' });
    for (const s of walkers) for (const shinyChance of [0, 1]) {
        const w = new World(map, species, { ...cfg, shinyChance }, stamp, shiny);
        orchardPreview(w, s.id);
        const a = w.residents.find(p => p.species.id === s.id);
        assert.ok(a && a.berry === 1, s.name);
        assert.equal(a.shiny, Boolean(shinyChance));
        while (a.state !== 'eat' && w.time < 10) w.step(STEP, stamp + w.time * 1000);
        assert.equal(a.state, 'eat', s.name);
        assert.equal(a.snack.tree, 1);
        assert.equal(a.total, 2.4);
        assert.ok(!w.nav.isWater(a) && !a.path.length);
    }
});

test('Meal and bedtime frames fit the original sheets in both palettes', () => {
    for (const s of walkers) for (const shiny of [false, true]) {
        const idle = pack[s.art][shiny ? 'shinyIdle' : 'idle'];
        const clip = key => gestures[s.id][key][shiny ? 'shiny' : 'normal'];
        const [style, beats, reach, height, frame = 0] = bites[s.id];
        assert.ok(beats.length >= 1 && beats.length <= 3 && beats[0] > .6 && beats.at(-1) < 1.8);
        assert.ok(beats.every((b, i) => !i || b > beats[i - 1] + .25));
        if (style === 'native') assert.ok(clip('Eat').frames >= 4);
        if (idle) assert.ok(frame < idle.frames && height < idle.h && reach < idle.w, s.name);
        const pose = restPoses[s.id];
        if (!pose) continue;
        const drawing = pose.clip ? clip(pose.clip) : idle;
        if (drawing) assert.ok(pose.frames.every(n => n >= 0 && n < drawing.frames), s.name);
        else assert.ok(shiny && pack[s.art].shiny);
    }
});

test('Food starts at the real gift or branch, touches the mouth on both sides, and shrinks without resampling', () => {
    for (const s of walkers) for (const side of [-1, 1]) {
        const origin = { x: 100 + 16 * side, y: 112 };
        const a = { x: 100, y: 109, species: s, snack: { origin, tree: 1, slot: 1, kind: s.id % 4 } };
        const [, beats, reach, height, frame, rise = 0, extend = 0] = bites[s.id];
        const art = {}, [sx,sy,sw,sh] = map.atlas['ripe' + a.snack.kind].base;
        let area = 0, first;
        const ctx = {
            globalAlpha: .65, fillRect() {},
            drawImage(image, x, y, width, h, dx, dy, dw, dh) {
                assert.equal(image, art);
                assert.ok(x >= sx && y >= sy && x + width <= sx + sw && y + h <= sy + sh);
                assert.ok(dw === width && dh === h && Number.isInteger(dx) && Number.isInteger(dy));
                first ??= { x: dx + sw/2, y: dy + sh - 1 };
                area += dw * dh;
            }
        };
        drawBites(ctx, art, map, feedingPose(a, map, 0), a);
        assert.deepEqual(first, origin);
        assert.equal(area, sw * sh);
        for (const t of beats) {
            const pose = feedingPose(a, map, t);
            assert.equal(pose.dir, reach ? side > 0 ? 2 : 6 : 0);
            assert.ok(Math.abs(pose.dx - side * (reach + (frame ? extend : 0))) < .01, s.name);
            assert.ok(Math.abs(pose.dy - height - (frame ? rise : 0)) < 1, s.name);
            const prior = area;
            area = 0;
            drawBites(ctx, art, map, pose, a);
            assert.ok(area < prior, s.name);
            assert.equal(ctx.globalAlpha, .65);
        }
        assert.equal(area, 0);
        assert.ok(Math.abs(feedingPose(a, map, 2.4).lift) < .02);
    }
});
