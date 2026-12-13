import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { previewAir, previewResident } from '../dist/modules/cozy-preview.js';
import { tapMark, tapPose } from '../dist/modules/dialogue.js';
import { orchardPreview, slakothPreview } from '../dist/modules/preview.js';
import { quietFrame, startPose } from '../dist/modules/quiet-poses.js';
import { settings } from '../dist/modules/settings.js';
import { signaturePreview } from '../dist/modules/signature-preview.js';
import { STEP, World } from '../dist/modules/world.js';

const read = name => JSON.parse(readFileSync(new URL('../dist/art/' + name + '.json', import.meta.url)));
const map = read('map'), species = read('species');
const stamp = Date.UTC(2026, 11, 13, 13);
function create(seed = 287) {
    const cfg = settings({ seed, time: 'fixed', hour: 13, weather: 'clear', spawns: 0 });
    const w = new World(map, species, cfg, stamp, new Set());
    w.residents.length = 0;
    return w;
}
function ticks(w, count = 1) {
    for (let i = 0; i < count; i++) w.step(STEP, stamp + (w.time + STEP) * 1000);
}
function snapshot({ x, y, depth, altitude, age, gait, dir, state, timeLeft, visitLeft, path }) {
    return { x, y, depth, altitude, age, gait, dir, state, timeLeft, visitLeft, path: structuredClone(path) };
}

test('A tap holds a walk for five ticks, then completes the original path', () => {
    const w = create();
    slakothPreview(w);
    const a = w.residents[0], bystander = previewResident(w, 133, 216, 152, 'land');
    ticks(w, 12);
    const before = snapshot(a), age = bystander.age;
    const g = w.react(a, a);
    assert.equal(g.symbol, 'question');
    assert.ok(tapPose(g, a, g.started + .28, false).lift > 2);
    assert.equal(tapPose(g, a, g.started + .28, true).lift, 0);
    assert.equal(tapPose(g, a, g.started + .7, false), undefined);
    ticks(w, 5);
    assert.deepEqual(snapshot(a), before);
    assert.equal(bystander.age, age + 5 * STEP);
    ticks(w);
    assert.ok(a.gait > before.gait);
    for (let i = 0; i < 110 && a.path.length; i++) ticks(w);
    assert.deepEqual([a.x, a.y], [164, 148]);
    assert.equal(w.greeting, undefined);
});

test('A berry gets an exclamation mark with exactly the same bite and finish times', () => {
    const w = create(5201), untouched = create(5201);
    for (const world of [w, untouched]) orchardPreview(world, 255);
    const guest = world => world.residents.find(a => a.species.id === 255);
    const a = guest(w);
    for (let i = 0; i < 180 && a.state !== 'eat'; i++) {
        ticks(w);
        ticks(untouched);
    }
    assert.equal(a.state, 'eat');
    const g = w.react(a, a);
    assert.equal(g.symbol, 'surprise');
    assert.equal(w.holding(a), false);
    assert.equal(tapPose(g, a, g.started + .28, false), undefined);
    // The guest can immediately reach for another berry at the same tree.
    for (let i = 0; i < 96 && a.state === 'eat'; i++) {
        ticks(w);
        ticks(untouched);
        assert.deepEqual(snapshot(a), snapshot(guest(untouched)));
        assert.deepEqual(a.snack, guest(untouched).snack);
    }
    assert.notEqual(a.state, 'eat');
});

test('Swimming and flight pause in place, and the next tap releases the first visitor', () => {
    const w = create(5201);
    orchardPreview(w);
    const fish = w.residents.find(a => a.species.id === 129);
    const bird = previewResident(w, 276, 150, 155, 'air');
    previewAir(bird, 150, 155);
    ticks(w, 3);
    for (const a of [fish, bird]) {
        const before = snapshot(a);
        w.react(a, a);
        ticks(w, 5);
        assert.deepEqual(snapshot(a), before);
        ticks(w);
        assert.notEqual(a.x, before.x);
    }
    w.react(fish, fish);
    w.react(bird, bird);
    assert.equal(w.holding(fish), false);
    assert.equal(w.holding(bird), true);
    const paused = w.react(fish, fish, true);
    assert.equal(paused.symbol, 'question');
    assert.equal(w.holding(fish) || w.holding(bird), false);
});

test('A shared walk waits on its own clock and resumes together', () => {
    const w = create();
    signaturePreview(w, 'signature-pair', new URLSearchParams({ scene: 'G-04' }));
    ticks(w, 20);
    const scene = w.cozy.scene, age = scene.age;
    const group = scene.players.map(p => p.a);
    const before = group.map(snapshot);
    w.react(group[0], group[0]);
    ticks(w, 5);
    assert.equal(scene.age, age);
    assert.deepEqual(group.map(snapshot), before);
    ticks(w, 40);
    assert.ok(scene.age > age);
    assert.notDeepEqual(group.map(snapshot), before);
});

test('A yawn resumes mid-pose and a sleeper can acknowledge a tap without waking', () => {
    const w = create();
    const a = previewResident(w, 25, 218, 164, 'land');
    assert.ok(startPose(a, w.time, 2));
    ticks(w, 6);
    const yawning = quietFrame(a, w.time);
    assert.equal(yawning.kind, 'yawn');
    w.react(a, a);
    ticks(w, 5);
    assert.deepEqual(quietFrame(a, w.time), yawning);
    ticks(w);
    assert.ok(quietFrame(a, w.time).u > yawning.u);
    w.cfg = settings({ rest: true }, w.cfg);
    ticks(w, 100);
    assert.equal(a.state, 'sleep');
    const g = w.react(a, a);
    const pose = tapPose(g, a, g.started + .28, false);
    assert.ok(pose.x > .8 && pose.lift === 0);
    ticks(w, 15);
    assert.equal(a.state, 'sleep');
    assert.equal(w.greeting, undefined);
});

test('A legendary visitor takes the same short pause', () => {
    const w = create();
    w.invite(243, 'land');
    for (let i = 0; i < 120 && !w.specials.active; i++) ticks(w);
    ticks(w, 14);
    const v = w.specials.active, age = v.age, before = snapshot(v.actor);
    assert.equal(w.react(v.actor, v.actor).symbol, 'question');
    ticks(w, 5);
    assert.equal(v.age, age);
    assert.deepEqual(snapshot(v.actor), before);
    ticks(w);
    assert.equal(v.age, age + STEP);
});

test('A tap paints a small outlined glyph without the conversation background', () => {
    for (const [kind, width, height] of [['question', 7, 9], ['surprise', 5, 10]]) {
        const xs = [], ys = [];
        tapMark({ fillRect(x, y, w, h) {
            assert.ok(w * h <= 3);
            xs.push(x, x + w);
            ys.push(y, y + h);
        } }, 20, 20, kind);
        assert.equal(Math.max(...xs) - Math.min(...xs), width);
        assert.equal(Math.max(...ys) - Math.min(...ys), height);
    }
});
