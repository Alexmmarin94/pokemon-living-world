// Run directly with `node tests/custom-zoom-browser.mjs chromium` (or `webkit`).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { observeViewer, residentPixel } from './resident-card-browser.mjs';

const desktop = { width: 1024, height: 600 };
const map = page => page.locator('#clearing').boundingBox();
const ready = page => page.locator('#clearing[data-ready=true]').waitFor();
const gear = page => page.locator('#quick-trigger').click();
const closeQuick = page => page.locator('#q-close').click();
const near = (a,b,what,tolerance=1.5) => assert.ok(Math.abs(a-b)<=tolerance, `${what}: ${a} vs ${b}`);
const worldPosition = (bounds, p) => ({x: (p.x-bounds.x)*512/bounds.width, y: (p.y-bounds.y)*300/bounds.height});
const midpoint = (a,b) => ({x:(a.x+b.x)/2, y:(a.y+b.y)/2});

async function open(page,url) {
    await page.goto(url);
    await ready(page);
}
async function copiedCamera(page) {
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
    await page.locator('#q-share').click();
    return new URL(await page.locator('#q-link').inputValue());
}
async function checkExtent(page, host, scale) {
    const width=Math.min(host.width,host.height*512/300)*scale;
    await page.waitForFunction(width=>Math.abs(document.querySelector('#clearing').getBoundingClientRect().width-width)<1.5,width);
    const box=await map(page),clip=await page.locator('#scene').boundingBox();
    near(box.height,box.width*300/512,'Sprites keep the pixel aspect ratio');
    near(clip.width,Math.min(host.width,box.width),'Scene clips uncovered horizontal travel');
    near(clip.height,Math.min(host.height,box.height),'Scene clips uncovered vertical travel');
    if(box.width<=host.width+1)near(box.x,(host.width-box.width)/2,'Uncropped horizontal axis is centered');
    else assert.ok(box.x<=1 && box.x+box.width>=host.width-1,'No blank space on a cropped horizontal axis');
    if(box.height<=host.height+1)near(box.y,(host.height-box.height)/2,'Uncropped vertical axis is centered');
    else assert.ok(box.y<=1 && box.y+box.height>=host.height-1,'No blank space on a cropped vertical axis');
    return box;
}
async function testDesktop(browser,base) {
    const page=await browser.newPage({viewport:desktop});
    try {
        await open(page,base+'/?seed=3042&time=13');
        const original=await map(page);
        await gear(page);
        const framing=page.locator('#q-view'),slider=page.getByRole('slider',{name:'Zoom',exact:true});
        assert.equal(await framing.inputValue(),'fit');
        assert.ok(await slider.isHidden());
        await framing.selectOption('zoom');
        assert.equal(await slider.inputValue(),'100');
        await framing.focus();
        await page.keyboard.press('Tab');
        assert.ok(await slider.evaluate(el=>el===document.activeElement),'The zoom slider follows the framing selector in keyboard order');
        await page.keyboard.press('ArrowRight');
        assert.equal(await slider.inputValue(),'101');
        assert.equal(await page.locator('#q-zoom-value').innerText(),'101%');
        await page.keyboard.press('End');
        assert.equal(await slider.inputValue(),'400');
        await page.locator('#q-anchor').selectOption('lake');
        const lake=await map(page);
        assert.ok(lake.x < -(lake.width-desktop.width)/2-20,'Lake focus moves the crop toward the water');
        await page.locator('#q-zoom-reset').focus();
        await page.keyboard.press('Enter');
        assert.equal(await slider.inputValue(),'100');
        const reset=await copiedCamera(page);
        assert.equal(reset.searchParams.get('view'),'zoom');
        assert.equal(Number(reset.searchParams.get('zoom')??1),1);
        assert.equal(reset.searchParams.get('anchor'),'center');
        assert.equal(reset.searchParams.has('pan'),false);
        await closeQuick(page);
        const fit=await map(page);
        for(const key of ['x','y','width','height'])near(fit[key],original[key],'Reset restores Whole scene '+key);

        // The landmark under the pointer must stay put during zoom even when it is off center.
        const at={x:720,y:390}, landmark=worldPosition(fit,at);
        await page.mouse.move(at.x,at.y);
        await page.mouse.wheel(0,-195);
        await page.waitForFunction(w=>document.querySelector('#clearing').getBoundingClientRect().width>w+20,fit.width);
        const magnified=await map(page), held=worldPosition(magnified,at);
        near(held.x,landmark.x,'Wheel preserved horizontal pointer focus',.8);
        near(held.y,landmark.y,'Wheel preserved vertical pointer focus',.8);
        await page.mouse.wheel(0,55);
        await page.waitForFunction(w=>document.querySelector('#clearing').getBoundingClientRect().width<w-2,magnified.width);
        const wheel=await map(page);
        // Arrow navigation changes only the crop, not the zoom level.
        await page.locator('#clearing').focus();
        await page.keyboard.press('ArrowRight');
        assert.ok((await map(page)).x<wheel.x-1);
        await gear(page);
        const share=await copiedCamera(page),zoom=Number(share.searchParams.get('zoom'));
        assert.ok(zoom>1 && zoom<4 && share.searchParams.has('pan'));
        assert.equal(share.searchParams.get('wallpaper'),'1');
        const saved=await map(page);
        await open(page,base+'/');
        for(const key of ['x','y','width','height'])near((await map(page))[key],saved[key],'Plain URL restores '+key);
        await page.reload();
        await ready(page);
        near((await map(page)).width,saved.width,'Reload preserves magnification');

        const fresh=await browser.newPage({viewport:desktop});
        try {
            await open(fresh,share.href);
            for(const key of ['x','y','width','height'])near((await map(fresh))[key],saved[key],'Copied Plash URL restores '+key);
        } finally {await fresh.close();}

        await open(page,base+'/?preview=encounter&view=zoom&zoom=3&anchor=meadow');
        await gear(page);
        await page.locator('#q-zoom-reset').click();
        await closeQuick(page);
        await open(page,base+'/');
        for(const key of ['x','y','width','height'])near((await map(page))[key],saved[key],'Preview does not overwrite ordinary '+key);

        await open(page,base+'/?view=zoom&zoom=2&anchor=center');
        // The wider and taller cases have spare space on opposite axes.
        for(const viewport of [desktop,{width:1920,height:1080},{width:390,height:844},{width:1400,height:400}]){
            await page.setViewportSize(viewport);
            await checkExtent(page,viewport,2);
        }
        const wide={width:1280,height:720};
        await page.setViewportSize(wide);
        await open(page,base+'/?view=zoom&zoom=1&anchor=center');
        const framed=await checkExtent(page,wide,1);
        assert.ok(framed.x>10,'Starting at 100% exposes the narrow woodland frame');
        await page.mouse.move(640,360);
        await page.mouse.wheel(0,-100);
        await page.waitForFunction(()=>document.querySelector('#clearing').getBoundingClientRect().width>=innerWidth);
        const oneNotch=await map(page);
        assert.ok(oneNotch.width/framed.width<1.10,'One notch covers the slim border in a fine increment');
        // Browsers report trackpad pinch as Ctrl+wheel. The focus is independent of
        // the cursor used for the previous ordinary wheel gesture.
        const trackpadAt={x:550,y:390}, trackpadFocus=worldPosition(oneNotch,trackpadAt);
        await page.mouse.move(trackpadAt.x,trackpadAt.y);
        await page.keyboard.down('Control');
        try {await page.mouse.wheel(0,-26);} finally {await page.keyboard.up('Control');}
        await page.waitForFunction(w=>document.querySelector('#clearing').getBoundingClientRect().width>w+10,oneNotch.width);
        const trackpad=await map(page), focal=worldPosition(trackpad,trackpadAt);
        near(focal.x,trackpadFocus.x,'Trackpad gesture pins X',.8);
        near(focal.y,trackpadFocus.y,'Trackpad gesture pins Y',.8);
        await page.locator('#clearing').focus();
        await page.keyboard.press('=');
        assert.ok((await map(page)).width>trackpad.width+10,'The focused map accepts keyboard zoom');
        await page.keyboard.press('-');
        near((await map(page)).width,trackpad.width,'Keyboard zoom reverses cleanly');

        await page.setViewportSize(desktop);
        for(const mode of ['fit','adapt','integer','fill']){
            await open(page,base+'/?view='+mode);
            const before=await map(page);
            await page.evaluate(()=>document.addEventListener('wheel',e=>{
                requestAnimationFrame(()=>window.lastWheelPrevented=e.defaultPrevented);
            },{once:true,capture:true}));
            await page.mouse.move(512,300);
            await page.mouse.wheel(0,-100);
            await page.waitForFunction(()=>window.lastWheelPrevented!==undefined);
            assert.equal(await page.evaluate(()=>window.lastWheelPrevented),false,mode+' leaves browser wheel handling alone');
            near((await map(page)).width,before.width,mode+' scene does not magnify on wheel');
        }
    } finally {await page.close();}
}

