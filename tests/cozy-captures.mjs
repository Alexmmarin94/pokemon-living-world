import { once } from 'node:events';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { webkit, chromium } from 'playwright';

const [output, root = process.cwd(), mode = 'current', engine = 'webkit'] = process.argv.slice(2);
if (!output || !['chromium', 'webkit'].includes(engine)) throw Error('Provide an output directory and browser.');
await fs.mkdir(output, { recursive: true });
const server = spawn('python3', ['scripts/serve.py', '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
let browser;
try {
    const [chunk] = await once(server.stdout, 'data');
    const base = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    browser = await (engine === 'webkit' ? webkit : chromium).launch();
    const page = await browser.newPage({ viewport: { width: 1024, height: 600 }, deviceScaleFactor: 1 });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/capture.html', route => route.fulfill({ contentType: 'text/html', body:
        '<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body><main><canvas></canvas></main></body></html>' }));
    const results = [];
    for (const [name, hour, weather, season, wetness] of [
        ['day', 13, 'clear', 'summer', 0], ['dusk', 18.5, 'clear', 'summer', .68],
        ['night', 22, 'clear', 'summer', 0], ['rain', 10, 'rain', 'summer', .92],
        ['spring', 6.9, 'clear', 'spring', .24], ['autumn', 14, 'breeze', 'autumn', 0],
        ['winter', 7.3, 'overcast', 'winter', .15]
    ]) {
        await page.goto(base + '/capture.html');
        const result = await page.evaluate(async ({ name, hour, weather, season, wetness }) => {
            const [{ Assets }, { World }, { Renderer }, { settings }] = await Promise.all([
                import('/modules/assets.js'), import('/modules/world.js'), import('/modules/renderer.js'), import('/modules/settings.js')
            ]);
            const a = await Assets.load(), w = new World(a.map, a.species, settings({ seed: 5200, time: 'fixed', hour, weather }), 1796299200000,
                new Set(a.species.map(s => s.id))), renderer = new Renderer(document.querySelector('canvas'), a, 5200);
            w.residents.length = 0;
            w.env.season.preview = season;
            w.env.wetness = wetness;
            w.env.animationTime = w.time = 12.5;
            for (const [id, lane, x, y] of [[25, 'land', 223, 175], [133, 'land', 274, 177], [129, 'water', 371, 151], [258, 'water', 411, 175]]) {
                const b = w.spawn(lane, true, a.species.find(s => s.id === id));
                Object.assign(b, { x, y, age: 12, phase: 1, dir: 0, swimDir: 2, prev: { x, y }, state: 'idle', path: [], shiny: false });
                for (const key of ['walk', 'idle', 'swim']) await a.ready(b.species, key);
            }
            renderer.resize();
            for (let i = 0; i < 30; i++) renderer.draw(w, i % 8 / 8);
            const samples = [];
            for (let i = 0; i < 300; i++) {
                const start = performance.now();
                renderer.draw(w, i % 8 / 8);
                samples.push(performance.now() - start);
            }
            samples.sort((a, b) => a - b);
            renderer.draw(w, 0);
            return { name, median: samples[150], p95: samples[285],
                residents: w.residents.map(({ species, x, y, state }) => [species.id, x, y, state]) };
        }, { name, hour, weather, season, wetness });
        results.push(result);
        await page.screenshot({ path: path.join(output, name + '.png') });
    }
    await fs.writeFile(path.join(output, 'measurements.json'), JSON.stringify(results, null, 2) + '\n');

    if (mode === 'current') {
        // All 150 palettes are decoded by the production asset manager.
        await page.goto(base + '/capture.html');
        const inventory = await page.evaluate(async () => {
            const { Assets } = await import('/modules/assets.js');
            const a = await Assets.load();
            let count = 0;
            for (const s of a.species) {
                for (const k of Object.keys(a.pack[s.art])) {
                    await a.ready(s, k);
                    const drawing = a.get(s, k);
                    if (!drawing || drawing.frame.file !== a.pack[s.art][k].file) throw Error(s.name + ' ' + k);
                    count++;
                }
            }
            return count;
        });
        assert.ok(inventory >= 900);
        for (const id of [144, 145, 146]) for (const direction of ['east', 'west']) for (const shiny of [0, 1]) {
            await page.goto(base + '/capture.html');
            await page.evaluate(async ({ id, direction, shiny }) => {
                const [{ Assets }, { World }, { Renderer }, { settings }, { previewResident }] = await Promise.all([
                    import('/modules/assets.js'), import('/modules/world.js'), import('/modules/renderer.js'), import('/modules/settings.js'), import('/modules/cozy-preview.js')
                ]);
                const assets = await Assets.load(), cfg = settings({ seed: 5200, time: 'fixed', hour: 18.5, weather: 'clear', shinyChance: shiny });
                const w = new World(assets.map, assets.species, cfg, 1796299200000, new Set(assets.species.map(s => s.id)));
                w.residents.length = 0;
                previewResident(w, 25, 222, 169, 'land');
                previewResident(w, 133, 264, 177, 'land');
                previewResident(w, 270, 384, 169, 'water');
                const bird = assets.species.find(s => s.id === id);
                if (!w.specials.start(w, id, false, false, direction === 'west')) throw Error('Flight request rejected');
                for (const s of [bird, ...w.residents.map(a => a.species)]) {
                    for (const key of ['fly', 'shinyFly', 'walk', 'idle', 'shiny', 'shinyIdle', 'swim', 'shinySwim'])
                        await assets.ready(s, key);
                }
                const r = new Renderer(document.querySelector('canvas'), assets, cfg.seed);
                r.resize();
                window.capture = { w, r };
            }, { id, direction, shiny });
            const images = engine === 'webkit' && !shiny ? 26 : 1;
            for (let i = 0; i < images; i++) {
                const t = images === 1 ? 5.25 : i * .5;
                const actual = await page.evaluate(t => {
                    const { w, r } = window.capture;
                    while (w.time < t) w.step(.125, 1796299200000 + w.time * 1000);
                    r.draw(w, 0);
                    return w.specials.active?.actor.shiny;
                }, t);
                if (images === 1) assert.equal(actual, !!shiny);
                await page.screenshot({ path: path.join(output, `bird-${id}-${direction}-${shiny}-${String(i).padStart(2, '0')}.png`) });
            }
        }
        const scenes = [
            ...Array.from({ length: 15 }, (_, i) => [`C-P${String(i + 1).padStart(2, '0')}`, 'cozy', 0]),
            ...Array.from({ length: 6 }, (_, i) => [`C-E${String(i + 1).padStart(2, '0')}`, 'cozy-event', 0]),
            ['lotad', 'cozy-species', 270], ['altaria', 'cozy-species', 334],
            ['gift', 'cozy-species', 417], ['entei-trail', 'legendary-run', 244]
        ];
        for (const [scene, preview, species] of scenes) {
            const hour = ['C-P01','C-P06','C-E02','C-E04'].includes(scene) ? 22 : 14;
            // Smoke the viewer entry points, then capture deterministic points in the actual activity.
            await page.goto(base + `/?preview=${preview}&scene=${scene}&time=${hour}&weather=clear&seed=5200&species=${species}`);
            await page.locator('canvas[data-ready="true"]').waitFor();
            if (engine !== 'webkit') continue;
            const recordings = ['C-P01','C-P02','C-P06','C-E02','C-E06','lotad','altaria','gift','entei-trail'];
            await page.goto(base + '/capture.html');
            await page.evaluate(async ({ scene, preview, species, hour }) => {
                const [{ Assets }, { World }, { Renderer }, { settings }, { cozyPreview, previewResident }] = await Promise.all([
                    import('/modules/assets.js'), import('/modules/world.js'), import('/modules/renderer.js'), import('/modules/settings.js'), import('/modules/cozy-preview.js')
                ]);
                const assets = await Assets.load(), cfg = settings({ seed: 5200, time: 'fixed', hour, weather: 'clear' });
                const w = new World(assets.map, assets.species, cfg, 1796299200000, new Set(assets.species.map(s => s.id)));
                if (preview === 'legendary-run') {
                    w.residents.length = 0;
                    previewResident(w, 25, 176, 120, 'land');
                    w.specials.start(w, species, false, false);
                } else cozyPreview(w, preview, new URLSearchParams({ scene, species }));
                const keys = ['walk', 'idle', 'fly', 'swim', 'sleep', 'dance'];
                const residents = w.residents.map(a => a.species);
                if (preview === 'legendary-run') residents.push(assets.species.find(s => s.id === species));
                for (const a of residents) for (const key of keys) await assets.ready(a, key);
                const r = new Renderer(document.querySelector('canvas'), assets, cfg.seed);
                r.resize();
                window.capture = { w, r };
            }, { scene, preview, species, hour });
            const images = recordings.includes(scene) ? 21 : 1;
            for (let i = 0; i < images; i++) {
                const start = scene === 'entei-trail' ? .5 : scene === 'altaria' ? 3.5 : 2;
                const actual = await page.evaluate(({ t, single }) => {
                    const { w, r } = window.capture;
                    while (w.time < t || single && w.time < 17 && w.cozy.scene?.cue === -1) w.step(.125, 1796299200000 + w.time * 1000);
                    r.draw(w, 0);
                    return [w.cozy.scene?.id ?? null, w.cozy.event?.id ?? null];
                }, { t: images === 1 ? 7 : start + i * .5, single: images === 1 });
                if (images === 1) assert.ok(actual.includes(scene), scene);
                await page.screenshot({ path: path.join(output, images === 1 ? scene + '.png' : `clip-${scene}-${String(i).padStart(2, '0')}.png`) });
            }
        }
        assert.deepEqual(errors, []);
        console.log('Decoded ' + inventory + ' sprite sheets and rendered the cozy and legendary previews.');
    }
    console.log(JSON.stringify(results.map(({ name, median, p95 }) => ({ name, median, p95 }))));
} finally {
    await browser?.close();
    server.kill();
}
