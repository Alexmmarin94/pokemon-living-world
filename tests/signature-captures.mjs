import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium, webkit } from 'playwright';

const [output, engine = 'chromium', ...args] = process.argv.slice(2);
if (!output || !['chromium', 'webkit'].includes(engine)) throw Error('Provide an output directory and browser.');
const compact = args.includes('--compact'), shiny = args.includes('--shiny');
const selection = args.filter(arg => !arg.startsWith('--'));
await fs.mkdir(output, { recursive: true });
const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'clearing-captures-'));
const server = spawn('python3', ['scripts/serve.py', '--port', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
let browser;
try {
    const [chunk] = await once(server.stdout, 'data');
    const base = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    browser = await (engine === 'webkit' ? webkit : chromium).launch();
    const page = await browser.newPage({ viewport: compact ? { width: 320, height: 568 } : { width: 1024, height: 600 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.route('**/signature-capture.html', route => route.fulfill({ contentType: 'text/html', body:
        '<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body><main><canvas></canvas></main></body></html>' }));
    const shots = ['P-01','P-02','P-03','P-04','P-05','P-06','P-07','P-08','P-09','P-11','P-12',
        'P-13','P-14','P-15','P-18','P-25','P-30','P-31','P-32','P-33','P-34','P-35',
        'P-36','P-37','P-38','P-39','P-40','P-41','P-42','P-43','P-44',
        'P-45','P-46','P-47','P-48','P-49','P-50','P-51','P-52','P-53',
        'G-02','G-13','G-19','G-24','campfire','gyarados','orchard-day','orchard-night'];
    const results = [];
    for (const name of shots.filter(id => !selection.length || selection.includes(id))) {
        const dark = ['P-03','P-25','P-51','P-53','G-19','campfire','orchard-night'].includes(name);
        const isStill = name.startsWith('orchard');
        const fps = name === 'campfire' ? 4 : 6;
        await page.goto(base + '/signature-capture.html');
        const result = await page.evaluate(async ({ name, dark, isStill, fps, shiny }) => {
            const [{ Assets }, { World, STEP }, { Renderer }, { settings }, { signaturePreview }, { previewResident }] = await Promise.all([
                import('/modules/assets.js'), import('/modules/world.js'), import('/modules/renderer.js'), import('/modules/settings.js'),
                import('/modules/signature-preview.js'), import('/modules/cozy-preview.js')
            ]);
            const assets = await Assets.load(), stamp = 1796299200000;
            const cfg = settings({ seed: 5200, time: 'fixed', hour: dark ? 22 : 14, weather: 'clear', shinyChance: shiny ? 1 : 0 });
            const w = new World(assets.map, assets.species, cfg, stamp, new Set(assets.species.map(s => s.id)));
            if (name === 'gyarados') {
                w.residents.length = 0;
                previewResident(w, 25, 280, 161, 'land');
                previewResident(w, 258, 420, 174, 'water');
                previewResident(w, 129, 390, 192, 'water');
                previewResident(w, 118, 380, 149, 'water');
                if (w.invite(130, 'water') !== 'preparing') throw Error('Gyarados fixture could not be queued.');
            } else if (isStill) {
                w.residents.length = 0;
                previewResident(w, 25, 68, 204, 'land');
                previewResident(w, 133, 220, 280, 'land');
                previewResident(w, 417, 263, 286, 'land');
                previewResident(w, 129, 387, 153, 'water');
                [.89, 1, .41, .70].forEach((value, i) => { w.env.orchard.growth[i] = value; });
            } else {
                const id = name === 'campfire' ? 'G-23' : name;
                signaturePreview(w, 'signature-pair', new URLSearchParams({ scene: id }));
                if (!w.cozy.scene) throw Error('Signature fixture could not begin: ' + id);
                if (name === 'campfire') previewResident(w, 744, 276, 180, 'land');
            }
            const residents = w.residents.map(a => a.species);
            if (name === 'gyarados') residents.push(assets.species.find(s => s.id === 130));
            for (const s of residents) {
                for (const key of Object.keys(assets.pack[s.art])) await assets.ready(s, key);
                for (const [key, clip] of Object.entries(assets.gestures[s.id] ?? {})) {
                    for (const shiny of [false, true]) {
                        const dir = clip.directions[0];
                        assets.gesture(s, key, shiny, dir);
                        for (let i = 0; i < 50 && !assets.gesture(s, key, shiny, dir); i++) await new Promise(r => setTimeout(r, 10));
                        const drawing = assets.gesture(s, key, shiny, dir);
                        if (!drawing || drawing.frame.file !== (shiny ? clip.shiny : clip.normal).file)
                            throw Error('Gesture failed to decode: ' + s.id + '/' + key);
                        if (key === 'Sit' && assets.gesture(s, key, shiny, 0)) throw Error('Sit appeared in the wrong direction.');
                    }
                }
            }
            w.env.season.preview = 'summer';
            const canvas = document.querySelector('canvas'), renderer = new Renderer(canvas, assets, cfg.seed);
            renderer.resize();
            const images = [], roles = new Set(), states = new Set(), stageFrames = {};
            const cast = w.residents.map(a => ({ actor: a, x:a.x, y:a.y, movement:0 }));
            const stage = (key, frame) => { states.add(key); stageFrames[key] ??= frame; };
            let wasActive = false, finish;
            const fullFire = { samples: 0, visible: 0 };
            const intervals = isStill ? 1 : (name === 'campfire' ? 85 : 38) * fps;
            for (let frame = 0; frame < intervals; frame++) {
                const t = frame / fps;
                while (w.time + STEP <= t) w.step(STEP, stamp + w.time * 1000);
                if (w.specials.active || w.cozy.scene?.cue >= 0) wasActive = true;
                for (const p of cast) p.movement = Math.max(p.movement,Math.hypot(p.actor.x-p.x,p.actor.y-p.y));
                for (const a of w.residents) {
                    if (a.gesture && a.age - a.gesture.started < a.gesture.duration &&
                        assets.gesture(a.species,a.gesture.key,a.shiny,a.dir))
                        roles.add(a.species.id + '/' + a.gesture.key + '/' + a.dir);
                }
                if (['G-02','G-24','P-01'].includes(name)) {
                    const gift=w.cozy.scene?.gift;
                    if (gift && w.cozy.gifts.includes(gift))
                        stage(gift.carrying ? 'carry' : 'offered',frame);
                    if (w.cozy.scene?.offer && cast.some(p=>p.actor.uid===w.cozy.scene.offer.eater && p.actor.state==='eat'
                        && p.actor.snack?.origin?.x===gift?.x && p.actor.snack?.origin?.y===gift?.y)) stage('accepted',frame);
                }
                if (name === 'campfire') {
                    const f = w.cozy.event?.fire;
                    if (f?.kindled > 0 && f.warmth < .99 && w.cozy.scene) stage('kindle',frame);
                    if (f?.warmth === 1 && w.cozy.scene) stage('rest',frame);
                    if (f?.warmth > 0 && !w.cozy.scene) stage('embers',frame);
                } else if (name === 'gyarados') {
                    if (w.specials.arrival?.age >= 1.5) stage('warning',frame);
                    if (w.specials.arrival) for (const r of w.specials.arrival.retreats.values())
                        if (r.actor.y >= 232 && r.actor.y < 240 && r.actor.depth <= .6) stage('channel-refuge',frame);
                    if (w.specials.active?.age >= 5.5) stage('emergence',frame);
                }
                if (name === 'gyarados' && states.has('emergence') && !w.specials.busy) stage('recovery',frame);
                const playing = name === 'gyarados' ? w.specials.busy : name === 'campfire' ? w.cozy.event?.id === 'C-E06' : w.cozy.scene?.id === name;
                if (wasActive && !playing) finish ??= t;
                renderer.draw(w, 1);
                if (name === 'campfire' && w.cozy.event?.fire?.warmth === 1 && w.cozy.scene) {
                    const {x,y} = w.cozy.event.origin;
                    const pixels = renderer.ctx.getImageData(x-3,y-7,7,9).data;
                    let warm = 0;
                    for(let i=0;i<pixels.length;i+=4)
                        if (pixels[i]>190 && pixels[i+1]>115 && pixels[i]-pixels[i+2]>45) warm++;
                    fullFire.samples++;
                    if (warm>=5) fullFire.visible++;
                }
                images.push(canvas.toDataURL().split(',')[1]);
                if (finish !== undefined && t - finish >= 2.5) break;
            }
            return { name, width: canvas.width, height: canvas.height, frames: images.length, roles: [...roles], states: [...states], stageFrames, fullFire, cast:cast.map(a=>[a.actor.species.id,Math.round(a.movement)]),
                completed: isStill || (name === 'gyarados' ? states.has('recovery') : w.cozy.completed.has(name === 'campfire' ? 'C-E06' : name)), images };
        }, { name, dark, fps, isStill, shiny });
        const { images, ...report } = result;
        assert.ok(report.completed, name);
        assert.equal(report.width, 512);
        assert.equal(report.height, 300);
        if (name === 'campfire') {
            assert.deepEqual(report.states, ['kindle','rest','embers']);
            assert.ok(report.fullFire.samples>16 && report.fullFire.visible/report.fullFire.samples >= .8,
                'Fire core during rest: '+JSON.stringify(report.fullFire));
            assert.ok(report.roles.some(r => r.endsWith('/Sit/4')));
        }
        if (name === 'gyarados') assert.deepEqual(new Set(report.states), new Set(['warning','channel-refuge','emergence','recovery']));
        if (['G-02','G-24','P-01'].includes(name)) {
            assert.deepEqual(report.states,['carry','offered','accepted']);
            assert.ok(report.stageFrames.accepted-report.stageFrames.offered >= 3*fps);
        }
        if (name === 'P-12') for (const key of ['Trip','Wake','Pose']) assert.ok(report.roles.some(r=>r.startsWith('393/'+key+'/')),key);
        if (['P-15','P-30','P-31','P-44'].includes(name)) assert.ok(report.cast.filter(c=>c[1]>=8).length>=2,name+' visible swim legs');
        const first = isStill ? 0 : Math.min(images.length - 1, name === 'campfire' ? report.stageFrames.rest + fps * 5 :
            name === 'gyarados' ? report.stageFrames.emergence : 22);
        if (name === 'campfire' || name === 'gyarados') {
            for (const [phase, frame] of Object.entries(report.stageFrames)) {
                const delay = phase === 'rest' ? fps * 5 :
                    phase === 'embers' || phase === 'kindle' ? fps*2 : 0;
                const pixels = images[Math.min(frame+delay, images.length-1)];
                await page.evaluate(async data => {
                    const image = new Image();
                    image.src='data:image/png;base64,'+data;
                    await image.decode();
                    document.querySelector('canvas').getContext('2d').drawImage(image,0,0);
                },pixels);
                await page.locator('canvas').screenshot({path:path.join(output,name+'-'+phase+'.png')});
            }
        }
        await fs.writeFile(path.join(output, name + '.png'), Buffer.from(images[first], 'base64'));
        if (!isStill) {
            for (const [i, image] of images.entries())
                await fs.writeFile(path.join(folder, 'frame-' + String(i).padStart(3, '0') + '.png'), Buffer.from(image, 'base64'));
            execFileSync('ffmpeg', ['-v', 'error', '-threads', '1', '-filter_complex_threads', '1',
                '-framerate', String(fps), '-i', path.join(folder, 'frame-%03d.png'), '-frames:v', String(images.length),
                '-filter_complex', '[0:v]split[a][b];[a]palettegen=stats_mode=diff:max_colors=104[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
                '-loop', '0', '-y', path.join(output, name + '.gif')]);
            for (const file of await fs.readdir(folder)) await fs.unlink(path.join(folder, file));
        }
        results.push(report);
        console.log(name, report.frames, report.roles.join(', '), report.states.join(', '));
    }
    if (!selection.length || selection.includes('readme')) {
        // Exercise the viewer and wallpaper entry points for the README.
        // Virtual foreground time gives the meeting a repeatable frame.
        await page.clock.install({time:new Date('2026-12-03T12:00:00Z')});
        for (const [image, query, advance] of [
            ['encounter','preview=encounter&time=13&weather=clear&controls=0',7600],
            ['night','wallpaper=1&controls=0&density=0&time=22:30&weather=clear&seed=13',600],
            ['rain','wallpaper=1&controls=0&density=0&time=9&weather=rain&seed=13',1200],
            ['runner','preview=legendary-run&species=244&controls=0&time=13&weather=clear&seed=5200',4500]
        ]) {
            await page.goto(base+'/?'+query);
            const scene=page.locator('#clearing[data-ready=true]');
            await scene.waitFor();
            await page.clock.runFor(advance);
            await scene.screenshot({path:path.join(output,image+'.png')});
        }
    }
    await fs.writeFile(path.join(output, 'checks.json'), JSON.stringify(results, null, 2) + '\n');
    assert.deepEqual(errors, []);
} finally {
    await browser?.close();
    server.kill();
    await fs.rm(folder, { recursive: true, force: true });
}
