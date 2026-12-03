import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { cleanHabitat, solarHour, solarPhase } from '../dist/modules/environment.js';
import { profiles, priorityScenes, contextBias } from '../dist/modules/cozy-profiles.js';
import { previewResident, cozyPreview } from '../dist/modules/cozy-preview.js';
const read = p => JSON.parse(fs.readFileSync(new URL('../public/' + p, import.meta.url)));
const map = read('art/map.json'), species = read('art/species.json'), pack = read('local-assets/residents/pack.json');
const shinies = new Set(species.map(s => s.id)), stamp = 1796299200000;
const regular = species.filter(s => s.appearance !== 'extraordinary' && s.special !== 'mythic');
const find = id => species.find(s => s.id === id);
function create(extra = {}, saved) {
    const w = new World(map, species, settings({ seed: 5200, time: 'fixed', hour: 21, weather: 'clear', ...extra }), stamp, shinies, saved);
    w.residents.length = 0;
    return w;
}
function tick(w, seconds) {
    for (let i = 0; i < Math.ceil(seconds / STEP); i++) w.step(STEP, stamp + w.time * 1000);
}
function when(w, ready, limit = 60) {
    for (let i = 0; i < limit / STEP && !ready(); i++) tick(w, STEP);
    assert.ok(ready());
}

