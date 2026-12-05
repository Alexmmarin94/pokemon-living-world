import assert from 'node:assert/strict';
import test from 'node:test';
import { ResidentPicking } from '../dist/modules/resident-picking.js';

test('Picking follows the painted pixels through transparent margins, foreground leaves and changes of frame', t => {
    let pixel;
    const context = {
        clearRect() { pixel = 0; },
        drawImage(image, x, y) { pixel = image.alpha(x, y); },
        getImageData() { return { data: [0, 0, 0, pixel] }; }
    };
    const original = globalThis.document;
    globalThis.document = { createElement: () => ({ getContext: () => context }) };
    t.after(() => {
        if (original) globalThis.document = original;
        else delete globalThis.document;
    });

    const back = { uid: 1 }, front = { uid: 2 };
    const solid = { alpha: () => 255 };
    // Only the two pixels in this animation cell belong to the forward swimmer.
    const fin = { alpha: (x, y) => y === 17 && [33, 34].includes(x) ? 255 : 0 };
    const leaves = { alpha: (x, y) => x === 2 && y === 1 ? 255 : 0 };
    const cast = new ResidentPicking();
    cast.body(back, solid, 16, 8, 40, 50, 5, 5, 1);
    cast.body(front, fin, 32, 16, 40, 50, 5, 2, 1);
    cast.scenery(leaves, [0, 0, 5, 5], 42, 54);

    assert.equal(cast.at({ x: 41.8, y: 51.9 }), front);
    assert.equal(cast.at({ x: 42, y: 51 }), undefined, 'an opaque foreground leaf masks both residents');
    assert.equal(cast.at({ x: 43, y: 51 }), back, 'the forward sprite has a hole');
    assert.equal(cast.at({ x: 41, y: 52 }), back, 'the cropped swimmer ends at the painted waterline');
    assert.equal(cast.at({ x: 45, y: 51 }), undefined);
    cast.scenery(solid, [0, 0, 5, 5], 42, 54, .4);
    assert.equal(cast.at({ x: 41, y: 51 }), front, 'a fading foreground object still reveals the swimmer');

    cast.clear();
    cast.body(front, solid, 0, 0, 40, 50, 5, 2, .02);
    assert.equal(cast.at({ x: 41, y: 51 }), undefined, 'the faded sprite and last frame are both gone');
});
