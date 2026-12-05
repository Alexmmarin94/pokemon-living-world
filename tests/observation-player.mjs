// Run after npm run build with: node tests/observation-player.mjs chromium (or webkit).
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium, webkit } from 'playwright';

const engine = process.argv[2] ?? 'chromium';
assert.ok(['chromium', 'webkit'].includes(engine), 'Choose chromium or webkit');
const directory = new URL('../dist/observations/', import.meta.url);
const html = await readFile(new URL('index.html', directory));
const natural = await readFile(new URL('natural.mp4', directory));
const requests = [];
const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    const [, mode, resource] = pathname.split('/');
    if (!['ranges', 'whole'].includes(mode)) {
        res.writeHead(404).end();
        return;
    }
    if (!resource) {
        res.writeHead(200, { 'Content-Type': 'text/html' }).end(html);
        return;
    }
    if (resource !== 'natural.mp4') {
        res.writeHead(404).end();
        return;
    }
    const range = req.headers.range;
    requests.push({ mode, range });
    const headers = { 'Content-Type': 'video/mp4', 'Cache-Control': 'no-store' };
    if (mode === 'ranges' && range) {
        const match = /^bytes=(\d+)-(\d*)$/.exec(range);
        if (!match) { res.writeHead(416).end(); return; }
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), natural.length - 1) : natural.length - 1;
        if (start > end) { res.writeHead(416).end(); return; }
        res.writeHead(206, { ...headers, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${natural.length}`,
            'Content-Length': end + 1 - start }).end(natural.subarray(start, end + 1));
        return;
    }
    res.writeHead(200, { ...headers, 'Content-Length': natural.length }).end(natural);
});

let browser;
try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    browser = await ({ chromium, webkit }[engine]).launch();
    for (const mode of ['whole', 'ranges', 'file']) {
        const page = await browser.newPage();
        const external = [];
        if (mode === 'file') await page.route(/^https?:/, route => {
            external.push(route.request().url()); return route.abort();
        });
        const gallery = mode === 'file' ? new URL('index.html', directory).href : base + '/' + mode + '/';
        await page.goto(gallery + '?profile=natural&t=243');
        const video = page.locator('video');
        await page.waitForFunction(() => {
            const v = document.querySelector('video');
            return v.readyState >= 2 && !v.seeking && Math.abs(v.currentTime - 243) < .15;
        }, null, { timeout: 12000 });
        assert.deepEqual(await video.evaluate(v => [v.duration, v.videoWidth, v.videoHeight]), [300, 1024, 600]);
        const source = await video.evaluate(v => new URL(v.currentSrc).protocol);
        assert.equal(source, { ranges: 'http:', whole: 'blob:', file: 'file:' }[mode]);
        assert.equal(await page.locator('#direct').getAttribute('href'), 'natural.mp4');
        await video.scrollIntoViewIfNeeded();
        await video.evaluate(v => {
            v.muted = true;
            const onFrame = (_, frame) => { v.dataset.decoded = String(frame.mediaTime); v.requestVideoFrameCallback(onFrame); };
            v.requestVideoFrameCallback(onFrame);
            return v.play();
        });
        // currentTime alone can briefly report a requested seek, then jump back to zero.
        for (const position of [243, 18, 281]) {
            if (position !== 243) await video.evaluate((v, t) => { v.currentTime = t; }, position);
            await page.waitForFunction(t => {
                const v = document.querySelector('video'), decoded = Number(v.dataset.decoded);
                return !v.paused && !v.seeking && decoded >= t + 1 && decoded < t + 5;
            }, position, { timeout: 10000 });
        }
        assert.deepEqual(external, []);
        await page.close();
        console.log(engine, mode, 'passed deep link, playback and two scrubs');
    }
    for (const mode of ['whole', 'ranges']) {
        assert.ok(requests.some(r => r.mode === mode && r.range === 'bytes=0-0'), 'Byte range was exercised for ' + mode);
    }
} finally {
    await browser?.close();
    server.close();
    server.closeAllConnections();
}
