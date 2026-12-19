import { grassPickingBrowser } from './grass-picking-browser.mjs';
import { customZoomBrowser } from './custom-zoom-browser.mjs';
import { mobileMenuBrowser } from './mobile-menu-browser.mjs';
import { fillPanBrowser } from './fill-pan-browser.mjs';
import { residentCardBrowser } from './resident-card-browser.mjs';
import { specialBrowser } from './special-browser.mjs';
import { restBrowser } from './rest-browser.mjs';
import { feedingBrowser } from './feeding-browser.mjs';
import { passingBrowser } from './passing-browser.mjs';
import { bankBrowser } from './bank-browser.mjs';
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
// Allow style recalculation after pointer input, while any unintended wake would still be visible.
async function assertRestingCorner(gear) {
    const appearance = await gear.evaluate(async button => {
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const icon = button.querySelector('svg');
        const svg = icon.getBoundingClientRect();
        const style = getComputedStyle(button);
        const plate = getComputedStyle(button, '::after');
        return {
            marker: [svg.width, svg.height],
            crisp: getComputedStyle(icon).shapeRendering.toLowerCase(),
            markerVisible: getComputedStyle(icon).visibility === 'visible' && Number(getComputedStyle(icon).opacity) > 0,
            visible: Number(style.opacity) > 0,
            face: [style.backgroundColor, style.backgroundImage, style.borderTopWidth, style.boxShadow],
            plate: Number(plate.opacity)
        };
    });
    assert.deepEqual(appearance, {
        marker: [18, 18], crisp: 'crispedges', markerVisible: true, visible: true,
        face: ['rgba(0, 0, 0, 0)', 'none', '0px', 'none'], plate: 0
    });
}
async function waitForCornerPlate(page, opacity) {
    await page.waitForFunction(value => {
        const button = document.querySelector('#quick-trigger');
        return Number(getComputedStyle(button, '::after').opacity) === value;
    }, opacity);
}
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
    await page.getByRole('combobox', { name: 'Profile' }).selectOption('ultra-chill');
    await page.getByRole('button', { name: 'Close settings' }).click();
    assert.ok(await dialog.isHidden());
    await page.reload();
    await page.locator('canvas[data-ready="true"]').waitFor();
    assert.equal(await page.getByRole('combobox', { name: 'Profile' }).inputValue(), 'ultra-chill');
    await page.keyboard.press('Escape');
    await page.keyboard.press('s');
    assert.ok(await dialog.isVisible());
    await page.keyboard.press('Escape');
    await page.keyboard.press('a');
    assert.ok(await page.locator('#quick').isVisible());
    await page.getByRole('button', { name: 'Invite a Pokémon', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Search Pokémon' }).fill('0258');
    assert.match(await page.locator('#q-results').innerText(), /Mudkip/i);
    await page.getByRole('searchbox', { name: 'Search Pokémon' }).fill('');
    await page.getByRole('button', { name: 'Special visits', exact: true }).click();
    for (const name of ['Gyarados','Mew','Raikou','Entei','Suicune','Articuno','Zapdos','Moltres'])
        assert.ok(await page.locator('#q-results').getByRole('button',{name,exact:true}).isVisible());
    assert.equal(await page.locator('#q-results button').count(),8);
    await page.screenshot({path:path.join(output,'special-invitations.png')});
    await page.locator('#q-results').getByRole('button',{name:'Entei',exact:true}).click();
    assert.ok(await page.locator('#quick').isHidden());
    assert.equal(await page.locator('#quick-notice').innerText(),'Entei · Preparing the path');
    await page.keyboard.press('a');
    await page.getByRole('button', { name: 'Invite a Pokémon', exact: true }).click();
    await page.getByRole('button', { name: 'Special visits', exact: true }).click();
    await page.locator('#q-results').getByRole('button',{name:'Gyarados',exact:true}).click();
    assert.ok(await page.locator('#quick').isHidden());
    assert.equal(await page.locator('#quick-notice').innerText(),'Gyarados · Making room in the lake');
    await page.keyboard.press('Escape');
    await page.goto(base + '/?wallpaper=1');
    await page.locator('canvas[data-ready="true"]').waitFor();
    assert.equal(await page.locator('#settings').count(), 0);
    await page.keyboard.press('a');
    assert.ok(await page.locator('#quick').isVisible());
    // The control belongs to the visible map, even with letterboxing or tiny crops.
    for (const deviceScaleFactor of [1, 2]) {
        const responsive = await browser.newContext({ deviceScaleFactor });
        try {
            const view = await responsive.newPage();
            view.on('pageerror', e => errors.push(String(e)));
            for (const mode of ['', '?wallpaper=1']) {
                for (const [width, height] of [[1024, 600], [1920, 1080], [1280, 800], [3440, 1440], [390, 844], [320, 240], [1000, 590]]) {
                    await view.setViewportSize({ width, height });
                    await view.goto(base + '/' + mode);
                    await view.locator('canvas[data-ready="true"]').waitFor();
                    const map = await view.locator('#clearing').boundingBox();
                    const gear = view.locator('#quick-trigger');
                    const bounds = await gear.boundingBox();
                    const envelope = view.locator('#contact-trigger');
                    const target = await envelope.boundingBox();
                    assert.deepEqual([target.width, target.height], [44, 44]);
                    assert.ok(Math.abs((target.x + 44) - (width - bounds.x)) < 1 && target.y === bounds.y);
                    const left = Math.max(0, map.x), top = Math.max(0, map.y);
                    assert.deepEqual([bounds.width, bounds.height], [44, 44], 'Corner hit target is independent of the visible glyph');
                    assert.ok(bounds.x >= left && bounds.y >= top, 'Gear inside visible map');
                    assert.ok(bounds.x + bounds.width <= Math.min(width, map.x + map.width));
                    assert.ok(bounds.y + bounds.height <= Math.min(height, map.y + map.height));
                    assert.ok(Math.abs(map.x + map.width / 2 - width / 2) < 1, 'Map remains centered horizontally');
                    assert.ok(Math.abs(map.y + map.height / 2 - height / 2) < 1, 'Map remains centered vertically');
                    if (width === 1920 || width === 1280) {
                        assert.ok(map.width <= width + 1 && map.height <= height + 1, 'The entire map fits by default');
                        assert.ok(Math.abs(map.width / map.height - 512 / 300) < .001, 'The default preserves sprite proportions');
                        assert.ok(await view.locator('#forest-frame').isVisible(), 'The default frames the unused space');
                    }
                    await view.mouse.move(width - 1, height - 1);
                    await waitForCornerPlate(view, 0);
                    await view.mouse.move(width / 2, height / 2);
                    await assertRestingCorner(gear);
                    await assertRestingCorner(envelope);
                    // Approaching from just beyond the button box also reveals the plate.
                    await view.mouse.move(left + 2, top + 2);
                    await waitForCornerPlate(view, 1);
                    await view.mouse.move(width / 2, height / 2);
                    await waitForCornerPlate(view, 0);
                    await view.mouse.move(width * .65, height / 2);
                    await assertRestingCorner(gear);
                    // Click the edge of the target, away from the little glyph.
                    await view.mouse.click(bounds.x + 3, bounds.y + bounds.height - 3);
                    assert.ok(await view.locator('#quick').isVisible());
                    assert.equal(await gear.getAttribute('aria-expanded'), 'true');
                    await view.keyboard.press('Escape');
                }
            }
            // Resizing an already loaded world must reposition the control too.
            await view.setViewportSize({ width: 1212, height: 799 });
            const map = await view.locator('#clearing').boundingBox();
            const bounds = await view.locator('#quick-trigger').boundingBox();
            assert.ok(bounds.x >= map.x && bounds.y >= map.y);
            await view.reload();
            await view.locator('canvas[data-ready="true"]').waitFor();
            await view.mouse.move(1211, 798);
            await view.keyboard.press('Tab');
            assert.ok(await view.locator('#quick-trigger').evaluate(e => e === document.activeElement));
            await waitForCornerPlate(view, 1);
            await view.keyboard.press('Enter');
            assert.ok(await view.locator('#quick').isVisible());
            await view.keyboard.press('Escape');
            await view.keyboard.press('a');
            assert.ok(await view.locator('#quick').isVisible());
            await view.keyboard.press('a');
            assert.ok(await view.locator('#quick').isHidden());
        } finally {
            await responsive.close();
        }
    }
    const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
        const view = await touch.newPage();
        for (const mode of ['', '?wallpaper=1']) {
            await view.goto(base + '/' + mode);
            await view.locator('canvas[data-ready="true"]').waitFor();
            const gear = view.locator('#quick-trigger');
            const envelope = view.locator('#contact-trigger');
            await envelope.tap();
            const contact = view.locator('#contact');
            assert.ok(await contact.isVisible());
            assert.equal(await contact.getByRole('link',{name:/GitHub/}).getAttribute('href'),
                'https://github.com/Alexmmarin94/pokemon-living-world');
            assert.equal(await contact.getByRole('link',{name:/Email/}).getAttribute('href'),
                'mailto:alexbmeist@gmail.com');
            await view.keyboard.press('a');
            assert.ok(await view.locator('#quick').isHidden());
            await contact.getByRole('button').tap();
            await envelope.tap();
            await view.touchscreen.tap(1,1);
            assert.ok(await contact.isHidden());
            await envelope.tap();
            await view.keyboard.press('Escape');
            assert.ok(await contact.isHidden());
            await assertRestingCorner(gear);
            const bounds = await gear.boundingBox();
            assert.deepEqual([bounds.width, bounds.height], [44, 44]);
            await view.touchscreen.tap(bounds.x + 3, bounds.y + bounds.height - 3);
            assert.ok(await view.locator('#quick').isVisible(), 'The first tap works outside the visible glyph');
        }
    } finally {
        await touch.close();
    }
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
    await fillPanBrowser(browser, base, engine);
    await customZoomBrowser(browser, base, engine);
    await mobileMenuBrowser(browser, base);
    await residentCardBrowser(browser, base);
    await grassPickingBrowser(browser, base);
    await specialBrowser(browser, base, output, errors);
    await restBrowser(browser, base, output, errors);
    await passingBrowser(browser, base);
    await bankBrowser(browser, base);
    await feedingBrowser(browser, base);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log('Browser checks passed. Captures: ' + output);
}
finally {
    await browser?.close();
    server.kill();
}
