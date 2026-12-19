import assert from 'node:assert/strict';

export async function bankBrowser(browser, base) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 600 } });
    try {
        await page.route('**/bank-test', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
        await page.goto(base + '/bank-test');
        const samples = await page.evaluate(async () => {
            const { Assets } = await import('/modules/assets.js');
            const { Renderer } = await import('/modules/renderer.js');
            const { STEP, World } = await import('/modules/world.js');
            const { settings } = await import('/modules/settings.js');
            const { steppingStonePreview } = await import('/modules/preview.js');
            const { presentation } = await import('/modules/display.js');
            const { framedEdges } = await import('/modules/frame-edges.js');
            const assets = await Assets.load(), cfg = settings({ seed: 427, time: 'fixed', hour: 13, weather: 'clear' });
            const w = new World(assets.map, assets.species, cfg, 0, new Set());
            steppingStonePreview(w, 427, false);
            const [walker] = w.residents;
            await Promise.all(['walk', 'idle'].map(key => assets.ready(walker.species, key)));
            if (!walker.crossing) throw Error('Missing crossing');
            while (walker.crossing && w.time < 10) w.step(STEP, (w.time + STEP) * 1000);
            if (!w.nav.eastBank(walker)) throw Error('Missed the east bank');
            const renderer = new Renderer(document.createElement('canvas'), assets, cfg.seed);
            const edges = framedEdges(presentation(innerWidth, innerHeight, 1, 'fit', 'center'));
            if (!edges?.right) throw Error('Expected a forest margin on the right');
            renderer.draw(w, 0);
            // Hold the pose and test progressively closer walkable points right up to the trees.
            return [[484,196], [492,196], [492,268], [500,268], [508,268]].map(([x,y]) => {
                const p = w.nav.nearest({ x, y }, 'land');
                Object.assign(walker, p, { prev: { ...p } });
                const paint = frame => {
                    renderer.frameEdges = frame;
                    renderer.draw(w, 0);
                    return renderer.ctx.getImageData(448, p.y - 48, 64, 64).data;
                };
                const plain = paint(undefined), framed = paint(edges);
                return { x: p.x, y: p.y, opacity: renderer.portrait(walker)?.opacity, same: plain.every((v,i) => framed[i] === v) };
            });
        });
        for (const {x, y, opacity, same} of samples) {
            assert.equal(opacity, 1, `Walker at (${x}, ${y})`);
            assert.ok(same, `The frame changed the bank, resident or shadow at (${x}, ${y})`);
        }
        assert.ok(samples.at(-1).x >= 500);
    } finally {
        await page.close();
    }
}
