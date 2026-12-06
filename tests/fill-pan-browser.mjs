// Run against the built site with: node tests/fill-pan-browser.mjs chromium (or webkit).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

const portrait = { width:390, height:844 };
const near = (a,b,reason) => assert.ok(Math.abs(a-b) <= 1.1, reason + ': ' + a + ' vs ' + b);
const loaded = page => page.locator('#clearing[data-ready=true]').waitFor();
const rect = page => page.locator('#clearing').boundingBox();
const openQuick = page => page.locator('#quick-trigger').click();
const closeQuick = page => page.locator('#q-close').click();
async function chooseAnchor(page, value) {
    await openQuick(page);
    await page.locator('#q-anchor').selectOption(value);
    await closeQuick(page);
    return rect(page);
}
async function drag(page, x1, y1, x2, y2) {
    await page.mouse.move(x1,y1);
    await page.mouse.down();
    await page.mouse.move(x2,y2,{ steps:5 });
    await page.mouse.up();
    return rect(page);
}
async function watchTaps(page) {
    await page.evaluate(async () => {
        const { World } = await import('/modules/world.js');
        const react = World.prototype.react;
        window.panTestTaps = [];
        World.prototype.react = function(p) {
            window.panTestTaps.push({ ...p });
            return react.call(this,p);
        };
    });
}
async function checkTap(page, x, y, touch = false) {
    const map = await rect(page);
    if (touch) await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    const taps = await page.evaluate(() => window.panTestTaps);
    assert.equal(taps.length,1, 'Only the deliberate tap reaches residents');
    near(taps[0].x,(x-map.x)*512/map.width,'Tap in the panned map, horizontal');
    near(taps[0].y,(y-map.y)*300/map.height,'Tap in the panned map, vertical');
}
export async function swipe(engine, page, x1, y1, x2, y2) {
    if (engine === 'chromium') {
        const cdp = await page.context().newCDPSession(page);
        try {
            await cdp.send('Input.dispatchTouchEvent',{ type:'touchStart',touchPoints:[{ x:x1,y:y1 }] });
            for (let i=1; i<=5; i++) {
                const x = x1 + (x2-x1)*i/5, y = y1 + (y2-y1)*i/5;
                await cdp.send('Input.dispatchTouchEvent',{ type:'touchMove',touchPoints:[{ x,y }] });
            }
            await cdp.send('Input.dispatchTouchEvent',{ type:'touchEnd',touchPoints:[] });
        } finally {
            await cdp.detach();
        }
    } else {
        // WebKit's Playwright touchscreen can tap. Supply movement during a real, capturable touch.
        await page.evaluate(({ x2,y2 }) => {
            document.addEventListener('pointerdown', event => {
                const canvas = event.target;
                for (const type of ['pointermove','pointerup']) {
                    canvas.dispatchEvent(new PointerEvent(type,{
                        bubbles:true, cancelable:true, pointerId:event.pointerId, pointerType:'touch', isPrimary:true,
                        clientX:x2, clientY:y2, buttons:type === 'pointermove' ? 1 : 0, button:type === 'pointermove' ? -1 : 0
                    }));
                }
            },{ once:true });
        },{ x2,y2 });
        await page.touchscreen.tap(x1,y1);
    }
}
export async function fillPanBrowser(browser, base, engine) {
    const page = await browser.newPage({ viewport:portrait });
    await page.goto(base + '/?view=fill');
    await loaded(page);
    await watchTaps(page);
    const center = await rect(page);
    const shifted = await drag(page,110,400,225,400);
    near(shifted.x-center.x,115,'Mouse drag follows the pointer');
    near(shifted.y,center.y,'Portrait pans only across the cropped axis');
    await checkTap(page,130,480);
    await openQuick(page);
    await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{ configurable:true,value:undefined }));
    await page.locator('#q-share').click();
    const shared = new URL(await page.locator('#q-link').inputValue());
    assert.equal(shared.searchParams.get('wallpaper'),'1');
    assert.ok(shared.searchParams.has('pan'),'A custom crop travels in the wallpaper URL');
    await page.goto(base + '/');
    await loaded(page);
    near((await rect(page)).x,shifted.x,'Saved crop on a plain visit');
    await page.reload();
    await loaded(page);
    near((await rect(page)).x,shifted.x,'Saved crop after reload');
    const fresh = await browser.newPage({ viewport:portrait });
    await fresh.goto(shared.href);
    await loaded(fresh);
    near((await rect(fresh)).x,shifted.x,'Copied Plash URL reproduces the crop in a fresh profile');
    const fraction = -shifted.x / (shifted.width - portrait.width);
    await fresh.setViewportSize({ width:510,height:710 });
    await fresh.waitForFunction(() => Math.abs(document.querySelector('#clearing').getBoundingClientRect().height - 710) < 1);
    const resized = await rect(fresh);
    near(-resized.x,(resized.width-510)*fraction,'A different screen retains the normalized crop');
    await fresh.close();

    const anchors = {};
    for (const name of ['center','meadow','lake']) {
        const initial = await chooseAnchor(page,name);
        anchors[name] = initial.x;
        const delta = name === 'meadow' ? -80 : 80;
        assert.ok(Math.abs((await drag(page,180,405,180+delta,405)).x-initial.x) > 40);
        near((await chooseAnchor(page,name)).x,initial.x,'Reselecting ' + name + ' clears custom panning');
    }
    assert.ok(anchors.lake < anchors.center && anchors.center < anchors.meadow);
    await chooseAnchor(page,'center');
    const canvas = page.locator('#clearing');
    assert.ok(await canvas.evaluate(el => el.tabIndex >= 0),'The cropped map can receive keyboard focus');
    await openQuick(page);
    const keptFocus = await page.evaluate(async () => {
        const panel = document.querySelector('#quick');
        const closed = new Promise(resolve => panel.addEventListener('close', resolve, { once:true }));
        document.querySelector('#q-close').click();
        const map = document.querySelector('#clearing');
        map.focus();
        await closed;
        return document.activeElement === map;
    });
    assert.ok(keptFocus, 'Closing Quick settings preserves a new focus on the map');
    await page.keyboard.press('ArrowRight');
    assert.ok((await rect(page)).x < center.x-1,'Right arrow looks farther right');
    await page.keyboard.press('ArrowLeft');
    near((await rect(page)).x,center.x,'Opposite arrows return to the same point');
    for (let i=0; i<5; i++) await drag(page,50,445,350,445);
    near((await rect(page)).x,0,'Dragging stops at the west edge');
    for (let i=0; i<5; i++) await drag(page,350,445,50,445);
    const east = await rect(page);
    near(east.x+east.width,portrait.width,'Dragging stops at the east edge');

    await page.setViewportSize({ width:1440,height:460 });
    const wide = await chooseAnchor(page,'center');
    const moved = await drag(page,620,130,620,215);
    near(moved.y-wide.y,85,'A wide window pans vertically');
    near(moved.x,wide.x,'Vertical drag keeps the horizontal origin');
    await openQuick(page);
    const box = await page.locator('#quick').boundingBox();
    await page.mouse.move(box.x + box.width/2, box.y + box.height/2);
    await page.mouse.wheel(0,200);
    await page.waitForFunction(() => document.querySelector('#q-page').scrollTop > 0);
    near((await rect(page)).y,moved.y,'The panel scrolls independently of the map');
    await page.close();

    const touch = await browser.newPage({ viewport:portrait,hasTouch:true,isMobile:true,deviceScaleFactor:2 });
    await touch.goto(base + '/?wallpaper=1&controls=0&view=fill');
    await loaded(touch);
    assert.ok(await touch.locator('#quick-trigger').isHidden());
    await watchTaps(touch);
    const before = await rect(touch);
    await swipe(engine,touch,240,425,135,425);
    near((await rect(touch)).x-before.x,-105,'A single touch drags the wallpaper');
    await checkTap(touch,145,475,true);
    await touch.close();
    console.log(engine, 'passed Fill drag, touch, keyboard, bounds, presets, persistence and Plash sharing');
}

if (import.meta.main) {
    const engine = process.argv[2] ?? 'chromium';
    assert.ok(['chromium', 'webkit'].includes(engine), 'Choose chromium or webkit.');
    const root = fileURLToPath(new URL('../', import.meta.url));
    const server = spawn('python3', ['scripts/serve.py', '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
    let browser;
    try {
        const [chunk] = await once(server.stdout,'data');
        const base = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
        browser = await ({ chromium,webkit }[engine]).launch();
        await fillPanBrowser(browser,base,engine);
    } finally {
        await browser?.close();
        server.kill();
    }
}