test('The approved roster has 142 regular and 8 rare visitors, with playable paired resources and profiles', () => {
    assert.equal(new Set(species.map(s => s.id)).size, 150);
    assert.equal(regular.length, 142);
    assert.equal(regular.filter(s => s.abilities.includes('swim')).length, 43);
    const additions = regular.filter(s => s.source === 'collab-cozy');
    assert.equal(additions.length, 82);
    assert.equal(Object.keys(profiles).length, additions.length);
    for (const s of additions) {
        const [a, b, style, partners] = profiles[s.id];
        assert.ok(a && b && a !== b && style && partners.length);
        assert.ok(partners.every(id => find(id)));
        const keys = ['walk', 'shiny', 'idle', 'shinyIdle', 'sleep', 'shinySleep'];
        if (s.abilities.includes('swim')) keys.push('swim', 'shinySwim');
        if (s.abilities.includes('fly')) keys.push('fly', 'shinyFly');
        assert.ok(keys.every(k => pack[s.art][k]), s.name);
        assert.ok(contextBias(s.id, { hour: 21, weather: 'clear', season: 'winter', habitat: 'pond', berries: true }, partners) <= 1.5);
    }
});
test('Every aviary palette and direction makes a complete pass, holds observers, and releases their state', () => {
    for (const id of [144, 145, 146]) for (const west of [false, true]) for (const shinyChance of [0, 1]) {
        const w = create({ shinyChance });
        const land = previewResident(w, 25, 222, 169, 'land');
        const fish = previewResident(w, 129, 379, 142, 'water');
        const buried = previewResident(w, 129, 417, 155, 'water');
        buried.depth = .95;
        setBuried(buried);
        const perched = previewResident(w, 722, 250, 170, 'air');
        perched.flight = { from: { x: -55, y: 170 }, to: { x: 579, y: 170 },
            stop: { x: 245, y: 222 }, first: 3, pause: 9, last: 5, height: 32, bend: 0, mythical: false };
        perched.age = 4;
        const timer = w.specials.skyLeft, mew = w.mewIn;
        assert.ok(w.specials.start(w, id, false, false, west));
        tick(w, STEP);
        const { actor } = w.specials.active;
        assert.equal(actor.shiny, !!shinyChance);
        assert.equal(actor.flight.stop, undefined);
        assert.ok(west ? actor.flight.from.x > 512 : actor.flight.from.x < 0);
        const sheet = pack[id][shinyChance ? 'shinyFly' : 'fly'];
        for (const endpoint of [actor.flight.from, actor.flight.to]) {
            assert.ok(endpoint.x + sheet.w - sheet.anchorX < 0 || endpoint.x - sheet.anchorX > 512);
        }
        when(w, () => w.specials.watching(land), 4);
        assert.equal(w.fx.items.filter(e => e.kind === 'admire').length, 3);
        assert.equal(w.specials.watching(buried), false);
        assert.equal(perched.state, 'perch');
        const snapshot = [land, fish, perched].map(a => [a.x, a.y, a.age, a.timeLeft, a.visitLeft, a.shiny]);
        tick(w, 4);
        assert.deepEqual([land, fish, perched].map(a => [a.x, a.y, a.age, a.timeLeft, a.visitLeft, a.shiny]), snapshot);
        when(w, () => !w.specials.busy, 20);
        assert.ok([land, fish, perched].every(a => w.residents.includes(a) && !w.specials.watching(a)));
        assert.ok(Math.abs(w.specials.skyLeft - (timer - w.time)) < .001);
        assert.ok(Math.abs(w.mewIn - (mew - w.time)) < .001);
        tick(w, 2);
        assert.equal(w.specials.trail.length, 0);
    }
});
function setBuried(a) {
    a.state = 'submerge';
    a.timeLeft = 100;
    a.total = 100;
}
test('A natural sky clock is independent and old saves migrate without replay', () => {
    const w = create();
    const legacy = w.snapshot();
    delete legacy.virtualDay;
    delete legacy.specials.skyLeft;
    delete legacy.specials.skyRandom;
    legacy.cycleHour = 18.5;
    const migrated = create({ time: 'cycle' }, { habitat: cleanHabitat(legacy), offline: 0 });
    assert.ok(Math.abs(migrated.env.hour - 18.5) < 1e-10);
    assert.ok(migrated.specials.skyLeft > 0);
    const lake = w.specials.lakeLeft, runner = w.specials.runnerLeft;
    w.specials.skyLeft = 0;
    tick(w, STEP);
    assert.equal(w.specials.naturalSky, 1);
    assert.ok(w.specials.skyLeft >= 43200);
    assert.equal(w.specials.lakeLeft, lake - STEP);
    assert.equal(w.specials.runnerLeft, runner - STEP);
    const resumed = create({}, { habitat: cleanHabitat(w.snapshot()), offline: 14400 });
    assert.equal(resumed.specials.skyLeft, w.specials.skyLeft);
    assert.equal(resumed.specials.busy, false);
    w.cfg.events = 0;
    const timer = w.specials.skyLeft;
    tick(w, 3);
    assert.equal(w.specials.active, undefined);
    assert.equal(w.specials.skyLeft, timer);
});
test('The solar clock extends dusk within the original cycle and never rewinds at a segment boundary', () => {
    const steps = [[0, 5.5],[4, 8],[18, 17],[25, 20.5],[36, 5.5]];
    for (const [minute, hour] of steps)
        assert.ok(Math.abs(solarHour((5.5 + minute / 1.5) % 24) - hour) < 1e-10);
    for (let hour = 0; hour < 24; hour += .11)
        assert.ok(Math.abs(((solarHour(solarPhase(hour)) - hour + 36) % 24) - 12) < 1e-10);
});
test('All 15 companion demos use the ordinary scene controller and release their original residents', () => {
    for (const name of Object.keys(priorityScenes)) {
        const w = create();
        cozyPreview(w, 'cozy', new URLSearchParams({ scene: name }));
        assert.equal(w.cozy.scene?.id, name);
        const originals = w.residents.filter(a => !a.flight);
        when(w, () => !w.cozy.scene, 65);
        assert.ok(w.cozy.completed.has(name), name + ' did not complete');
        assert.ok(originals.every(a => w.residents.includes(a) && !w.cozy.owns(a)));
    }
});
test('The six quiet events start through their real eligibility rules and have bounded lifetimes', () => {
    for (let i = 1; i <= 6; i++) {
        const id = 'C-E0' + i, w = create({ hour: i === 2 || i === 4 ? 22 : 14 });
        cozyPreview(w, 'cozy-event', new URLSearchParams({ scene: id }));
        assert.equal(w.cozy.event?.id, id);
        when(w, () => !w.cozy.event, 86);
        assert.ok(w.cozy.completed.has(id));
        assert.ok(w.cozy.cooldown[id] > w.time);
        assert.equal(w.cozy.tryEvent(w, id, true), false);
    }
    const rain = create({ weather: 'rain' });
    previewResident(rain, 4, 224, 152, 'land');
    assert.equal(rain.cozy.tryEvent(rain, 'C-E06', true), false);
    const stale = create({ hour: 12 });
    stale.env.wetness = 1;
    assert.equal(stale.cozy.tryEvent(stale, 'C-E05'), false);
});
test('A gift comes from one ripe berry and has exactly one recipient, including after reload', () => {
    const w = create({ hour: 13 });
    w.env.orchard.growth[0] = 0;
    w.env.orchard.growth[1] = 1;
    const donor = previewResident(w, 417, 100, 206, 'land');
    assert.ok(w.cozy.startSolo(w, donor, 'gift'));
    when(w, () => w.cozy.gifts.length === 1 && !w.cozy.gifts[0].owner, 40);
    assert.equal(w.env.orchard.bites, 1);
    const saved = cleanHabitat(w.snapshot());
    const loaded = create({ hour: 13 }, { habitat: saved, offline: 14400 });
    const drop = loaded.cozy.gifts[0];
    const a = previewResident(loaded, 650, drop.x + 8, drop.y + 8, 'land');
    const b = previewResident(loaded, 263, drop.x - 8, drop.y + 8, 'land');
    assert.ok(loaded.cozy.startSolo(loaded, a, 'gift'));
    assert.equal(loaded.cozy.startSolo(loaded, b, 'gift'), false);
    when(loaded, () => loaded.cozy.gifts.length === 0, 30);
    assert.equal(a.state, 'eat');
    assert.equal(loaded.env.orchard.bites, 0);
});

