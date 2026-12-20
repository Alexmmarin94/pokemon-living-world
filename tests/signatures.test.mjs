import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { Assets, validFrame } from '../dist/modules/assets.js';
import { drawBreath, drawCloseEncounter, drawTracks, encounterLift } from '../dist/modules/encounter-art.js';
import { previewResident } from '../dist/modules/cozy-preview.js';
import { cleanHabitat } from '../dist/modules/environment.js';
import { Navigation } from '../dist/modules/navigation.js';
import { waterline } from '../dist/modules/swimming.js';
import { planFlight } from '../dist/modules/flight.js';
import { settings } from '../dist/modules/settings.js';
import { signaturePreview } from '../dist/modules/signature-preview.js';
import { extraordinarySignatures, groups, identities, moments, signatureId } from '../dist/modules/signatures.js';
import { World, STEP } from '../dist/modules/world.js';

const file = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
const json = p => JSON.parse(file(p));
const map = json('art/map.json'), species = json('art/species.json'), ids = new Set(species.map(s => s.id));
const stamp = 1796299200000;
const make = cfg => new World(map, species, settings({ seed: 5200, time: 'fixed', hour: 14, weather: 'clear', ...cfg }), stamp, ids);
function tick(w) { w.step(STEP, stamp + w.time * 1000); }
function wait(w, predicate, seconds = 80) {
    for (let i = 0; i < seconds / STEP && !predicate(); i++) tick(w);
    assert.ok(predicate());
}
function demo(w, id, mode = 'signature-pair', extras = {}) {
    signaturePreview(w, mode, new URLSearchParams({ scene: id, ...extras }));
}
const weather = id => ['G-06', 'G-25', 'P-16'].includes(id) ? 'rain' : 'clear';
const hour = id => ['G-19', 'G-27', 'P-03', 'P-22', 'P-25', 'P-28', 'P-51'].includes(id) ? 22 : 14;

test('Every real species has one signature and all authored IDs and partners resolve', () => {
    const ordinary = Object.keys(identities).map(Number);
    const special = Object.keys(extraordinarySignatures).map(Number);
    assert.equal(ordinary.length, 142);
    assert.equal(special.length, 8);
    assert.deepEqual(new Set([...ordinary, ...special]), ids);
    assert.equal(new Set([...ordinary, ...special].map(signatureId)).size, 150);
    assert.equal(Object.keys(groups).length, 30);
    assert.equal(Object.keys(moments).length, 53);
    for (const list of Object.values(identities)) {
        assert.ok(list.length >= 1);
        for (const id of list) assert.ok(groups[id]);
    }
    for (const m of Object.values(moments)) {
        for (const id of [...m.leads, ...m.partners]) assert.ok(ordinary.includes(id));
        for (const program of [m.solo, m.scene]) {
            assert.ok(program.length > 1);
            let last = -Infinity;
            for (const beat of program) {
                assert.ok(beat.at >= last && beat.at < m.length);
                last = beat.at;
            }
        }
    }
});

test('Night insects sometimes travel together and exchange light within the ordinary flight cap', () => {
    const insects = species.filter(s => [313,314].includes(s.id));
    const night = (seed, cfg = {}) => new World(map, insects, settings({seed, time: 'fixed', hour: 22,
        weather: 'clear', ...cfg}), stamp, ids);
    let paired = 0;
    for (let seed = 1; seed <= 40; seed++) {
        const w = night(seed);
        w.spawn('air');
        if (w.residents.length === 2) {
            paired++;
            const [guide, tail] = [314,313].map(id => w.residents.find(a => a.species.id === id));
            const sign = Math.sign(guide.flight.to.x - guide.flight.from.x);
            assert.ok(sign * (guide.x - tail.x) > 24);
            wait(w, () => w.cozy.scene?.id === 'P-03', 9);
            assert.equal(w.cozy.scene.players[0].a, guide);
            wait(w, () => w.cozy.completed.has('P-03'), 24);
        }
        for (const cfg of [{preset: 'ultra-chill'}, {hour: 13}, {events: 0}, {weather: 'rain'}]) {
            const quiet = night(seed, cfg);
            quiet.spawn('air');
            assert.ok(quiet.residents.length <= 1);
        }
    }
    assert.ok(paired >= 15 && paired < 40);
});

