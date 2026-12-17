import assert from 'node:assert/strict';

// Separate the body and fruit draws so their original alpha masks can be
// compared even when a bite hides the last few pixels of the berry.
export async function feedingBrowser(browser, base) {
    const page = await browser.newPage();
    try {
        await page.route('**/meal-test', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
        await page.goto(base + '/meal-test');
        const result = await page.evaluate(async () => {
            const { Assets } = await import('/modules/assets.js');
            const { Renderer } = await import('/modules/renderer.js');
            const { World } = await import('/modules/world.js');
            const { settings } = await import('/modules/settings.js');
            const { makeResident, setState } = await import('/modules/behaviour.js');
            const { bites } = await import('/modules/feeding.js');
            const assets = await Assets.load(), cfg = settings({ seed: 5201 });
            const w = new World(assets.map, assets.species, cfg, 0, new Set());
            const renderer = new Renderer(document.createElement('canvas'), assets, cfg.seed);
            const size = 64, x = 178, y = 178;
            function layer() {
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = size;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.translate(size / 2 - x, size / 2 - y);
                return ctx;
            }
            const body = layer(), fruit = layer();
            renderer.ctx.drawImage = (image, sx, sy, sw, sh, dx, dy, dw, dh) => {
                if (sw !== dw || sh !== dh) throw Error('A meal resized the original pixels');
                (image === assets.scenery ? fruit : body).drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
            };
            const mask = ctx => ctx.getImageData(0, 0, size, size).data;
            function touches(a, b) {
                for (let i = 3; i < b.length; i += 4) {
                    if (!b[i]) continue;
                    for (let row = -1; row <= 1; row++)
                        for (let col = -1; col <= 1; col++)
                            if (a[i + 4 * (row * size + col)]) return true;
                }
                return false;
            }
            let checked = 0, carries = 0;
            const gaps = [];
            for (const s of assets.species.filter(s => bites[s.id])) for (const shiny of [false, true]) {
                const a = makeResident(1, s, 'land', { x, y }, w.rng, true, shiny);
                setState(a, 'eat', 2.4);
                const eat = assets.gestures[s.id]?.Eat;
                await Promise.all([assets.ready(s, shiny ? 'shiny' : 'walk'), assets.ready(s, shiny ? 'shinyIdle' : 'idle'),
                    eat && assets.prepare(shiny ? eat.shiny : eat.normal)]);
                for (const side of [-1, 1]) for (let kind = 0; kind < 4; kind++) for (const t of bites[s.id][1]) {
                    a.snack = { kind, tree: 1, slot: 0, origin: { x: x + side * 16, y: y - 10 } };
                    // Sample the moment immediately before this bite removes part of the fruit.
                    a.timeLeft = a.total - t + .015;
                    renderer.picking.clear();
                    body.clearRect(x - size / 2, y - size / 2, size, size);
                    fruit.clearRect(x - size / 2, y - size / 2, size, size);
                    renderer.resident(a, w, 0, t - .015);
                    if (!touches(mask(body), mask(fruit))) gaps.push([s.name, shiny, side, kind, t]);
                    checked++;
                }
                // Check this palette before its sheet leaves the image cache.
                // The gift draw covers shoulder occlusion and anchor rounding.
                const sheet = assets.get(s, shiny ? 'shiny' : 'walk').frame;
                a.snack = undefined;
                setState(a, 'walk', 9999);
                a.path = [{x: 188, y}];
                w.cozy.gifts = [{ owner: a.uid, carrying: true, kind: 0, x, y, left: 180 }];
                for (let dir = 0; dir < sheet.dirs; dir++) for (let f = 0; f < sheet.frames; f++) {
                    a.dir = dir;
                    a.gait = (f + .5) / .38;
                    a.prevGait = a.gait - .5;
                    w.cozy.gifts[0].kind = (f + dir) % 4;
                    renderer.picking.clear();
                    body.clearRect(x - size / 2, y - size / 2, size, size);
                    fruit.clearRect(x - size / 2, y - size / 2, size, size);
                    renderer.resident(a, w, 1, 2);
                    if (!touches(mask(body), mask(fruit))) gaps.push([s.name, shiny, dir, f]);
                    carries++;
                }
                w.cozy.gifts = [];
            }
            return { gaps, checked, carries };
        });
        assert.ok(result.checked > 3000);
        assert.deepEqual(result.gaps, []);
        assert.ok(result.carries > 3000);
        console.log('Verified body and berry contact at ' + result.checked + ' bite points and ' + result.carries + ' walking poses.');
    } finally {
        await page.close();
    }
}
