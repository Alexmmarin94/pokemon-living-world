import assert from 'node:assert/strict';

export async function passingBrowser(browser, base) {
    const page = await browser.newPage();
    try {
        await page.route('**/passing-test', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
        await page.goto(base + '/passing-test');
        const result = await page.evaluate(async () => {
            const { Assets } = await import('/modules/assets.js');
            const { Renderer } = await import('/modules/renderer.js');
            const { STEP, World } = await import('/modules/world.js');
            const { settings } = await import('/modules/settings.js');
            const { passingPreview } = await import('/modules/preview.js');
            const { setState } = await import('/modules/behaviour.js');
            const { startPose } = await import('/modules/quiet-poses.js');
            const assets = await Assets.load(), cfg = settings({ seed: 5256, density: 0, events: 0 });
            const w = new World(assets.map, assets.species, cfg, 0, new Set());
            passingPreview(w);
            const [walker, sleeper] = w.residents;
            await Promise.all(['walk', 'idle', 'shiny', 'shinyIdle'].map(key => assets.ready(walker.species, key)));
            await assets.ready(sleeper.species, 'sleep');
            const renderer = new Renderer(document.createElement('canvas'), assets, cfg.seed);
            // Compare only the two actual sprite draws, excluding shadows and effects.
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 96;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.translate(48 - sleeper.x, 48 - sleeper.y);
            let frameX, file;
            renderer.ctx.drawImage = (image, sx, ...args) => {
                frameX = sx;
                file = image.src.split('/').pop();
                ctx.drawImage(image, sx, ...args);
            };
            function pixels(a, f, t) {
                frameX = undefined;
                renderer.picking.clear();
                ctx.clearRect(sleeper.x - 48, sleeper.y - 48, 96, 96);
                renderer.resident(a, w, f, t);
                if (frameX === undefined) throw Error('Missing resident');
                return ctx.getImageData(0, 0, 96, 96).data;
            }
            let peak = 0;
            for (let i = 0; walker.path.length && i < 200; i++) {
                w.step(STEP, (w.time + STEP) * 1000);
                for (const f of [0, .5]) {
                    const a = pixels(walker, f, w.time), b = pixels(sleeper, f, w.time);
                    let overlap = 0;
                    for (let j = 3; j < a.length; j += 4) if (a[j] && b[j]) overlap++;
                    peak = Math.max(peak, overlap);
                }
            }
            if (walker.x !== 212 || sleeper.state !== 'sleep') throw Error('Interrupted crossing');
            // Sample a complete idle loop in every direction and both palettes.
            walker.x = walker.prev.x = sleeper.x;
            setState(walker, 'idle', 50);
            walker.phase = 0;
            for (const shiny of [false, true]) {
                walker.shiny = shiny;
                for (let dir = 0; dir < 8; dir++) {
                    walker.dir = dir;
                    for (let i = 0; i < 53; i++) {
                        pixels(walker, 0, i / 8);
                        if (frameX !== 0) throw Error('Pikachu used a jumping frame while idle');
                    }
                }
                if (!startPose(walker, 10, 2)) throw Error('Missing yawn');
                for (let i = 0; i < 16; i++) {
                    const px = pixels(walker, 0, 10 + i / 8);
                    const bottom = Math.floor(px.findLastIndex((v, j) => j % 4 === 3 && v) / (96 * 4));
                    if (bottom !== 48 || frameX !== 0) throw Error('Ungrounded yawn at ' + i);
                }
                walker.quietPose = undefined;
                walker.idleSince = walker.age;
                const sit = assets.gestures[25].Sit[shiny ? 'shiny' : 'normal'];
                await assets.prepare(sit);
                const poses = new Set();
                for (let i = 0; i < 64; i++) {
                    walker.age = walker.idleSince + i / 8;
                    const px = pixels(walker, 0, walker.age);
                    if (!file.includes('signature-sit')) continue;
                    poses.add(frameX);
                    const bottom = Math.floor(px.findLastIndex((v, j) => j % 4 === 3 && v) / (96 * 4));
                    if (bottom !== 48) throw Error('Pikachu floated during a sitting transition');
                }
                if (poses.size !== 3) throw Error('Pikachu never settled into a full sitting pose');
            }
            const worm = { ...walker, species: assets.species.find(s => s.id === 265) };
            for (const shiny of [false, true]) {
                worm.shiny = shiny;
                await assets.ready(worm.species, shiny ? 'shinyIdle' : 'idle');
                for (let i = 0; i < 90; i++) {
                    worm.age = worm.idleSince + i / 8;
                    pixels(worm, 0, worm.age);
                    if (!file.startsWith('265-') || frameX !== 0) throw Error('Wurmple held an arched frame');
                }
            }
            const sloth = { ...walker, species: assets.species.find(s => s.id === 287) };
            const pack = assets.pack[sloth.species.art];
            for (const shiny of [false, true]) {
                sloth.shiny = shiny;
                const walk = shiny ? 'shiny' : 'walk', idle = shiny ? 'shinyIdle' : 'idle';
                await Promise.all([walk, idle].map(key => assets.ready(sloth.species, key)));
                for (let dir = 0; dir < 8; dir++) {
                    sloth.dir = dir;
                    const steps = new Set();
                    for (let i = 0; i < 30; i++) {
                        const walking = i < 28, moving = walking || i === 28;
                        setState(sloth, moving ? 'walk' : 'idle', 50);
                        sloth.path = moving ? [{ x: 210, y: 170 }] : [];
                        sloth.prevGait = i / 4;
                        sloth.gait = sloth.prevGait + (walking ? .25 : 0);
                        const px = pixels(sloth, 1, i / 8);
                        const bottom = Math.floor(px.findLastIndex((v, j) => j % 4 === 3 && v) / (96 * 4));
                        if (bottom !== 48) throw Error('Slakoth lost contact with the ground in direction ' + dir);
                        const sheet = pack[walking || dir % 2 ? walk : idle];
                        if (!sheet.file.endsWith('/' + file)) throw Error('Unexpected Slakoth sheet ' + file);
                        const frame = frameX / sheet.w;
                        if (walking) steps.add(frame);
                        else if (frame !== (dir % 2 ? 3 : 1)) throw Error('Slakoth stopped mid-reach');
                    }
                    if (dir % 2 ? steps.size !== 2 || !steps.has(0) || !steps.has(3) : steps.size !== 4)
                        throw Error('Unexpected Slakoth stride in direction ' + dir);
                }
            }
            return { peak };
        });
        assert.ok(result.peak <= 2, 'Only the outermost tail pixels may brush past sleeping Eevee');
    } finally {
        await page.close();
    }
}