test('Branches are for suitable flyers. Passing traffic and Rest flights still cross without landing', () => {
    const w = make();
    let perched = 0;
    for (const s of species.filter(s => s.abilities.includes('fly') && !s.special?.includes('mythic') && s.appearance !== 'extraordinary')) {
        const a = {species: s};
        assert.ok(!planFlight(a, map, w.rng, 1, false).stop);
        for (let i = 0; i < 50; i++) {
            const f = planFlight(a, map, w.rng, 1);
            if (!f.stop || f.hover) continue;
            assert.ok(s.abilities.includes('perch'));
            assert.ok(f.pause >= 5 && f.pause <= 9.5);
            assert.ok(map.props.some(p => p.k === 'tree' && p.x === f.stop.x && p.y === f.stop.y));
            perched++;
        }
    }
    assert.ok(perched >= 360 && perched < 720, String(perched));
});

test('Goldeen has separate fin, turn and sleeping cuts in both palettes. Custom sheets retain their own anchors', () => {
    const w = make();
    const a = previewResident(w,118,388,160,'water');
    const pack = json('local-assets/residents/pack.json')[a.species.art];
    for (const [swim, nap] of [[pack.swim,pack.sleep],[pack.shinySwim,pack.shinySleep]]) {
        assert.equal(waterline(a, swim, swim.anchorY, 2, false), 8);
        assert.equal(waterline(a, swim, swim.anchorY, 4, false), 7);
        assert.equal(waterline(a, nap, nap.anchorY, 0, true), 7);
        assert.equal(waterline(a, {...swim, file:'custom.png', surfaceCut:4}, 12, 2, false), 4);
    }
});

test('Optional sheets are exact native normal/shiny pairs with approved bindings and hashes', () => {
    const manifest = json('local-assets/residents/gestures.json');
    const original = json('local-assets/residents/pack.json');
    const assetIds = new Set();
    for (const [id, clips] of Object.entries(manifest)) for (const [key, clip] of Object.entries(clips)) {
        assert.ok(ids.has(+id));
        assert.ok(clip.directions.every(d => d >= 0 && d <= 7));
        const frames = [];
        for (const palette of ['normal', 'shiny']) {
            const f = clip[palette];
            assert.ok(validFrame(f));
            assert.match(f.file, new RegExp('/' + id + '-signature-[a-z0-9]+-' + palette + '\\.png$'));
            const png = file(f.file);
            assert.equal(png.readUInt32BE(16), f.w * f.frames);
            assert.equal(png.readUInt32BE(20), f.h * f.dirs);
            assert.ok(f.anchorX >= 0 && f.anchorX < f.w && f.anchorY >= 0 && f.anchorY < f.h);
            assetIds.add(f.file);
            frames.push([f.w, f.h, f.dirs, f.frames, f.anchorX, f.anchorY, f.durations]);
        }
        assert.deepEqual(frames[0], frames[1]);
        if (key === 'Sit') {
            assert.deepEqual(clip.directions, [4]);
            assert.equal(clip.normal.dirs, 1);
            assert.equal(Assets.prototype.gesture.call({ gestures: manifest }, { id: +id }, key, true, 0), undefined);
        }
    }
    assert.equal(assetIds.size, 82);
    const magikarp = original[species.find(s => s.id === 129).art];
    const hash = data => createHash('sha256').update(data).digest('hex');
    assert.equal(hash(file(magikarp.swim.file)), '409619254bbb5d1574f823bb4f371e59dfb25c22ffc9d94fe2a1f7c5b5571fa6');
    assert.equal(hash(file(magikarp.shinySwim.file)), 'd0dbdead400f5b789e4b0b1f43b81a5f6b7b18b63f32b7143025809789687d8a');
    assert.equal(Assets.prototype.gesture.call({ gestures: {} }, { id: 25 }, 'Eat', true, 0), undefined);
});

