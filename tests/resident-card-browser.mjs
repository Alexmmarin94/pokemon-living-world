// Real pointer actions against the built viewer. Run directly or through tests/browser.mjs.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { swipe } from './fill-pan-browser.mjs';

const field = page => page.locator('#resident-card');
const waitForCard = async (page, name) => {
    await field(page).getByRole('heading', { name, exact:true }).waitFor({ timeout:4000 });
    assert.ok((await field(page).locator('.resident-note').innerText()).trim().length > 8, name + ' has a field note');
};
const hidden = page => field(page).waitFor({ state:'hidden', timeout:4000 });
async function open(page, base, query) {
    await loadViewer(page, base + '/?seed=6954&time=13&weather=clear&' + query);
}
async function loadViewer(page, url) {
    await page.goto(url);
    await page.locator('#clearing[data-ready=true]').waitFor();
    await page.evaluate(async () => {
        const {Renderer}=await import('/modules/renderer.js');
        const {World}=await import('/modules/world.js');
        const draw=Renderer.prototype.draw, react=World.prototype.react;
        window.noteReactions=0;
        World.prototype.react=function(...args){
            window.noteReactions++;
            return react.apply(this,args);
        };
        Renderer.prototype.draw=function(w,f){
            window.noteFrame={renderer:this,world:w,f};
            return draw.call(this,w,f);
        };
    });
    await page.waitForFunction(()=>window.noteFrame);
}
async function pointOnMap(page,x,y) {
    const box=await page.locator('#clearing').boundingBox();
    return {x:box.x+(x+.5)*box.width/512,y:box.y+(y+.5)*box.height/300};
}
// Find the central opaque body pixel that actually changed the displayed frame.
// This independent oracle deliberately never calls the application's picking API.
async function spritePoint(page,id,required=true) {
    const point=await page.evaluate(id=>{
        const {renderer,world,f}=window.noteFrame;
        const ctx=renderer.ctx,canvas=ctx.canvas;
        const paint=()=>renderer.draw(world,f);
        const pixels=()=>ctx.getImageData(0,0,canvas.width,canvas.height).data;
        paint();
        const withActor=pixels(),imageDraw=ctx.drawImage;
        let strongest;
        ctx.drawImage=function(image,...args){
            const filename=image.src?.split('/').pop()??'';
            if(filename.startsWith(id+'-') && this.globalAlpha>.50 && args.length===8){
                const [,,,,x,y,width,height]=args;
                if(!strongest||width*height>strongest.width*strongest.height)strongest={x,y,width,height};
                return;
            }
            return imageDraw.call(this,image,...args);
        };
        let without;
        try { paint(); without=pixels(); }
        finally { ctx.drawImage=imageDraw; paint(); }
        if(!strongest)return;
        const r=strongest,box=canvas.getBoundingClientRect(),points=[];
        for(let y=Math.max(0,Math.floor(r.y));y<Math.min(300,r.y+r.height);y++){
            for(let x=Math.max(0,Math.floor(r.x));x<Math.min(512,r.x+r.width);x++){
                const i=4*(y*512+x);
                const change=Math.abs(withActor[i]-without[i])+Math.abs(withActor[i+1]-without[i+1])+Math.abs(withActor[i+2]-without[i+2]);
                if(change<36)continue;
                const px=box.x+(x+.5)*box.width/512,py=box.y+(y+.5)*box.height/300;
                if(px<2||px>=innerWidth-2||py<2||py>=innerHeight-2||document.elementFromPoint(px,py)!==canvas)continue;
                points.push({x,y,px,py});
            }
        }
        if(!points.length)return;
        const mid=points.reduce((p,q)=>({x:p.x+q.x/points.length,y:p.y+q.y/points.length}),{x:0,y:0});
        const nearest=points.sort((a,b)=>Math.hypot(a.x-mid.x,a.y-mid.y)-Math.hypot(b.x-mid.x,b.y-mid.y))[0];
        return {x:nearest.px,y:nearest.py};
    },id);
    if(required)assert.ok(point,'A separately visible body pixel for species '+id);
    return point;
}
async function select(page,id,name,touch=false){
    const p=await spritePoint(page,id);
    if(touch)await page.touchscreen.tap(p.x,p.y);
    else await page.mouse.click(p.x,p.y);
    await waitForCard(page,name);
    assert.equal(await field(page).getAttribute('data-species'),String(id));
    const feedback=await page.evaluate(()=>{
        const { renderer }=window.noteFrame;
        const {subject,partner,symbol}=renderer.greeting??{};
        return {id:subject?.species.id,marks:renderer.marks.length,pair:!!partner,symbol,
            eating:subject?.state==='eat',compact:renderer.marks.every(b=>b.width<=11&&b.height<=13)};
    });
    assert.equal(feedback.id,id,'Every note and its mark refer to the same visitor');
    assert.equal(feedback.symbol,feedback.eating?'surprise':'question');
    assert.ok(feedback.compact,'Tap reactions reserve space for only the unboxed glyph');
    assert.equal(feedback.marks,feedback.pair?2:1,'One mark and, during a chat, one surprised reply');
    return p;
}
async function checkLoupe(page) {
    const badge=field(page).getByRole('button',{name:/Shiny/});
    const original=await field(page).boundingBox();
    await badge.click();
    assert.equal(await badge.getAttribute('aria-pressed'),'true');
    const picture=field(page).getByRole('img',{name:/Shiny/});
    assert.ok(await picture.isVisible());
    assert.ok(await picture.evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v)));
    assert.deepEqual(await field(page).boundingBox(),original,'A close-up leaves the card and camera in place');
    await badge.click();
    assert.equal(await badge.getAttribute('aria-pressed'),'false');
    assert.ok(await field(page).locator('.resident-note').isVisible());
}
async function checkSparkles(page) {
    const bursts=await page.evaluate(()=>{
        const {renderer:r}=window.noteFrame;
        const a=r.greeting.subject, first=r.firstSeen.get(a);
        const context=r.ctx, fill=context.fillRect;
        let visible=false;
        context.fillRect=()=>{visible=true;};
        const sample=rest=>{
            const starts=[];
            let last=false;
            for(let i=0;i<90*8;i++){
                visible=false;
                r.shine(a,first+i/8,rest);
                if(visible&&!last)starts.push(i/8);
                last=visible;
            }
            return starts;
        };
        try { return [sample(false),sample(true)]; }
        finally { context.fillRect=fill; }
    });
    for (const [i,starts] of bursts.entries()) {
        assert.ok(starts.length>=2&&starts[0]<2,'A shiny glints on arrival and again later');
        const period=i?36:14;
        for(let j=1;j<starts.length;j++)assert.ok(starts[j]-starts[j-1]>=period&&starts[j]-starts[j-1]<=period+8);
    }
}
async function fits(page) {
    const r=await field(page).boundingBox(),v=page.viewportSize();
    assert.ok(r&&r.x>=-.5&&r.y>=-.5&&r.x+r.width<=v.width+.5&&r.y+r.height<=v.height+.5,
        'The whole field note fits within the viewport: '+JSON.stringify({r,v}));
    const close=field(page).getByRole('button',{name:'Close field note'});
    assert.ok(await close.isVisible());
}
async function compactCard(page) {
    const layout = await field(page).evaluate(async card => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const { width, height, offsetLeft, offsetTop, scale } = visualViewport;
        const rect = card.getBoundingClientRect();
        const close = card.querySelector('.note-close').getBoundingClientRect();
        const font = parseFloat(getComputedStyle(card.querySelector('.resident-note')).fontSize);
        return {
            width: rect.width,
            share: [rect.width / width, rect.height / height],
            inside: rect.left >= offsetLeft && rect.top >= offsetTop &&
                rect.right <= offsetLeft + width && rect.bottom <= offsetTop + height,
            close: [close.width * scale, close.height * scale],
            font: font * close.width * scale / 44
        };
    });
    assert.ok(layout.inside, 'The card fits inside the visible portion of the page: ' + JSON.stringify(layout));
    assert.ok(layout.share[0] <= .63 && layout.share[1] <= .53, 'The card leaves most of the view free: ' + JSON.stringify(layout.share));
    assert.ok(layout.close.every(size => size >= 43.9), 'The close button keeps a full-sized touch target');
    assert.ok(layout.font >= 13, 'The description stays readable');
    return layout;
}
async function pause(page){
    await page.locator('#quick-trigger').click();
    await page.locator('#q-pause').click();
    await page.locator('#q-close').click();
}
async function seekVisit(page,id,age){
    await page.evaluate(({id,age})=>{
        const {world,renderer}=window.noteFrame;
        for(let tick=0;tick<640;tick++){
            const active=world.specials.active;
            if(active?.actor.species.id===id&&active.age>=age)break;
            world.step(.125,Date.now()+tick*125);
        }
        const active=world.specials.active;
        if(active?.actor.species.id!==id||active.age<age)throw Error('Missing prepared visitor '+id);
        renderer.draw(world,.5);
    },{id,age});
}
async function checkQuickOrder(page) {
    const order=await page.evaluate(()=>{
        const weather=document.querySelector('#q-weather').closest('section');
        const invite=document.querySelector('#q-pick');
        const view=document.querySelector('#q-view').closest('section');
        const [w,i,v]=[weather,invite,view].map(el=>el.getBoundingClientRect());
        return {
            neighbors:weather.nextElementSibling===invite&&invite.nextElementSibling===view,
            onScreen:w.bottom<=i.top+1&&i.bottom<=v.top+1
        };
    });
    assert.deepEqual(order,{neighbors:true,onScreen:true},'Invite immediately follows Weather and precedes View in DOM and layout');
    await page.locator('#q-weather button').last().focus();
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('#q-pick').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('#q-view').evaluate(el=>el===document.activeElement));
}
async function anyResidentNote(page) {
    const species=await page.evaluate(()=>window.noteFrame.world.residents.map(a=>[a.species.id,a.species.name]));
    for(const [id,name] of species){
        const p=await spritePoint(page,id,false);
        if(!p)continue;
        await page.mouse.click(p.x,p.y);
        await waitForCard(page,name);
        return field(page).locator('.resident-note');
    }
    assert.fail('Expected a painted resident in the ordinary seeded habitat');
}
async function checkLanguage(page,browser,base){
    const quick=page.locator('#quick-trigger'),language=page.getByLabel('Field note language');
    const done=page.locator('#q-close');
    await loadViewer(page,base+'/?seed=333&time=13&weather=rain');
    await quick.click();
    await page.locator('#q-weather button[value=mist]').click();
    await done.click();
    await open(page,base,'preview=orchard');
    assert.match(await page.evaluate(()=>navigator.language),/^es\b/);
    await pause(page);
    await select(page,255,'Torchic');
    const note=field(page).locator('.resident-note'),english=await note.innerText();
    assert.equal(await note.getAttribute('lang'),'en','A new Spanish-locale browser starts with English field notes');
    assert.match(english,/warmth|belly/i);
    await quick.click();
    await checkQuickOrder(page);
    assert.equal(await language.inputValue(),'en');
    assert.equal(await language.locator('option[value=es]').innerText(),'Español');
    await language.selectOption('es');
    await done.click();
    await select(page,255,'Torchic');
    assert.equal(await note.getAttribute('lang'),'es');
    const spanish=await note.innerText();
    assert.notEqual(spanish,english);
    assert.match(spanish,/calor|barriga/i,'The Spanish note describes Torchic’s warmth in its belly');
    await quick.click();
    await language.selectOption('en');
    await done.click();
    await select(page,255,'Torchic');
    assert.equal(await note.innerText(),english);
    assert.equal(await note.getAttribute('lang'),'en');

    // A preference changed inside an isolated demo may outlive that demo; its seed and
    // weather must never replace those in the ordinary habitat.
    await quick.click();
    await language.selectOption('es');
    await done.click();
    await loadViewer(page,base+'/');
    const ordinary=await page.evaluate(()=>({seed:window.noteFrame.world.cfg.seed,weather:window.noteFrame.world.cfg.weather}));
    assert.deepEqual(ordinary,{seed:333,weather:'mist'});
    await loadViewer(page,page.url());
    await quick.click();
    assert.equal(await language.inputValue(),'es','The selection survives reloading the ordinary viewer');
    // Capture what was sent to the clipboard, then check the embedded browser's
    // selectable-text fallback produces exactly the same URL.
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{
        configurable:true,value:{writeText:async url=>{ window.writtenPlashURL=url; }}
    }));
    await page.locator('#q-share').click();
    const copied=await page.evaluate(()=>window.writtenPlashURL);
    assert.ok(copied,'The copy button wrote a URL');
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
    await page.locator('#q-share').click();
    const link=page.getByRole('textbox',{name:'Plash URL'});
    await link.waitFor();
    assert.equal(await link.inputValue(),copied);
    assert.equal(new URL(copied).searchParams.get('noteLanguage'),'es');
    const fresh=await browser.newPage({locale:'en-US',viewport:{width:1024,height:600}});
    try {
        await loadViewer(fresh,copied);
        await pause(fresh);
        const sharedNote=await anyResidentNote(fresh);
        assert.equal(await sharedNote.getAttribute('lang'),'es','A fresh recipient sees Spanish from the copied Plash URL');
        assert.match(await sharedNote.innerText(),/\b(el|la|los|su|sus|una|un|del|cerca)\b/i);
    } finally { await fresh.close(); }
}
export async function residentCardBrowser(browser,base){
    const page=await browser.newPage({locale:'es-ES',viewport:{width:1024,height:600}});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    try {
        await open(page,base,'preview=orchard');
        await hidden(page);
        await select(page,255,'Torchic');
        await field(page).locator('.resident-note').click();
        await waitForCard(page,'Torchic');
        await select(page,129,'Magikarp');
        assert.equal(await field(page).getAttribute('data-habitat'),'lake');
        assert.equal(await field(page).count(),1,'Switching replaces the open note');
        await field(page).getByRole('button',{name:'Close field note'}).click();
        await hidden(page);

        await select(page,258,'Mudkip');
        await page.keyboard.press('Escape');
        await hidden(page);
        await select(page,255,'Torchic');
        const water=await pointOnMap(page,454,194);
        await page.mouse.click(water.x,water.y);
        await hidden(page);
        await select(page,129,'Magikarp');
        const grass=await pointOnMap(page,160,197);
        await page.mouse.click(grass.x,grass.y);
        await hidden(page);
        await page.locator('#quick-trigger').click();
        await page.locator('#q-notes').uncheck();
        await page.locator('#q-close').click();
        const torchic=await spritePoint(page,255);
        const beforeReaction=await page.evaluate(()=>window.noteReactions);
        await page.mouse.click(torchic.x,torchic.y);
        await hidden(page);
        assert.equal(await page.evaluate(()=>window.noteReactions),beforeReaction+1,'Ordinary tap reactions still run with field notes disabled');

        await open(page,base,'preview=encounter&view=integer&notes=1');
        await page.setViewportSize({width:900,height:800});
        await pause(page);
        const stoppedAt=await page.evaluate(()=>window.noteFrame.world.time);
        await select(page,133,'Eevee');
        assert.deepEqual(await page.evaluate(()=>{
            const {subject,partner}=window.noteFrame.renderer.greeting;
            return [partner.species.name,subject.partner===partner.uid&&partner.partner===subject.uid];
        }),['Torchic',true]);
        await fits(page);
        const frame=await page.locator('#clearing').boundingBox();
        assert.ok(frame.y>30);
        await page.mouse.click(15,frame.y/2);
        await hidden(page);
        assert.equal(await page.evaluate(()=>window.noteFrame.world.time),stoppedAt,'Inspecting a paused frame leaves world time unchanged');

        await select(page,194,'Wooper');
        assert.equal(await field(page).getAttribute('data-habitat'),'lake','An amphibian in the pond gets a lake header');
        await page.setViewportSize({width:1024,height:600});
        for(const [preview,id,name,age] of [['gyarados',130,'Gyarados',6],['legendary-run',243,'Raikou',2.4],['legendary-flight',144,'Articuno',5.2]]){
            await open(page,base,'preview='+preview+'&species='+id+'&notes=1');
            await pause(page);
            await seekVisit(page,id,age);
            await select(page,id,name);
            assert.equal(await field(page).getAttribute('data-habitat'),id===144?'sky':id===130?'lake':'meadow');
        }
        await open(page,base,'preview=mew&notes=1');
        await pause(page);
        await page.evaluate(()=>{
            const {world,renderer}=window.noteFrame;
            for(let tick=0;tick<800;tick++){
                const mew=world.residents.find(a=>a.species.id===151);
                if(mew&&mew.x>110&&mew.x<402)break;
                world.step(.125,Date.now()+tick*125);
            }
            renderer.draw(world,.5);
        });
        await select(page,151,'Mew');
        await open(page,base,'preview=signature&species=831&scene=P-14&shinyChance=1&notes=1');
        await pause(page);
        await select(page,831,'Wooloo');
        assert.equal(await field(page).getAttribute('data-shiny'),'true');
        assert.equal(await field(page).locator('.resident-shiny').innerText(),'Shiny');
        await checkSparkles(page);
        await checkLoupe(page);
        await open(page,base,'preview=encounter&notes=0&controls=0');
        const eevee=await spritePoint(page,133);
        await page.mouse.click(eevee.x,eevee.y);
        await hidden(page);
        assert.equal(await page.evaluate(()=>window.noteReactions),1);
    } finally { await page.close(); }

    const localePage=await browser.newPage({locale:'es-ES',viewport:{width:1024,height:600}});
    localePage.on('pageerror',e=>errors.push(String(e)));
    try { await checkLanguage(localePage,browser,base); } finally { await localePage.close(); }

    const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    const touch=await mobile.newPage();
    touch.on('pageerror',e=>errors.push(String(e)));
    try {
        await open(touch,base,'preview=encounter&view=fill&anchor=center&notes=1');
        const previous=await touch.locator('#clearing').boundingBox();
        const at=await spritePoint(touch,255);
        await swipe(browser.browserType().name(),touch,at.x,at.y,at.x+52,at.y);
        const moved=await touch.locator('#clearing').boundingBox();
        assert.ok(moved.x-previous.x>40,'Dragging from a Pokémon pans the crop');
        await hidden(touch);
        await select(touch,255,'Torchic',true);
        await fits(touch);
        await touch.setViewportSize({width:320,height:480});
        await fits(touch);
        await field(touch).getByRole('button',{name:'Close field note'}).tap();
        await hidden(touch);

        await open(touch,base,'preview=encounter&view=fit&notes=1&noteLanguage=es');
        await pause(touch);
        await select(touch,255,'Torchic',true);
        const whole = await compactCard(touch);
        if (browser.browserType().name() === 'chromium') {
            const cdp = await mobile.newCDPSession(touch);
            try {
                for (const scale of [2,3]) {
                    await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:scale});
                    await touch.waitForFunction(value => visualViewport.scale === value,scale);
                    await compactCard(touch);
                    await waitForCard(touch,'Torchic');
                }
                await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});
            } finally { await cdp.detach(); }
        }

        await open(touch,base,'preview=encounter&view=zoom&zoom=3&anchor=center&notes=1&noteLanguage=es&shinyChance=1');
        await pause(touch);
        await select(touch,255,'Torchic',true);
        const zoomed = await compactCard(touch);
        assert.ok(await touch.evaluate(()=>{
            const card=document.querySelector('#resident-card').getBoundingClientRect();
            const {renderer}=window.noteFrame, map=renderer.canvas.getBoundingClientRect();
            return renderer.marks.length===2 && renderer.marks.every(b=>
                card.bottom<=map.top+b.y*map.height/300 || card.top>=map.top+(b.y+b.height)*map.height/300 ||
                card.right<=map.left+b.x*map.width/512 || card.left>=map.left+(b.x+b.width)*map.width/512);
        }),'The compact card leaves both reactions visible at 3× zoom');
        await checkLoupe(touch);
        assert.ok(zoomed.width < whole.width * .94, 'Close crops get a narrower card');
        await select(touch,133,'Eevee',true);
        assert.equal(await field(touch).count(),1,'Tapping another Pokémon directly replaces the compact card');
        await touch.setViewportSize({width:320,height:226});
        const note = field(touch).locator('.resident-note');
        const close = field(touch).getByRole('button',{name:'Close field note'});
        await touch.waitForFunction(() => {
            const text = document.querySelector('#resident-card .resident-note');
            return text?.tabIndex === 0 && text.scrollHeight > text.clientHeight;
        });
        await compactCard(touch);
        await note.focus();
        const header = await close.boundingBox();
        await touch.keyboard.press('End');
        await touch.waitForFunction(() => {
            const text = document.querySelector('#resident-card .resident-note');
            return text.scrollHeight - text.clientHeight - text.scrollTop < 2;
        });
        assert.deepEqual(await close.boundingBox(),header,'Reading the end keeps the close button in place');
        await close.tap();
        await hidden(touch);
    } finally { await mobile.close(); }
    assert.deepEqual(errors,[]);
}

export { loadViewer as observeViewer, spritePoint as residentPixel };

if(import.meta.main){
    const engine=process.argv[2]??'chromium';
    if(!['chromium','webkit'].includes(engine))throw Error('Choose chromium or webkit.');
    const root=fileURLToPath(new URL('../',import.meta.url));
    const server=spawn('python3',['scripts/serve.py','--port','0'],{cwd:root,stdio:['ignore','pipe','inherit']});
    let browser;
    try{
        const [chunk]=await once(server.stdout,'data');
        const base=chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
        browser=await ({chromium,webkit}[engine]).launch({headless:true,
            ...(process.env.WORLD_BROWSER_EXECUTABLE?{executablePath:process.env.WORLD_BROWSER_EXECUTABLE}:{})});
        await residentCardBrowser(browser,base);
        console.log('Resident field notes passed in '+engine);
    }finally{await browser?.close();server.kill();}
}
