// Exercise the shipped application. Pass a v1.5.0 standalone HTML path to capture the old framing too.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';

const [engine = 'chromium', destination, reference] = process.argv.slice(2);
if (!['chromium', 'webkit'].includes(engine)) throw Error('Choose chromium or webkit.');
const root = fileURLToPath(new URL('../', import.meta.url));
const output = destination ?? await fs.mkdtemp(path.join(os.tmpdir(), 'clearing-display-'));
await fs.mkdir(output, { recursive: true });
const staging = await fs.mkdtemp(path.join(os.tmpdir(), 'clearing-frames-'));
const server = spawn('python3', ['scripts/serve.py', '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
let browser;
const errors = [], report = { engine, geometry: [], cameraChanges: 0 };
const waitFrames = frame => frame.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
const ready = frame => frame.locator('#clearing[data-ready="true"]').waitFor();
const openQuick = async page => {
    if (!await page.locator('#quick[open]').count()) await page.locator('#quick-trigger').click();
    await page.locator('#quick[open]').waitFor();
};
const closeQuick = async page => {
    await page.locator('#q-close').click();
    await page.locator('#quick[open]').waitFor({ state: 'hidden' });
};
const shot = (page, name) => page.screenshot({ path: path.join(output, name + '.png'), scale: 'css' });
const layout = async page => page.locator('#clearing').evaluate(canvas => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const gear = document.querySelector('#quick-trigger').getBoundingClientRect();
    return { left, top, width, height, dpr: devicePixelRatio,
        frameHidden: document.querySelector('#forest-frame').hidden,
        buffer: [canvas.width, canvas.height], gear: [gear.x, gear.y, gear.width, gear.height] };
});
async function chooseView(page, mode, anchor = 'center', zoom = 1) {
    await openQuick(page);
    await page.locator('#q-view').selectOption(mode);
    if (mode === 'zoom') {
        await page.locator('#q-zoom').evaluate((slider, percent) => {
            slider.value = String(percent);
            slider.dispatchEvent(new Event('input', { bubbles: true }));
        }, Math.round(zoom * 100));
    }
    if ((mode === 'fill' || mode === 'zoom') && await page.locator('#q-anchor').isVisible())
        await page.locator('#q-anchor').selectOption(anchor);
    await closeQuick(page);
    await waitFrames(page);
}
function checkGeometry(r, width, height, mode, anchor = 'center', zoom = 1) {
    const fit = Math.min(width / 512, height / 300);
    const cover = Math.max(width / 512, height / 300);
    const whole = Math.floor(fit * r.dpr);
    const px = 1 / r.dpr + .025;
    const near = (a, b) => assert.ok(Math.abs(a - b) <= px, `${mode} ${width}×${height} DPR ${r.dpr}: expected ${a} within ${px} of ${b}`);
    const scale = mode === 'zoom' ? fit * zoom : mode === 'fill' ? cover : mode === 'integer' && whole >= 1 ? whole / r.dpr : fit;
    if (mode === 'adapt') {
        near(r.width, Math.min(width, 512 * fit * 1.07));
        near(r.height, Math.min(height, 300 * fit * 1.07));
    } else {
        near(r.width, 512 * scale);
        near(r.height, 300 * scale);
    }
    if (mode !== 'fill' || anchor === 'center') {
        near(r.left, (width - r.width) / 2);
        near(r.top, (height - r.height) / 2);
    } else {
        assert.ok(r.left <= px && r.left + r.width >= width - px);
        assert.ok(r.top <= px && r.top + r.height >= height - px);
    }
    const largestMargin = Math.max(width-r.width, height-r.height)/2;
    if (largestMargin >= 2) assert.equal(r.frameHidden,false,'The surplus space has a visible frame');
    if (largestMargin < .1) assert.equal(r.frameHidden,true,'An edge-to-edge scene has no overlay');
    assert.deepEqual(r.buffer, [512, 300]);
    const [x,y,w,h] = r.gear;
    assert.ok(x >= 0 && y >= 0 && x + w <= width + 1 && y + h <= height + 1);
    assert.ok(w >= 44 && h >= 44);
}
// Sample the rendered portrait border and its foreground overlay at noon.
async function checkWoodlandFrame(page) {
    const samples = await page.locator('#forest-frame').evaluate(frame => {
        const map = document.querySelector('#clearing').getBoundingClientRect();
        const bounds = frame.getBoundingClientRect();
        const context = frame.getContext('2d');
        function pixel(x, y) {
            const screenX = map.left + x * map.width / 512;
            const screenY = map.top + y * map.height / 300;
            const col = Math.floor((screenX - bounds.left) * frame.width / bounds.width);
            const row = Math.floor((screenY - bounds.top) * frame.height / bounds.height);
            return Array.from(context.getImageData(col, row, 1, 1).data);
        }
        return {
            paths: [[pixel(224, -3), pixel(197, -3)], [pixel(128, 303), pixel(101, 303)]],
            streams: [[pixel(368, -3), pixel(339, -3)], [pixel(400, 303), pixel(372, 303)]],
            distant: [[pixel(224, -68), pixel(368, -68)], [pixel(128, 368), pixel(400, 368)]],
            edges: [pixel(260, 2), pixel(260, 297)],
            centers: [pixel(260, 24), pixel(290, 160), pixel(1, 150)]
        };
    });
    for (const [sand, neighbor] of samples.paths) {
        assert.ok(sand[0] - neighbor[0] >= 5, 'A short muted sandy opening lines up with the path');
        assert.equal(sand[3], 255);
    }
    for (const [water, neighbor] of samples.streams) {
        assert.ok(water[2] - neighbor[2] >= 5, 'A short reflection lines up with the stream');
        assert.equal(water[3], 255);
    }
    for (const [road, stream] of samples.distant) {
        assert.ok([...road,...stream].every((v,i) => i % 4 === 3 || v < 130), 'Beyond the openings the forest stays dark');
        assert.ok(road.slice(0,3).every((v,i) => Math.abs(v - stream[i]) < 12), 'Road and water both fade into the matte');
    }
    assert.ok(samples.edges.every(p => p[3] > 30 && p[3] < 255), 'The top and bottom seams are feathered');
    assert.ok(samples.centers.every(p => p[3] === 0), 'The interior and unframed sides keep their original art');
}
async function contrast(page, foreground, property, background, minimum) {
    const ratio = await page.evaluate(([selector,property,behind]) => {
        function luminance(css) {
            const values = css.match(/[0-9.]+/g).slice(0,3).map(n => Number(n) / 255)
                .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
            return .2126 * values[0] + .7152 * values[1] + .0722 * values[2];
        }
        const fg = luminance(getComputedStyle(document.querySelector(selector))[property]);
        const bg = luminance(getComputedStyle(document.querySelector(behind)).backgroundColor);
        return (Math.max(fg,bg) + .05) / (Math.min(fg,bg) + .05);
    }, [foreground, property, background]);
    assert.ok(ratio >= minimum, foreground + ' contrast ' + ratio.toFixed(2));
    return Number(ratio.toFixed(2));
}
async function trackWorld(page, advanceClock = false) {
    await page.evaluate(async () => {
        const { World } = await import('/modules/world.js');
        const step = World.prototype.step, react = World.prototype.react;
        World.prototype.step = function(...args) {
            window.observedWorld = this;
            return step.apply(this, args);
        };
        window.taps = [];
        World.prototype.react = function(p, ...args) {
            window.taps.push({ ...p });
            return react.call(this, p, ...args);
        };
    });
    if (advanceClock) await page.clock.runFor(250);
    await page.waitForFunction(() => !!window.observedWorld);
}
async function tapMapping(page, size, mode, anchor, zoom) {
    await chooseView(page, mode, anchor, zoom);
    const r = await layout(page);
    const left = Math.max(0, r.left), top = Math.max(0, r.top);
    const width = Math.min(size.width, r.left + r.width) - left;
    const height = Math.min(size.height, r.top + r.height) - top;
    const samples = [[.2,.25],[.5,.5],[.93,.91]];
    await page.evaluate(() => { window.taps.length = 0; });
    for (const [u, v] of samples) {
        const x = Math.round(left + width * u), y = Math.round(top + height * v);
        await page.mouse.click(x, y);
        const point = await page.evaluate(() => window.taps.at(-1));
        assert.ok(point, mode);
        assert.ok(Math.abs(point.x - (x - r.left) * 512 / r.width) <= .51, mode);
        assert.ok(Math.abs(point.y - (y - r.top) * 300 / r.height) <= .51, mode);
    }
    if (r.top > 10) await page.mouse.click(size.width / 2, r.top / 2);
    if (r.left > 10) await page.mouse.click(r.left / 2, size.height / 2);
    await openQuick(page);
    assert.equal(await page.evaluate(() => window.taps.length), samples.length);
    await closeQuick(page);
}
async function resizeCost(page) {
    await chooseView(page, 'fit');
    await openQuick(page);
    await page.locator('#q-pause').click();
    await closeQuick(page);
    await page.evaluate(async () => {
        const { ForestFrame } = await import('/modules/forest-frame.js');
        const original = ForestFrame.prototype.paint;
        window.frameCosts = [];
        let lastWidth = -1, lastHeight = -1;
        ForestFrame.prototype.paint = function(...args) {
            const { hostWidth,hostHeight } = args[0];
            const start = performance.now();
            const result = original.apply(this,args);
            const cost = performance.now() - start;
            if (hostWidth !== lastWidth || hostHeight !== lastHeight) window.frameCosts.push(cost);
            lastWidth = hostWidth;
            lastHeight = hostHeight;
            window.cachedPaint = () => original.apply(this,args);
            return result;
        };
    });
    const dimensions = [[390,844],[1366,768],[1720,720]];
    for (let i=0; i<33; i++) {
        const [width,height] = dimensions[i % dimensions.length];
        await page.setViewportSize({ width, height });
        await waitFrames(page);
    }
    const measurements = await page.evaluate(() => {
        const cached = [];
        for (let i=0; i<30; i++) {
            const start = performance.now();
            for (let j=0; j<256; j++) window.cachedPaint();
            cached.push((performance.now() - start) / 256);
        }
        return { redraw:window.frameCosts.slice(3),cached };
    });
    assert.ok(measurements.redraw.length >= 29);
    const summary = v => {
        v.sort((a,b) => a-b);
        return { samples:v.length, p50:v[Math.ceil(v.length * .5)-1], p95:v[Math.ceil(v.length * .95)-1] };
    };
    return { redrawMs:summary(measurements.redraw), cachedMs:summary(measurements.cached) };
}
async function movementClip(page, name, id) {
    const dir = path.join(staging, name);
    await fs.mkdir(dir, { recursive: true });
    const samples = [];
    const fps = 15;
    let ended = 0;
    for (let i = 0; i < fps * 75; i++) {
        const point = await page.evaluate(id => {
            const w = window.observedWorld;
            const a = id === 334 ? w.residents.find(p => p.species.id === id) : w.specials.active?.actor;
            return a ? { x: Math.round(a.x), y: Math.round(a.y - a.altitude), species: a.species.id } : null;
        }, id);
        samples.push(point);
        await page.screenshot({ path: path.join(dir, String(i).padStart(3, '0') + '.png'), scale: 'css' });
        if (!point && samples.some(Boolean) && ++ended >= fps) break;
        await page.clock.runFor(Math.round((i + 1) * 1000 / fps) - Math.round(i * 1000 / fps));
    }
    assert.ok(ended >= fps, name + ' finished its crossing');
    execFileSync('ffmpeg', ['-v','error','-y','-threads','1','-filter_threads','1','-framerate',String(fps),
        '-i',path.join(dir, '%03d.png'),
        '-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',path.join(output, name + '.mp4')]);
    assert.ok(new Set(samples.filter(Boolean).map(p => p.x)).size >= 12, name);
    report[name] = { seconds: samples.length / fps, samples: samples.filter(Boolean).length, initial: samples.find(Boolean), final: samples.findLast(Boolean) };
}
try {
    const [chunk] = await once(server.stdout, 'data');
    const base = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    browser = await ({ chromium, webkit }[engine]).launch();
    report.browserVersion = browser.version();
    const sizes = [[1024,600],[512,300],[1366,768],[1920,1080],[1280,800],[1120,600],[920,600],[1024,768],[3440,1440],[390,844],[844,390],[320,568],[251,138]];
    for (const dpr of [1,1.25,1.5,2,3]) {
        const ctx = await browser.newContext({ deviceScaleFactor: dpr });
        const page = await ctx.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(base + '/?seed=5200&time=13&weather=clear');
        await ready(page);
        await openQuick(page);
        assert.equal(await page.locator('#q-view').inputValue(), 'fit', 'Whole scene is the fresh default');
        await closeQuick(page);
        for (const mode of ['adapt','fit','fill','integer','zoom']) {
            const zoom = mode === 'zoom' ? 1.25 : 1;
            await page.setViewportSize({ width: 1024, height: 600 });
            await chooseView(page, mode, 'center', zoom);
            for (const [width, height] of dpr === 1 || dpr === 2 ? sizes : [[1024,600],[1366,768],[390,844],[251,138]]) {
                await page.setViewportSize({ width, height });
                await waitFrames(page);
                const r = await layout(page);
                checkGeometry(r, width, height, mode, 'center', zoom);
                report.geometry.push({ mode, dpr, size: [width,height], drawn: [r.left,r.top,r.width,r.height] });
            }
        }
        await ctx.close();
    }
    console.log(engine, 'camera geometry verified');
    const context = await browser.newContext({ viewport: { width: 1024, height: 600 } });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/?preview=signature-pair&scene=P-12&time=13&notes=0&seed=5200&weather=clear');
    await ready(page);
    await trackWorld(page);
    await openQuick(page);
    await page.locator('#q-pause').click();
    await closeQuick(page);
    const state = () => page.evaluate(() => {
        const w = window.observedWorld;
        return [w.time, w.cfg.seed, w.residents.map(a => [a.uid,a.x,a.y,a.age]), w.cozy.scene?.id];
    });
    const still = await state();
    assert.ok(still[2].length >= 2 && still[3] === 'P-12', 'Piplup scene remains in progress');
    const samePixels = await page.locator('#clearing').evaluate(c => c.toDataURL());
    for (const [width, height] of [[1024,600],[390,844],[844,390],[1366,768]]) {
        await page.setViewportSize({ width,height });
        await waitFrames(page);
        assert.deepEqual(await state(), still);
        assert.equal(await page.locator('#clearing').evaluate(c => c.toDataURL()), samePixels, 'Paused game pixels survive resizing');
        if (width === 390) await checkWoodlandFrame(page);
        await shot(page, 'fit-' + width + 'x' + height);
    }
    if (reference) {
        const old = await context.newPage();
        await old.setViewportSize({ width:1366, height:768 });
        await old.goto(pathToFileURL(path.resolve(reference)).href + '?preview=signature-pair&scene=P-12&time=13&notes=0&seed=5200&weather=clear');
        await ready(old);
        await shot(old, 'before-1366x768');
        await old.close();
    }
    await page.setViewportSize({ width:390, height:844 });
    await openQuick(page);
    await page.locator('#q-pause').click();
    await closeQuick(page);
    await page.waitForFunction(t => window.observedWorld.time > t, still[0]);
    const resumed = await state();
    assert.ok(resumed[0] - still[0] < 2, 'Resume did not simulate the pause interval');
    for (const [mode, anchor, zoom] of [['fill','meadow'],['fill','lake'],['integer','center'],['fit','center'],['adapt','center'],['zoom','lake',2]]) {
        await tapMapping(page, page.viewportSize(), mode, anchor, zoom);
        report.cameraChanges++;
    }
    if (engine === 'chromium') {
        const cdp = await context.newCDPSession(page);
        await chooseView(page, 'integer');
        for (const factor of [2,1.25,3,1]) {
            await cdp.send('Emulation.setDeviceMetricsOverride', { width:390,height:844,deviceScaleFactor:factor,mobile:false });
            await waitFrames(page);
            const r = await layout(page);
            assert.equal(r.dpr, factor);
            checkGeometry(r,390,844,'integer');
        }
        for (const zoom of [1.25,2]) {
            await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor:zoom });
            await waitFrames(page);
            const view = await page.evaluate(() => [visualViewport.scale,visualViewport.width,visualViewport.height]);
            assert.ok(Math.abs(view[0] - zoom) < .02 && view[1] < 390 && view[2] < 844);
        }
        await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor:1 });
        await cdp.send('Emulation.clearDeviceMetricsOverride');
        await cdp.detach();
    }
    // Hit the actual amphibian in each view through the same map transform used by touch.
    await page.goto(base + '/?preview=encounter&time=13&notes=0&seed=5200&weather=clear');
    await ready(page);
    await trackWorld(page);
    await page.setViewportSize({ width:676,height:600 });
    for (const mode of ['adapt','fit','fill','integer']) {
        await chooseView(page, mode, 'lake');
        if (mode === 'fill') {
            const before = await layout(page);
            const count = await page.evaluate(() => window.taps.length);
            await page.mouse.move(250,300);
            await page.mouse.down();
            await page.mouse.move(310,300,{ steps:5 });
            await page.mouse.up();
            assert.ok((await layout(page)).left > before.left + 40, 'Reposition the lake before tapping Wooper');
            assert.equal(await page.evaluate(() => window.taps.length),count,'Dragging never startles residents');
        }
        const wooper = await page.evaluate(() => {
            const a = window.observedWorld.residents.find(p => p.species.id === 194);
            return { x:a.x, y:a.y - a.altitude - a.species.size * .4 };
        });
        const r = await layout(page);
        await page.mouse.click(r.left + wooper.x * r.width / 512,r.top + wooper.y * r.height / 300);
        assert.equal(await page.evaluate(() => window.observedWorld.residents.find(p => p.species.id === 194).state),'look');
    }
    await page.setViewportSize({ width:390,height:844 });
    for (const [label,hour] of [['dawn','06:30'],['night','22:30']]) {
        await page.goto(base + '/?preview=signature-pair&scene=P-12&time=' + hour + '&view=auto&seed=5200&weather=clear');
        await ready(page);
        await shot(page,'portrait-' + label);
    }
    // Old URLs preserve a saved framing choice and copied URLs reproduce it in a new profile.
    await page.goto(base + '/?seed=5200');
    await ready(page);
    await chooseView(page, 'fill', 'lake');
    await openQuick(page);
    await page.locator('#q-weather button').last().focus();
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('#q-pick').evaluate(el => el === document.activeElement), 'Invite follows Weather in keyboard order');
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('#q-view').evaluate(el => el === document.activeElement), 'Framing follows Invite');
    assert.ok(await page.locator('#q-crop').isVisible(), 'The narrow crop is described');
    await shot(page, 'fill-panel-portrait');
    // Exercise the share action without requiring clipboard permission in either browser.
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
    await page.locator('#q-share').click();
    const copied = await page.locator('#q-link').inputValue();
    const params = new URL(copied).searchParams;
    assert.equal(params.get('view'),'fill');
    assert.equal(params.get('anchor'),'lake');
    await page.goto(base + '/?seed=5200&view=invalid&anchor=invalid');
    await ready(page);
    await openQuick(page);
    assert.equal(await page.locator('#q-view').inputValue(), 'fill');
    assert.equal(await page.locator('#q-anchor').inputValue(), 'lake');
    const pressed = '#q-preset [aria-pressed=true]';
    report.contrast = {
        secondaryText: await contrast(page, '#q-time', 'color', '#quick', 4.5),
        selectedText: await contrast(page, pressed, 'color', pressed, 4.5),
        cropNote: await contrast(page, '#q-crop', 'color', '#quick', 4.5),
        fieldBorder: await contrast(page, '#q-view', 'borderTopColor', '#quick', 3)
    };
    await page.locator('#q-more').click();
    report.contrast.advancedText = await contrast(page, '#settings legend', 'color', '#settings', 4.5);
    report.contrast.advancedField = await contrast(page, '#settings select', 'borderTopColor', '#settings', 3);
    await page.locator('#close').click();
    await page.locator('#quick[open] #q-more').waitFor();
    assert.ok(await page.locator('#q-more').evaluate(el => el === document.activeElement));
    await page.locator('#q-shortcuts').uncheck();
    await closeQuick(page);
    assert.ok(await page.locator('#quick-trigger').evaluate(el => el === document.activeElement));
    await page.keyboard.press('a');
    assert.equal(await page.locator('#quick[open]').count(),0);
    await page.evaluate(async () => {
        const { Atmosphere } = await import('/modules/atmosphere.js');
        const original = Atmosphere.prototype.surface;
        Atmosphere.prototype.surface = function(...args) {
            window.motionReducedAtDraw = this.reducedMotion;
            return original.apply(this,args);
        };
    });
    for (const setting of ['reduce','no-preference']) {
        await page.emulateMedia({ reducedMotion:setting });
        await page.waitForFunction(value => window.motionReducedAtDraw === value, setting === 'reduce');
    }
    const clean = await browser.newContext({ viewport: { width:320,height:568 }, hasTouch:true });
    const touch = await clean.newPage();
    await touch.goto(copied);
    await ready(touch);
    assert.equal(await touch.locator('#settings').count(),0);
    const gear = touch.locator('#quick-trigger');
    assert.ok(await gear.evaluate(b => Number(getComputedStyle(b).opacity) > 0));
    await gear.tap();
    assert.equal(await touch.locator('#q-view').inputValue(),'fill');
    await touch.locator('#q-pick').tap();
    const search = touch.locator('#q-search');
    await search.fill('a');
    await search.press('a');
    assert.equal(await search.inputValue(),'aa');
    await search.fill('jigglypuff');
    await touch.addStyleTag({ content: 'html{font-size:200%}' });
    const reflow = await touch.locator('#quick').evaluate(el => ({
        panel: el.scrollWidth - el.clientWidth, document: document.documentElement.scrollWidth - innerWidth
    }));
    assert.ok(reflow.panel <= 1 && reflow.document <= 1, JSON.stringify(reflow));
    await touch.locator('#q-results img').first().scrollIntoViewIfNeeded();
    await touch.waitForFunction(() => document.querySelector('#q-results img')?.naturalWidth > 0);
    await touch.locator('#q-picker').evaluate(el => { el.scrollTop = 0; });
    await waitFrames(touch);
    await shot(touch, 'picker-320');
    await touch.setViewportSize({ width:320,height:310 });
    await waitFrames(touch);
    await touch.locator('#q-close').tap();
    assert.ok(await gear.evaluate(el => el === document.activeElement));
    await touch.goto(base + '/?wallpaper=1&controls=0');
    await ready(touch);
    assert.ok(await gear.isHidden());
    await clean.close();
    report.forestFrameCpu = await resizeCost(page);
    // In a nested host, sizing uses the iframe viewport through orientation and arbitrary splits.
    await page.setContent('<iframe title="Test host" style="border:0;width:676px;height:345px"></iframe>');
    await page.locator('iframe').evaluate((el, url) => { el.src = url; }, base + '/?view=auto');
    const inner = page.frames().find(f => f.parentFrame());
    await ready(inner);
    for (const [width,height] of [[676,345],[493,611],[1025,589]]) {
        await page.locator('iframe').evaluate((e, size) => Object.assign(e.style,size), { width:width+'px',height:height+'px' });
        await waitFrames(inner);
        checkGeometry(await layout(inner),width,height,'fit');
    }
    await context.close();
    const local = await browser.newContext({ viewport: { width:390,height:844 }, reducedMotion:'reduce' });
    const http = [];
    await local.route(/^https?:\/\//, route => { http.push(route.request().url()); return route.abort(); });
    const portable = await local.newPage();
    for (const file of ['Pokemon-Living-World.html','plash/index.html']) {
        await portable.goto(pathToFileURL(path.resolve(root,file)).href + '?view=integer');
        await ready(portable);
        await openQuick(portable);
        assert.equal(await portable.locator('#q-view').inputValue(),'integer');
        await portable.locator('#q-view').selectOption('adapt');
        await portable.locator('#q-pause').click();
        await closeQuick(portable);
        checkGeometry(await layout(portable),390,844,'adapt');
    }
    assert.deepEqual(http, []);
    await local.close();
    if (engine === 'chromium') {
        // Capture at native simulated time. Changing framing never starts or restarts a flight.
        for (const [id,size,query] of [[334,[390,844],'?seed=5200&time=13&weather=clear'],
            [144,[1720,720],'?preview=legendary-flight&species=144&seed=5200&time=18:15&weather=clear']]) {
            const fly = await browser.newPage({ viewport: { width:size[0],height:size[1] } });
            const epoch = Date.UTC(2026,1,1,12);
            await fly.clock.install({ time:new Date(epoch) });
            await fly.clock.pauseAt(new Date(epoch + 60_000));
            await fly.goto(base + '/' + query);
            await ready(fly);
            await trackWorld(fly, true);
            if (id === 334) {
                await fly.locator('#quick-trigger').dispatchEvent('click');
                await fly.locator('#q-pick').dispatchEvent('click');
                await fly.locator('#q-search').fill('Altaria');
                await fly.locator('#q-results button').first().dispatchEvent('click');
            }
            await fly.clock.runFor(100);
            await movementClip(fly, id === 334 ? 'altaria-portrait' : 'articuno-ultrawide', id);
            await fly.close();
        }
    }
    assert.deepEqual(errors, []);
    await fs.writeFile(path.join(output,'measurements.json'),JSON.stringify(report,null,2)+'\n');
    console.log(engine, report.geometry.length, 'camera layouts verified. Captures in', output);
} finally {
    await browser?.close();
    server.kill();
    await fs.rm(staging, { recursive:true, force:true });
}
