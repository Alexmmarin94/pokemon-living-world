import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

const portrait = { width:390, height:778 };
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

async function fits(page, body) {
    const layout = await page.locator('#quick').evaluate((dialog, body) => {
        const {offsetLeft:left, offsetTop:top, width, height} = visualViewport;
        const box = dialog.getBoundingClientRect();
        const header = dialog.querySelector('header').getBoundingClientRect();
        const scroller = dialog.querySelector(body);
        return {
            fits: box.left >= left - 1 && box.top >= top - 1 && box.right <= left + width + 1 && box.bottom <= top + height + 1,
            header: header.top,
            overflow: scroller.scrollWidth - scroller.clientWidth,
            height: scroller.clientHeight
        };
    }, body);
    assert.ok(layout.fits && layout.overflow <= 1 && layout.height > 15, JSON.stringify(layout));
    return layout;
}

async function activity(page) {
    const grid = await page.locator('#q-preset').evaluate(group => ({
        columns: getComputedStyle(group).gridTemplateColumns.split(' ').filter(track => parseFloat(track) > 0).length,
        labels: [...group.querySelectorAll('button')].map(button => {
            const range = document.createRange();
            range.selectNodeContents(button);
            const lines = range.getClientRects(), rect = button.getBoundingClientRect();
            return { label:button.textContent, fits:lines.length === 1 && lines[0].left >= rect.left && lines[0].right <= rect.right };
        })
    }));
    assert.ok(grid.labels.every(label => label.fits), JSON.stringify(grid));
    return grid.columns;
}

async function containedPortraits(page) {
    const overflow = await page.locator('#q-results button').evaluateAll(cards => cards.flatMap(card => {
        const bounds = card.getBoundingClientRect();
        const art = card.querySelector('.q-sprite > span')?.getBoundingClientRect();
        const name = card.querySelector('.q-visitor-name');
        const text = document.createRange();
        if (!art || !name) return [card.textContent];
        text.selectNodeContents(name);
        const label = text.getBoundingClientRect();
        const inside = [art,label].every(box => box.top >= bounds.top - .5 && box.bottom <= bounds.bottom + .5 &&
            box.left >= bounds.left - .5 && box.right <= bounds.right + .5);
        return inside && art.bottom <= label.top + .5 ? [] : [name.textContent];
    }));
    assert.deepEqual(overflow, [], 'Every portrait and its name stay in their own result card');
}

export async function mobileMenuBrowser(browser, base) {
    const context = await browser.newContext({ viewport:portrait, isMobile:true, hasTouch:true, deviceScaleFactor:2 });
    const page = await context.newPage();
    const engine = browser.browserType().name();
    const cdp = engine === 'chromium' ? await context.newCDPSession(page) : null;
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        const zoom = async (value, height = portrait.height) => {
            if (cdp) {
                await page.setViewportSize({width:portrait.width,height});
                await cdp.send('Emulation.setPageScaleFactor', {pageScaleFactor:value});
                await page.waitForFunction(value => Math.abs(visualViewport.scale - value) < .02, value);
            } else {
                await page.setViewportSize({width:Math.floor(portrait.width / value),height:Math.floor(height / value)});
            }
            await settle(page);
        };
        await page.goto(base + '/?seed=13&time=13&weather=clear&quick=1');
        await page.locator('#quick[open]').waitFor();
        let previous = 3;
        for (const factor of [1,1.4,1.65,2,2.3,2.6,3.2,5]) {
            await zoom(factor);
            await fits(page, '#q-page');
            const columns = await activity(page);
            assert.ok(columns <= previous, 'Narrower views do not add another activity column');
            previous = columns;
        }
        assert.equal(previous, 1, 'Deep zoom stacks the activity buttons');
        await zoom(2.05);
        const columns = await activity(page);
        for (const factor of [2.051,2.05,2.052,2.05]) {
            await zoom(factor);
            assert.equal(await activity(page), columns, 'Small changes at the same width keep the activity layout');
        }

        const picker = page.locator('#q-picker'), search = page.locator('#q-search');
        const invite = page.getByRole('button', {name:'Invite a Pokémon',exact:true});
        await invite.tap();
        assert.ok(await search.evaluate(el => document.activeElement !== el), 'A touch opens the picker without raising the keyboard');
        const tiles = page.locator('#q-results button');
        assert.ok(await tiles.count() >= 150);
        await containedPortraits(page);
        await page.locator('#q-results img').first().scrollIntoViewIfNeeded();
        await page.waitForFunction(() => document.querySelector('#q-results img')?.naturalWidth > 0);
        await containedPortraits(page);
        const first = await fits(page, '#q-picker');
        await tiles.last().scrollIntoViewIfNeeded();
        assert.ok(await picker.evaluate(el => el.scrollTop > 100), 'The list scrolls through the roster');
        assert.equal((await fits(page, '#q-picker')).header, first.header, 'Scrolling keeps the menu header in place');

        await picker.evaluate(el => { el.scrollTop = 0; });
        await search.tap();
        assert.ok(await search.evaluate(el => document.activeElement === el));
        await search.fill('jigglypuff');
        await page.addStyleTag({content:'html{font-size:150%}'});
        await zoom(1.7, 345);
        const jigglypuff = tiles.getByText('Jigglypuff', {exact:true});
        await jigglypuff.waitFor();
        await containedPortraits(page);
        await fits(page, '#q-picker');
        await jigglypuff.tap();
        await page.locator('#quick').waitFor({state:'hidden'});
        assert.match(await page.locator('#quick-notice').innerText(), /^Jigglypuff/);
        assert.deepEqual(errors, []);
    } finally { await context.close(); }
}

if (import.meta.main) {
    const engine = process.argv[2] ?? 'chromium';
    const browser = await ({chromium,webkit}[engine]).launch();
    const server = spawn('python3', ['scripts/serve.py','--port','0'], {
        cwd:fileURLToPath(new URL('../',import.meta.url)), stdio:['ignore','pipe','inherit']
    });
    try {
        const [chunk] = await once(server.stdout,'data');
        await mobileMenuBrowser(browser, chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]);
        console.log('Zoomed mobile settings and visitor list passed in ' + engine);
    } finally { await browser.close(); server.kill(); }
}