test('All authored P scenes finish without forced positions, spawn odds, or repeated gesture work', () => {
    for (const id of Object.keys(moments)) {
        const w = make({ hour: hour(id), weather: weather(id) });
        demo(w, id);
        assert.equal(w.cozy.scene?.id, id, id);
        const rng = w.shinyRandom.state;
        let active = 0, speed = 0;
        while (w.cozy.scene && w.time < 75) {
            const pair = w.cozy.scene;
            if (pair.cue > 0) active += STEP;
            const prev = pair.players.filter(p => !p.a.flight).map(({ a }) => [a, a.x, a.y]);
            tick(w);
            for (const [a, x, y] of prev) speed = Math.max(speed, Math.hypot(a.x - x, a.y - y) / STEP);
        }
        assert.ok(active >= 8 && w.cozy.completed.has(id), id);
        assert.ok(speed < 45, id);
        assert.ok(!w.cozy.scene && !w.cozy.objects.length);
        // Any natural arrival can roll once. Tracking the scene never rerolls a participant.
        const fixture = make({ hour: hour(id), weather: weather(id) });
        demo(fixture, id);
        assert.equal(fixture.shinyRandom.state, rng);
    }
});

test('Close encounters pause with both actors, draw in either motion setting and release their tracks', () => {
    for (const id of Object.keys(moments).filter(key => moments[key].reach)) {
        const w = make({hour: hour(id)});
        demo(w, id);
        const s = w.cozy.scene;
        const [lead, peer] = s.players;
        const wet = moments[id].context === 'water';
        const frames = [0, 0];
        const paths = s.players.map(() => new Set());
        let tapped = false;
        while (w.cozy.scene === s && w.time < 35) {
            for (const [i, {a,tracks}] of s.players.entries()) {
                paths[i].add(a.x + '/' + a.y);
                assert.equal(w.nav.isWater(a), wet, id);
                if (tracks) {
                    assert.ok(tracks.length <= 24);
                    for (const p of tracks) assert.ok(paths[i].has(p.x + '/' + p.y), id);
                }
            }
            if (!tapped && s.age >= 4) {
                const age = s.program.elapsed;
                w.react(peer.a, peer.a);
                assert.ok(w.holding(lead.a));
                for (let j = 0; j < 4; j++) tick(w);
                assert.equal(s.program.elapsed, age);
                tapped = true;
            }
            for (const reduced of [false, true]) {
                let drawn = false;
                const c = { globalAlpha: 1, fillRect(x, y) {
                    assert.ok(Number.isInteger(x) && Number.isInteger(y));
                    assert.ok(this.globalAlpha >= 0 && this.globalAlpha <= 1);
                    if (this.globalAlpha > .1) drawn = true;
                }};
                drawTracks(c, s, reduced);
                drawCloseEncounter(c, s, s.program.elapsed, 0, reduced);
                assert.equal(c.globalAlpha, 1);
                if (drawn) frames[+reduced]++;
            }
            tick(w);
        }
        assert.ok(tapped && w.cozy.completed.has(id) && !w.cozy.scene, id);
        assert.ok(frames.every(count => count >= 12), id);
    }
});