test('All 82 authored partner configurations can perform and release using valid routes', async () => {
    const { beginFlight, advanceFlight } = await import('../dist/modules/flight.js');
    const lane = s => s.abilities.includes('fly') ? 'air' : s.abilities.includes('swim') ? 'water' : 'land';
    const seeds = [[375,150,416,163],[288,166,345,172],[232,164,258,181],[98,206,125,208],[383,124,413,183]];
    for (const [id, profile] of Object.entries(profiles)) {
        const name = 'I' + id.padStart(4, '0');
        const partner = profile[3][0];
        let played = false;
        for (const [x, y, bx, by] of seeds) {
            const w = create();
            if (profile[2] === 'frost') w.env.season.preview = 'winter';
            const a = previewResident(w, +id, x, y, lane(find(+id)));
            const b = previewResident(w, partner, bx, by, lane(find(partner)));
            if (!a || !b) continue;
            for (const [bird, dx, dy] of [[a, x, y], [b, bx, by]]) {
                if (!bird.flight) continue;
                beginFlight(bird, { from: { x: -55, y: dy }, to: { x: 572, y: dy + 8 },
                    first: 48, pause: 0, last: 0, height: 33, bend: 10, mythical: false });
                bird.age = (dx + 55) / 627 * 48;
                advanceFlight(bird);
            }
            if (!w.cozy.startPair(w, [a, b], profile[2], name)) continue;
            const preserved = [a.uid, a.shiny, b.uid, b.shiny];
            when(w, () => !w.cozy.scene, 65);
            assert.deepEqual([a.uid, a.shiny, b.uid, b.shiny], preserved);
            assert.ok(!w.cozy.owns(a) && !w.cozy.owns(b), name);
            if (w.cozy.completed.has(name)) {
                played = true;
                break;
            }
        }
        assert.ok(played, name + ' could not complete its scene');
    }
});
