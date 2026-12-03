// Reproducible populated renders and draw-only timings; no normal-world storage.
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { webkit } from 'playwright';
const output = process.argv[2];
if (!output) throw Error('Provide a capture directory.');
await fs.mkdir(output, { recursive: true });
const server = spawn('python3', ['scripts/serve.py', '--port', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
let browser;
try {
    const [chunk] = await once(server.stdout, 'data');
    const base = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    browser = await webkit.launch();
    const page = await browser.newPage({ viewport: { width: 1024, height: 600 }, deviceScaleFactor: 1 });
    await page.route('**/capture.html', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body><main><canvas></canvas></main></body></html>' }));
    const results = [];
    for (const [name, hour, weather, season, wetness] of [
        ['day', 13, 'clear'], ['dusk', 18.25, 'clear'], ['night', 22, 'clear'], ['rain', 10, 'rain'],
        ['dawn', 6.5, 'clear', 'summer', .85], ['mist', 8, 'mist'], ['after-rain', 13, 'clear', 'summer', 1],
        ['spring', 13, 'clear', 'spring'], ['autumn', 13, 'clear', 'autumn'], ['winter', 13, 'clear', 'winter']
    ]) {
        await page.goto(base + '/capture.html');
        const result = await page.evaluate(async ({ name, hour, weather, season, wetness }) => {
            const [{ Assets }, { World, STEP }, { Renderer }, { settings }] = await Promise.all([
                import('/modules/assets.js'), import('/modules/world.js'), import('/modules/renderer.js'), import('/modules/settings.js')
            ]);
            const assets = await Assets.load();
            const cfg = settings({ seed: 5200, time: 'fixed', hour, weather });
            const w = new World(assets.map, assets.species, cfg, 1796299200000, new Set(assets.species.filter(s => assets.hasShiny(s)).map(s => s.id)));
            w.spawn('air', false, assets.species.find(s => s.id === 276), undefined, true);
            for (let i = 0; i < 20 / STEP; i++) w.step(STEP, 1796299200000 + i * STEP * 1000);
            if (season && w.env.season) w.env.season.preview = season;
            if (wetness !== undefined) w.env.wetness = wetness;
            for (const a of w.residents) for (const key of ['walk','idle','sleep','fly','swim','shiny','shinyIdle','shinyFly','shinySwim']) await assets.ready(a.species, key);
            const renderer = new Renderer(document.querySelector('canvas'), assets, cfg.seed);
            renderer.resize();
            for (let i = 0; i < 30; i++) renderer.draw(w, (i % 8) / 8);
            const samples = [];
            for (let i = 0; i < 300; i++) {
                const start = performance.now(); renderer.draw(w, (i % 8) / 8); samples.push(performance.now() - start);
            }
            renderer.draw(w, 0);
            samples.sort((a,b) => a-b);
            return { name, medianMs: samples[150], p95Ms: samples[285], residents: w.residents.map(a => ({ id: a.species.id, x: a.x, y:a.y, state:a.state })), memory: performance.memory?.usedJSHeapSize ?? null };
        }, { name, hour, weather, season, wetness });
        await page.screenshot({ path: path.join(output, name + '.png') });
        results.push(result);
    }
    await fs.writeFile(path.join(output, 'measurements.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(JSON.stringify(results.map(({name,medianMs,p95Ms,memory})=>({name,medianMs,p95Ms,memory}))));
} finally { await browser?.close(); server.kill(); }