test('A solo spray lands on a real open flower, and both new gestures respect their clocks', () => {
    const w = make();
    w.env.blooms = 1;
    demo(w, 'P-52', 'signature', {species:'7', action:'P-52'});
    const [job] = w.cozy.solos.values();
    assert.ok(job?.bloom);
    assert.ok(map.flowers.some(([x,y]) => x === job.bloom.x && y === job.bloom.y));
    wait(w, () => job.program.elapsed >= 3);
    const dots = [];
    const c = {globalAlpha: 1, fillRect(x,y) { if (this.globalAlpha > .1) dots.push({x,y}); }};
    drawBreath(c, 'P-52', job.a, job.bloom, 3.4, 1, false);
    assert.ok(dots.some(({x,y}) => x === job.bloom.x && y === job.bloom.y));
    wait(w, () => w.cozy.completed.has('P-52'));
    const bare = make();
    bare.residents.length = 0;
    const lone = previewResident(bare, 7, 205, 165, 'land');
    bare.env.blooms = -1;
    assert.equal(bare.cozy.startSignature(bare, lone, 'P-52'), false);
    for (const [id, at] of [['P-52',6.375], ['P-53',6.625]]) {
        assert.ok(encounterLift(id, at, false) >= 3);
        assert.equal(encounterLift(id, at, true), 0);
        assert.equal(encounterLift(id, 8, false), 0);
        const rainy = make({weather: 'rain'});
        demo(rainy, id);
        assert.ok(!rainy.cozy.scene, id);
    }
});

test('A close encounter needs the right neighbor and one clear habitat', () => {
    const w = make();
    w.residents.length = 0;
    const duck = previewResident(w, 580, 348, 168, 'water');
    const dry = previewResident(w, 270, 309, 168, 'land');
    const wrong = previewResident(w, 170, 390, 160, 'water');
    assert.ok(!w.cozy.startMoment(w, [duck, dry], 'P-41'));
    assert.ok(!w.cozy.startMoment(w, [duck, wrong], 'P-41'));
    const far = previewResident(w, 270, 440, 150, 'water');
    assert.ok(!w.cozy.startMoment(w, [duck, far], 'P-41'));
    assert.ok(!w.cozy.busy);
});

test('Every group demo starts with a viable cast and clears its scene and objects', () => {
    for (const id of Object.keys(groups)) {
        const w = make({ hour: hour(id), weather: weather(id) });
        demo(w, id);
        assert.ok(w.cozy.busy, id);
        const key = id === 'G-23' ? 'C-E06' : id;
        wait(w, () => !w.cozy.busy, 95);
        assert.ok(w.cozy.completed.has(key), id);
        assert.equal(w.cozy.objects.length, 0);
    }
});

test('Pikachu needs a real berry, Applin emerges, and Piplup plays three separate clips', () => {
    const w = make();
    w.residents.length = 0;
    const pikachu = previewResident(w, 25, 68, 208, 'land');
    const orchard = w.env.orchard;
    const natural = make();
    natural.residents.length = 0;
    const diner = previewResident(natural, 25, 68, 208, 'land');
    natural.env.orchard.growth[0] = 1;
    diner.berry = 0;
    diner.timeLeft = 0;
    tick(natural);
    assert.equal(diner.gesture?.key, 'Eat');
    assert.equal(natural.env.orchard.bites, 1);
    orchard.growth.fill(.1);
    assert.equal(w.cozy.startSignature(w, pikachu, 'P-01'), false);
    orchard.growth[0] = 1;
    assert.equal(w.cozy.startSignature(w, pikachu, 'P-01'), true);
    wait(w, () => pikachu.gesture?.key === 'Eat', 35);
    assert.equal(orchard.bites, 1);
    assert.equal(w.cozy.gifts.length, 0);
    wait(w, () => w.cozy.completed.has('S0025'));
    for (const [id, expected] of [['P-04', ['Special0', 'RearUp']], ['P-12', ['Trip', 'Wake', 'Pose']]]) {
        const sample = make();
        demo(sample, id);
        const poses = new Set();
        while (sample.cozy.scene) {
            for (const a of sample.residents) if (a.gesture) poses.add(a.gesture.key);
            tick(sample);
        }
        assert.deepEqual([...poses], expected);
    }
});