async function touchSession(page,engine) {
    // Playwright exposes multi-contact CDP input publicly for Chromium. Its pinned WebKit
    // driver exposes the same native Input method on its page-proxy session, while the
    // Playwright client only exposes tap(). Both routes deliver trusted browser events.
    return engine==='chromium' ? page.context().newCDPSession(page) : page._connection.toImpl(page).delegate._pageProxySession;
}
async function testTouch(browser,base,engine) {
    const viewport={width:800,height:500};
    const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:2});
    try {
        await observeViewer(page,base+'/?preview=encounter&seed=6954&view=zoom&zoom=1.6&notes=1');
        const sprite=await residentPixel(page,255);
        const original=await map(page), initialScale=await page.evaluate(()=>visualViewport.scale);
        const a={id:1,x:Math.round(sprite.x),y:Math.round(sprite.y)}, b={id:2,x:a.x+80,y:a.y};
        const anchor=worldPosition(original,midpoint(a,b));
        await page.evaluate(()=>{
            window.pinchTrace=[];
            for(const type of ['pointerdown','pointermove','pointerup','pointercancel']){
                document.addEventListener(type,e=>window.pinchTrace.push({type,id:e.pointerId,trusted:e.isTrusted,x:e.clientX,y:e.clientY}),true);
            }
        });
        const session=await touchSession(page,engine);
        const dispatch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
        try {
            await dispatch('touchStart',[a,b]);
            // Enlarge the distance by 50%, while also translating the midpoint (+12,+8).
            for(let step=1;step<=4;step++) {
                await dispatch('touchMove',[{...a,x:a.x-2*step,y:a.y+2*step},{...b,x:b.x+8*step,y:b.y+2*step}]);
            }
            const first={...a,x:a.x-8,y:a.y+8}, second={...b,x:b.x+32,y:b.y+8};
            // Native Chromium may resolve the protocol command before delivering coalesced moves.
            const delivered=point=>page.waitForFunction(p=>window.pinchTrace.some(e=>e.type==='pointermove' && Math.abs(e.x-p.x)<1 && Math.abs(e.y-p.y)<1),point);
            await delivered(first);
            await delivered(second);
            const pinched=await map(page), held=worldPosition(pinched,midpoint(first,second));
            near(pinched.width/original.width,1.5,'Map follows finger separation',.025);
            near(held.x,anchor.x,'Pinch tracks the moving midpoint horizontally',1.5);
            near(held.y,anchor.y,'Pinch tracks the moving midpoint vertically',1.5);
            near(await page.evaluate(()=>visualViewport.scale),initialScale,'Pinching the map does not magnify browser chrome',.01);
            await dispatch('touchEnd',[first]);
            const remaining={...second,x:second.x+26,y:second.y+18};
            await dispatch('touchMove',[remaining]);
            await delivered(remaining);
            const afterLift=await map(page);
            near(afterLift.width,pinched.width,'The remaining finger pans at the same scale');
            near(afterLift.x-pinched.x,26,'The remaining finger pans horizontally',2);
            near(afterLift.y-pinched.y,18,'The remaining finger pans vertically',2);
            await dispatch('touchEnd',[remaining]);
            assert.ok(await page.locator('#resident-card').isHidden(),'Pinching from Torchic never opens its note');
            assert.ok(await page.locator('#quick').isHidden(),'The two-finger gesture does not open settings');
            assert.equal(await page.evaluate(()=>window.noteReactions),0,'Gesture releases never count as a resident tap');
            const downs=await page.evaluate(()=>window.pinchTrace.filter(e=>e.type==='pointerdown'));
            assert.equal(new Set(downs.map(e=>e.id)).size,2);
            assert.ok(downs.every(e=>e.trusted),'The gesture used two independent trusted contacts');
            const tap=await residentPixel(page,255);
            await page.touchscreen.tap(tap.x,tap.y);
            await page.locator('#resident-card').getByRole('heading',{name:'Torchic'}).waitFor();
            assert.equal(await page.evaluate(()=>window.noteReactions),1,'A following deliberate tap selects the panned Pokémon');

            await open(page,base+'/?view=fit&seed=6954');
            const before=await map(page);
            await page.evaluate(()=>{
                window.touchDefaults=[];
                for(const t of ['touchstart','touchmove'])document.addEventListener(t,e=>{
                    requestAnimationFrame(()=>window.touchDefaults.push(e.defaultPrevented));
                },{capture:true,passive:true});
            });
            const canvas=page.locator('#clearing');
            assert.match(await canvas.evaluate(c=>getComputedStyle(c).touchAction),/auto|manipulation|pinch-zoom/);
            const left={id:1,x:365,y:250}, right={id:2,x:435,y:250};
            await dispatch('touchStart',[left,right]);
            for(let i=1;i<=10;i++)await dispatch('touchMove',[{...left,x:left.x-7*i},{...right,x:right.x+7*i}]);
            await dispatch('touchEnd',[{...left,x:left.x-70}]);
            await dispatch('touchEnd',[{...right,x:right.x+70}]);
            await page.waitForFunction(()=>window.touchDefaults.length>=1);
            assert.ok(await page.evaluate(()=>window.touchDefaults.every(cancelled=>!cancelled)),'Whole scene leaves touch gestures to the browser');
            // Headless WebKit delivers trusted contacts but has no OS magnification compositor.
            if(engine==='chromium')await page.waitForFunction(()=>visualViewport.scale>1.02);
            near((await map(page)).width,before.width,'Browser magnification leaves the application camera alone');
        } finally {if(engine==='chromium')await session.detach();}
    } finally {await page.close();}
}

