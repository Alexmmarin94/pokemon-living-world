// Fixed-time rendering of ordinary, full-frame sessions. The video timestamps
// carry simulation time, independent of how fast the encoder runs.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { once } from 'node:events';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
const [rootArg, output, plan] = process.argv.slice(2);
if (!rootArg || !output) throw Error('Provide the source checkout, output directory and optional JSON recording plan.');
const root = path.resolve(rootArg);
await fs.mkdir(output, { recursive: true });
const windows = plan ? JSON.parse(await fs.readFile(plan, 'utf8')) :
    [...['natural', 'ultra-chill', 'lively'].map(preset => ({ name: preset, seed: 67081, preset, segments: [[240, 300]] })),
        { name: 'natural-evening', seed: 67081, preset: 'natural', segments: [[1020, 300]] }];
const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'clearing-film-'));
const server = spawn('python3', ['scripts/serve.py', '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
let browser;
try {
    const [chunk] = await once(server.stdout, 'data');
    const base = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    const html = (await fs.readFile(path.join(root, 'dist/index.html'), 'utf8')).replace(/<script type="module"[^>]*><\/script>/g, '');
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1024, height: 600 }, deviceScaleFactor: 1 });
    await page.route('**/observation.html', route => route.fulfill({ contentType: 'text/html', body: html }));
    for (const job of windows) {
        const { name } = job;
        if (!/^[\w-]+$/.test(name)) throw Error('Invalid recording name.');
        await page.goto(base + '/observation.html');
        const result = await page.evaluate(async ({ preset, seed, segments }) => {
            const [{ Assets }, { World, STEP }, { Renderer }, { settings }] = await Promise.all([
                import('/modules/assets.js'), import('/modules/world.js'), import('/modules/renderer.js'), import('/modules/settings.js')
            ]);
            const assets = await Assets.load(), cfg = settings({ preset, seed });
            const w = new World(assets.map, assets.species, cfg, 0, new Set(assets.species.filter(s => assets.hasShiny(s)).map(s => s.id)), undefined, assets.rates);
            const worldCanvas = document.querySelector('#clearing');
            const r = new Renderer(worldCanvas, assets, seed);
            r.resize();
            const film = document.createElement('canvas');
            film.width = 1024; film.height = 600;
            const c = film.getContext('2d', { alpha: false });
            c.imageSmoothingEnabled = false;
            const fps = 15, bytes = [], photos = [], weather = new Set(), hours = [];
            let encoded = 0, frames = 0, failure;
            const encoder = new VideoEncoder({ output(chunk) {
                const head = new Uint8Array(12), view = new DataView(head.buffer);
                view.setUint32(0, chunk.byteLength, true);
                view.setBigUint64(4, BigInt(encoded++), true);
                const body = new Uint8Array(chunk.byteLength);
                chunk.copyTo(body); bytes.push(head, body);
            }, error(e) { failure = e.message; } });
            encoder.configure({ codec: 'vp8', width: 1024, height: 600, bitrate: 1200000, framerate: fps,
                latencyMode: 'realtime', hardwareAcceleration: 'prefer-software' });
            const advance = time => { while (w.time + STEP <= time + .0000001) w.step(STEP, (w.time + STEP) * 1000); };
            for (const [start, seconds] of segments) {
                advance(start);
                for (const a of w.residents) await assets.ready(a.species, a.shiny ? 'shiny' : 'walk');
                for (let i = 0; i < Math.round(seconds * fps); i++) {
                    const t = start + i / fps;
                    advance(t);
                    r.draw(w, (t - w.time) / STEP);
                    // Decode cold sheets before recording the frame that requested them.
                    if (assets.loading.size) {
                        await Promise.all(assets.loading.values());
                        r.draw(w, (t - w.time) / STEP);
                    }
                    c.drawImage(worldCanvas, 0, 0, film.width, film.height);
                    if (i === 0 || i === Math.floor(seconds * fps / 2) || i === Math.round(seconds * fps) - 1)
                        photos.push(film.toDataURL('image/webp', .94).split(',')[1]);
                    if (i % fps === 0) weather.add(w.env.weather);
                    if (i === 0 || i === Math.round(seconds * fps) - 1) hours.push(w.env.hour);
                    const f = new VideoFrame(film, { timestamp: Math.round(frames * 1e6 / fps) });
                    encoder.encode(f, { keyFrame: frames % (fps * 4) === 0 }); f.close(); frames++;
                    if (encoder.encodeQueueSize > 6) await encoder.flush();
                    if (failure) throw Error(failure);
                }
            }
            await encoder.flush(); encoder.close();
            if (encoded !== frames) throw Error('Encoder dropped recorded frames.');
            const header = new Uint8Array(32), h = new DataView(header.buffer);
            header.set([68,75,73,70]); h.setUint16(6, 32, true); header.set([86,80,56,48],8);
            h.setUint16(12,1024,true); h.setUint16(14,600,true); h.setUint32(16,fps,true);
            h.setUint32(20,1,true); h.setUint32(24,frames,true);
            const blob = new Blob([header,...bytes]);
            const data = await new Promise(resolve => {
                const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.readAsDataURL(blob);
            });
            return { data, photos, frames, weather: [...weather], hours };
        }, job);
        const temporary = path.join(scratch, name + '.ivf');
        await fs.writeFile(temporary, Buffer.from(result.data, 'base64'));
        execFileSync('ffmpeg', ['-v','error','-y','-i',temporary,'-c:v','copy',path.join(output,name + '.webm')]);
        for (const [i, image] of result.photos.entries())
            await fs.writeFile(path.join(output, name + '-' + i + '.webp'), Buffer.from(image, 'base64'));
        console.log(JSON.stringify({ ...job, frames: result.frames, weather: result.weather, hours: result.hours }));
    }
} finally {
    await browser?.close();
    server.kill();
    await fs.rm(scratch, { recursive: true, force: true });
}