test('Fire requires company and remains dry, uses a back-facing Sit, then fades after weather changes', () => {
    for (const host of [4, 37, 136, 155, 255, 390, 653]) {
        const w = make();
        w.residents.length = 0;
        const a = previewResident(w, host, 201, 168, 'land');
        assert.equal(w.cozy.tryEvent(w, 'C-E06', true), false);
        const b = previewResident(w, 133, 245, 180, 'land');
        assert.ok(a && b && w.cozy.tryEvent(w, 'C-E06', true), host);
        wait(w, () => w.cozy.event?.fire.warmth === 1);
        assert.equal(b.gesture?.key, 'Sit');
        assert.equal(b.dir, 4);
        const positions = w.cozy.scene.players.map(p => p.a);
        assert.ok(positions.every(p => Math.hypot(p.x - 229, p.y - 163) >= 16));
        w.cfg.weather = 'rain';
        w.env.quickWeather();
        wait(w, () => !w.cozy.busy, 12);
        assert.equal(b.gesture, undefined);
    }
});

test('All three groves reserve and harvest separately, while old and current crops reload', () => {
    const w = make();
    for (const grove of ['upper','lower','lakeside']) {
        const fixture = make();
        demo(fixture, 'G-24', 'signature-pair', { grove });
        assert.ok(fixture.cozy.scene, grove);
        const trees = fixture.cozy.scene.players.map(p => p.tree).sort();
        assert.deepEqual(trees, grove === 'upper' ? [0, 1] : grove === 'lower' ? [2, 3] : [4,5]);
        wait(fixture, () => !fixture.cozy.busy);
        assert.ok(trees.every(i => fixture.env.orchard.crops[i].picked === 1));
    }
    const save = w.env.snapshot();
    for (const count of [2, 3, 4, 6]) {
        const berries = [1, .87, .44, .75, .85, 1].slice(0, count);
        const crops = save.crops.slice(0, count);
        crops[0] = { round: 45, kind: 2, picked: 1 };
        const habitat = cleanHabitat({ ...save, berries, crops });
        const restored = new World(map, species, w.cfg, stamp, ids, { habitat, offline: 0 });
        assert.deepEqual(restored.env.orchard.crops[0], crops[0]);
        assert.equal(restored.env.berries.length, 6);
        assert.deepEqual(restored.env.berries.slice(0, count === 3 ? 2 : count), berries.slice(0, count === 3 ? 2 : count));
        assert.notEqual(restored.env.orchard.crops[2].kind, restored.env.orchard.crops[3].kind);
    }
});

test('Only authorized water is reachable below the lake, and a legacy resident swims back', () => {
    const nav = new Navigation(map), old = { x: 388, y: 268 };
    assert.equal(nav.lakeSouthLimit, 240);
    assert.ok(nav.isWater(old));
    assert.deepEqual(nav.route({ x: 392, y: 190 }, old, 'water'), []);
    assert.deepEqual(nav.route({ x: 392, y: 190 }, old, 'amphibious'), []);
    assert.equal(nav.nearest(old, 'water').y, 236);
    assert.ok(nav.can(nav.index({ x: 356, y: 270 }), 'amphibious'));
    const w = make();
    w.residents.length = 0;
    const a = previewResident(w, 129, old.x, old.y, 'water');
    Object.assign(a, old);
    let steps = 0;
    while (nav.outsideLake(a) && steps++ < 280) {
        const before = { ...a };
        tick(w);
        assert.ok(Math.hypot(a.x - before.x, a.y - before.y) <= Math.max(8, a.species.speed) * STEP + .01);
        assert.ok(nav.isWater(a));
    }
    assert.ok(steps > 4 && !nav.outsideLake(a));
});

test('Disabling activity or losing a participant releases the current scene and its resources', () => {
    const w = make();
    demo(w, 'P-05');
    wait(w, () => w.cozy.scene?.cue > 0);
    w.residents.splice(w.residents.indexOf(w.cozy.scene.players[1].a), 1);
    tick(w);
    assert.equal(w.cozy.scene, undefined);
    assert.equal(w.cozy.completed.has('P-05'), false);
    demo(w, 'G-24');
    w.cfg.events = 0;
    tick(w);
    assert.equal(w.cozy.scene, undefined);
    assert.ok(w.residents.every(a => a.berry === undefined && a.gesture === undefined));
});
