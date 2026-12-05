import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, fromURL, settings, wallpaperLink } from '../dist/modules/settings.js';
import { readPrefs, savePrefs } from '../dist/modules/persistence.js';

test('A custom Fill crop survives local storage, unrelated controls and a fresh Plash profile', () => {
    const records = new Map();
    const store = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) };
    const chosen = settings({ view: 'fill', anchor: 'lake', pan: { x: .914, y: .248 } });
    savePrefs(store, chosen);
    const stored = readPrefs(store);
    const read = query => fromURL(new URLSearchParams(query), stored, 42);
    assert.deepEqual(read('').pan, chosen.pan);
    assert.deepEqual(read('time=10').pan, chosen.pan);
    assert.deepEqual(settings({ fps: 15 }, chosen).pan, chosen.pan);
    const link = new URL(wallpaperLink(chosen, 'https://example.com/clearing/'));
    assert.deepEqual(fromURL(link.searchParams, undefined, 900), chosen);
    assert.equal(read('anchor=lake').pan, null);
    assert.equal(settings({ anchor: 'center' }, chosen).pan, null);
    assert.equal(settings({ pan: null }, chosen).pan, null);
    const presetLink = new URL(wallpaperLink(settings({ anchor: 'meadow' }, chosen), link));
    assert.equal(presetLink.searchParams.has('pan'), false);
    assert.equal(fromURL(presetLink.searchParams, stored, 900).pan, null);
});

test('Legacy settings and malformed crop coordinates fall back to their chosen focus', () => {
    const read = (pan, stored = { view: 'fill', anchor: 'meadow' }) => fromURL(new URLSearchParams({ pan }), stored, 42);
    const expected = { x: .2, y: .7 };
    assert.deepEqual(read('.2,.7').pan, expected);
    assert.deepEqual(read('-1,5').pan, { x: 0, y: 1 });
    for (const bad of ['', ',', '5,', '.5,  ', '.4,no', 'Infinity,0', '0,1,1']) {
        assert.equal(read(bad).pan, null);
        assert.deepEqual(read(bad, { pan: expected }).pan, expected);
    }
    for (const pan of [{ x: null, y: 1 }, { x: NaN, y: 0 }, [], 0]) {
        assert.equal(settings({ pan }).pan, null);
    }
    assert.equal(DEFAULTS.pan, null);
});