async function testOffline(browser) {
    const context=await browser.newContext({viewport:desktop}),requests=[];
    await context.route(/^https?:\/\//,route=>{requests.push(route.request().url());return route.abort();});
    try {
        const local=await context.newPage();
        for(const entry of ['Pokemon-Living-World.html','plash/index.html']){
            await open(local,new URL('../'+entry,import.meta.url).href+'?view=zoom&zoom=2&anchor=center');
            await checkExtent(local,desktop,2);
            await gear(local);
            assert.equal(await local.locator('#q-zoom').inputValue(),'200');
            await local.locator('#q-zoom-reset').click();
            await closeQuick(local);
            await checkExtent(local,desktop,1);
        }
        assert.deepEqual(requests,[]);
    } finally {await context.close();}
}
export async function customZoomBrowser(browser,base,engine) {
    await testDesktop(browser,base);
    await testTouch(browser,base,engine);
    await testOffline(browser);
    console.log(engine+' passed Custom zoom, moving pinch midpoint, retained touch, wheel focus, keyboard, framing, persistence and offline Plash');
}
if(import.meta.main) {
    const engine=process.argv[2]??'chromium';
    if(!['chromium','webkit'].includes(engine))throw Error('Choose chromium or webkit.');
    const root=fileURLToPath(new URL('../',import.meta.url));
    const server=spawn('python3',['scripts/serve.py','--port','0'],{cwd:root,stdio:['ignore','pipe','inherit']});
    let browser;
    try {
        const [chunk]=await once(server.stdout,'data');
        const base=chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
        browser=await ({chromium,webkit}[engine]).launch({headless:true,
            ...(process.env.WORLD_BROWSER_EXECUTABLE?{executablePath:process.env.WORLD_BROWSER_EXECUTABLE}:{})});
        await customZoomBrowser(browser,base,engine);
    } finally {await browser?.close();server.kill();}
}
