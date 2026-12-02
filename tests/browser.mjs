// Optional real-browser check. The output path is printed when every assertion passes.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
const root = fileURLToPath(new URL('../', import.meta.url));
const engine = process.argv[2] ?? 'webkit';
if (!['webkit', 'chromium'].includes(engine))
    throw Error('Choose webkit or chromium.');
const output = process.argv[3] ?? await fs.mkdtemp(path.join(os.tmpdir(), 'living-world-captures-'));
await fs.mkdir(output, { recursive: true });
const server = spawn('python3', ['scripts/serve.py', '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
let browser;
try {
    const chunk = await Promise.race([once(server.stdout, 'data').then(([s]) => s.toString()), once(server, 'exit').then(() => {
            throw Error('Server exited before startup');
        })]);
    const match = chunk.match(/http:\/\/127\.0\.0\.1:\d+/);
    assert.ok(match, 'Server URL');
    const base = match[0];
    browser = await ({ webkit, chromium }[engine]).launch({
        headless: true,
        ...(process.env.WORLD_BROWSER_EXECUTABLE ? { executablePath: process.env.WORLD_BROWSER_EXECUTABLE } : {})
    });
    const page = await browser.newPage({ viewport: { width: 1024, height: 600 }, deviceScaleFactor: 1 });
    const errors = [], external = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/*', async (r) => {
        const url = r.request().url();
        if (!url.startsWith(base + '/') && !url.startsWith('data:')) {
            external.push(url);
            return r.abort();
        }
        return r.continue();
    });
    for (const [name, time, weather] of [['daylight', '13', 'clear'], ['dusk', '18:25', 'partly-cloudy'], ['night', '22:30', 'clear'], ['rain', '9', 'rain']]) {
        await page.goto(base + '/?wallpaper=1&settings=1&debug=1&density=0&controls=0&seed=13&time=' + time + '&weather=' + weather);
        const canvas = page.locator('canvas[data-ready="true"]');
        await canvas.waitFor();
        assert.equal(await page.locator('dialog').count(), 0);
        assert.deepEqual(await canvas.evaluate(c => [c.width, c.height, c.clientWidth, c.clientHeight]), [512, 300, 1024, 600]);
        assert.ok(await page.locator('#debug').isHidden());
        const pixels = () => canvas.evaluate(c => c.toDataURL());
        const first = await pixels();
        await page.waitForFunction(value => document.querySelector('canvas').toDataURL() !== value, first, { timeout: 5000 });
        await page.screenshot({ path: path.join(output, name + '.png') });
    }
    await page.goto(base + '/?settings=1');
    await page.locator('canvas[data-ready="true"]').waitFor();
    const dialog = page.locator('#settings');
    assert.ok(await dialog.isVisible());
    await page.getByRole('combobox', { name: 'Perfil' }).selectOption('ultra-chill');
    await page.getByRole('button', { name: 'Cerrar ajustes' }).click();
    assert.ok(await dialog.isHidden());
    await page.reload();
    await page.locator('canvas[data-ready="true"]').waitFor();
    assert.equal(await page.getByRole('combobox', { name: 'Perfil' }).inputValue(), 'ultra-chill');
    await page.keyboard.press('Escape');
    await page.keyboard.press('s');
    assert.ok(await dialog.isVisible());
    await page.keyboard.press('Escape');
    await page.keyboard.press('a');
    assert.ok(await page.locator('#quick').isVisible());
    await page.getByRole('button', { name: 'Invitar a un Pokémon', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('0258');
    assert.match(await page.locator('#q-results').innerText(), /Mudkip/i);
    await page.keyboard.press('Escape');
    await page.goto(base + '/?wallpaper=1');
    await page.locator('canvas[data-ready="true"]').waitFor();
    assert.equal(await page.locator('#settings').count(), 0);
    await page.keyboard.press('a');
    assert.ok(await page.locator('#quick').isVisible());
    // Both distributable HTML files must run without an HTTP server or network.
    const offline = await browser.newContext({ viewport: { width: 1024, height: 600 } });
    // Blocking HTTP also works in WebKit, whose offline flag can reject file:// itself.
    await offline.route(/^https?:\/\//, route => route.abort());
    try {
        const local = await offline.newPage();
        local.on('pageerror', e => errors.push(String(e)));
        local.on('request', r => {
            if (/^https?:/.test(r.url())) external.push(r.url());
        });
        for (const entry of ['Pokemon-Living-World.html', 'plash/index.html']) {
            await local.goto(new URL('../' + entry, import.meta.url).href);
            const canvas = local.locator('canvas[data-ready="true"]');
            await canvas.waitFor();
            const first = await canvas.evaluate(c => c.toDataURL());
            await local.waitForFunction(value => document.querySelector('canvas').toDataURL() !== value, first);
            assert.ok(await local.locator('#error').isHidden());
            assert.ok((await local.locator('#asset-credits').innerHTML()).includes('SpriteCollab'));
            await local.keyboard.press('a');
            assert.ok(await local.locator('#quick').isVisible());
            assert.equal(await local.locator('#settings').count(), entry.startsWith('plash/') ? 0 : 1);
        }
    } finally {
        await offline.close();
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log('Browser checks passed. Captures: ' + output);
}
finally {
    await browser?.close();
    server.kill();
}
