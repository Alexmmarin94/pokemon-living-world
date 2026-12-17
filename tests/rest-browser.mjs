import assert from 'node:assert/strict';
import path from 'node:path';

export async function restBrowser(browser, base, output, errors) {
    const page = await browser.newPage({ viewport: { width: 1024, height: 600 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(String(e)));
    const load = async query => {
        await page.goto(base + '/?' + query);
        await page.locator('#clearing[data-ready=true]').waitFor();
    };
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('living-world.settings.v2')));
    const press = async id => page.locator(id).click();
    const active = async id => assert.equal(await page.locator(id).getAttribute('aria-pressed'), 'true');
    const shot = name => page.screenshot({ path: path.join(output, name + '.png') });
    try {
        await load('quick=1&time=13&weather=clear');
        await active('#q-season button[value=auto]');
        await press('#q-season button[value=winter]');
        await press('#q-rest');
        assert.ok(await page.locator('#quick').isHidden());
        assert.equal((await saved()).season, 'winter');
        assert.equal((await saved()).rest, true);
        await load('quick=1');
        await active('#q-rest');
        await active('#q-season button[value=winter]');
        for (const weather of ['rain', 'drizzle']) {
            const button = page.locator('#q-weather button[value=' + weather + ']');
            assert.equal(await button.getAttribute('aria-disabled'), 'true');
            await button.click({ force: true });
            await page.locator('#q-weather-notice').waitFor();
            assert.match(await page.locator('#q-weather-notice').textContent(), /Rest mode/);
            assert.equal((await saved()).weather, 'clear');
        }
        await active('#q-hour button[value="22.5"]');
        for (const id of ['#q-pick', '#q-preset button', '#q-hour button'])
            assert.ok(await page.locator(id).first().isDisabled());
        await press('#q-season button[value=spring]');
        await press('#q-more');
        await page.locator('[name=weather]').selectOption('rain');
        assert.ok(await page.locator('#rest-weather-notice').isVisible());
        assert.equal(await page.locator('[name=weather]').inputValue(), 'clear');
        const link = new URL(await page.locator('#wallpaper-link').inputValue());
        assert.equal(link.searchParams.get('season'), 'spring');
        assert.equal(link.searchParams.get('rest'), '1');
        assert.equal(link.searchParams.get('hour'), '13');
        assert.ok(await page.locator('[name=seasonDays]').isDisabled());
        await page.locator('[name=season]').selectOption('auto');
        assert.ok(await page.locator('[name=seasonDays]').isEnabled());
        await page.locator('[name=rest]').uncheck();
        await press('#close');
        await active('#q-hour button[value="13"]');
        assert.ok(await page.locator('#q-pick').isEnabled());
        await press('#q-weather button[value=rain]');
        await active('#q-weather button[value=rain]');
        assert.ok(await page.locator('#q-weather-notice').isHidden());
        await load(link.searchParams.toString());
        await page.keyboard.press('a');
        await active('#q-rest');
        await active('#q-season button[value=spring]');
        await press('#q-rest');
        await active('#q-hour button[value="13"]');
        assert.ok(await page.locator('#q-pick').isEnabled());
        const before = await saved();
        const frames = new Set();
        for (const season of ['spring','summer','autumn','winter']) {
            await load('season=' + season + '&seed=27&time=13&weather=clear');
            await shot(season);
            frames.add(await page.locator('#clearing').evaluate(c => c.getContext('2d').getImageData(85, 85, 1, 1).data.join(',')));
        }
        assert.equal(frames.size, 4, 'Each season has a distinct meadow palette');
        await load('preview=rest&season=autumn&seed=5255');
        await page.waitForTimeout(1450);
        await shot('goodnight');
        await page.waitForTimeout(4800);
        await shot('rest');
        await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
        assert.deepEqual(await saved(), before);
    } finally {
        await page.close();
    }
}
