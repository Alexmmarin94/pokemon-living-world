import test from 'node:test';
import assert from 'node:assert/strict';
import { framedEdges, edgeOpacity, residentEdges } from '../dist/modules/frame-edges.js';
import { presentation } from '../dist/modules/display.js';

const sides = (width, height, view = 'fit') => framedEdges(presentation(width, height, 1, view, 'center'));
test('Exposure changes only on map sides next to a visible forest margin', () => {
    assert.equal(sides(1024, 600), undefined);
    assert.equal(sides(390, 844, 'fill'), undefined);
    assert.equal(sides(1024, 599, 'adapt'), undefined);
    assert.deepEqual(sides(390, 844), { left: false, right: false, top: true, bottom: true });
    assert.deepEqual(sides(1600, 600), { left: true, right: true, top: false, bottom: false });
    assert.deepEqual(sides(520, 390, 'integer'), { left: true, right: true, top: true, bottom: true });
    assert.equal(edgeOpacity(sides(1024, 600), -27, -16, 81, 60), 1);
});

test('Residents keep their opacity by the trees while real journeys still fade', () => {
    const wide = sides(1600, 600), tall = sides(390, 844);
    const walker = { lane: 'land', species: {} };
    for (const a of [walker, { ...walker, lane: 'water' }, { ...walker, passage: 'trail' }]) {
        const edges = residentEdges(a, wide);
        for (const x of [-4, 8, 476, 488]) assert.equal(edgeOpacity(edges, x, 232, 32, 32), 1);
    }
    for (const framed of [undefined, wide, tall]) {
        const path = residentEdges({ ...walker, passage: 'trail' }, framed);
        assert.equal(edgeOpacity(path, 200, 8, 32, 32), .5);
        assert.equal(edgeOpacity(path, 200, 260, 32, 32), .5);
        assert.equal(edgeOpacity(residentEdges(walker, framed), 200, 8, 32, 32), 1);
    }
    assert.equal(edgeOpacity(residentEdges({ lane: 'air' }, wide), 472, 80, 32, 32), .5);
    const runner = { lane: 'land', species: { appearance: 'extraordinary' } };
    assert.equal(edgeOpacity(residentEdges(runner, tall), 160, 8, 32, 32), .5);
});

test('Full native runner and flyover cells emerge and recede at the same rate', () => {
    const wide = sides(1600, 600), tall = sides(390, 844);
    // Current native Articuno flight and Suicune walk cells.
    assert.equal(edgeOpacity(wide, -1, 80, 81, 60), 0);
    assert.equal(edgeOpacity(tall, 106, -1, 35, 34), 0);
    for (const distance of [0, 1, 4, 8, 12, 16, 36]) {
        const opacity = edgeOpacity(wide, distance, 80, 81, 60);
        assert.equal(opacity, edgeOpacity(wide, 512 - 81 - distance, 80, 81, 60));
        assert.equal(opacity, edgeOpacity(tall, 106, distance, 35, 34));
        assert.equal(opacity, edgeOpacity(tall, 106, 300 - 34 - distance, 35, 34));
        if (distance > 0 && distance < 16) assert.ok(opacity > 0 && opacity < 1);
        else assert.equal(opacity, distance === 0 ? 0 : 1);
    }
    assert.equal(edgeOpacity(tall, -1, 90, 81, 60), 1);
    assert.equal(edgeOpacity(wide, 106, -1, 35, 34), 1);
});
