import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const engine = process.argv[2] ?? 'chromium';
const file = await fs.readFile(new URL('../dist/trailer/clearing.mp4', import.meta.url));
const server = spawn('python3',['scripts/serve.py','--port','0'],{stdio:['ignore','pipe','inherit']});
let browser;
try {
    const base = (await once(server.stdout,'data'))[0].toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    browser = await ({chromium,webkit}[engine]).launch();
    for (const [mode,width,height] of [['whole',390,844],['ranges',1024,600],['file',568,320]]) {
        const page = await browser.newPage({viewport:{width,height},hasTouch:true});
        const errors = [];
        page.on('pageerror',err=>errors.push(String(err)));
        if (mode === 'ranges') await page.route('**/clearing.mp4', route => {
            const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range);
            if (!range) return route.continue();
            const start = Number(range[1]);
            const end = range[2] ? Math.min(file.length-1, Number(range[2])) : file.length-1;
            return route.fulfill({status:206, contentType:'video/mp4',
                headers:{'Accept-Ranges':'bytes','Content-Range':`bytes ${start}-${end}/${file.length}`},
                body:file.subarray(start,end+1)});
        });
        await page.goto(mode === 'file' ? new URL('../dist/trailer/index.html',import.meta.url).href : base+'/trailer/');
        const video = page.locator('video');
        await page.waitForFunction(()=>document.querySelector('video').readyState >= 1,null,{timeout:12000});
        const meta = await video.evaluate(v=>[v.paused,v.muted,v.videoWidth,v.videoHeight,Math.round(v.duration*10),new URL(v.currentSrc).protocol]);
        assert.deepEqual(meta,[true,false,1536,864,288,{whole:'blob:',ranges:'http:',file:'file:'}[mode]]);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
        await page.getByRole('button',{name:'Play trailer with music'}).tap();
        await page.waitForFunction(()=>document.querySelector('video').currentTime > .2);
        await video.evaluate(v=>{v.currentTime = 21;});
        await page.waitForFunction(()=>{
            const v = document.querySelector('video');
            return v.currentTime > 21.3 && !v.seeking && !v.paused && !v.muted;
        });
        assert.deepEqual(errors,[]);
        console.log(engine, mode, 'poster, playback and seek passed');
        await page.close();
    }
} finally {
    await browser?.close();
    server.kill();
}
