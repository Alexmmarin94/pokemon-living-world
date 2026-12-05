// Feed identical actors, ambient settings, simulation time and camera to both releases.
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { chromium } from 'playwright';
const root = path.resolve(process.argv[2] || '.');
const server = spawn('python3',['scripts/serve.py','--port','0'],{cwd:root,stdio:['ignore','pipe','inherit']});
let browser;
try {
    const [chunk] = await once(server.stdout,'data');
    const base = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    const html = (await fs.readFile(root+'/dist/index.html','utf8')).replace(/<script type="module"[^>]*><\/script>/g,'');
    browser = await chromium.launch();
    const page = await browser.newPage({viewport:{width:1024,height:600},deviceScaleFactor:1});
    await page.route('**/measure.html', route=>route.fulfill({contentType:'text/html',body:html}));
    for (const [hour, weather] of [[13,'clear'],[22,'clear'],[13,'rain']]) {
        await page.goto(base+'/measure.html');
        const measures=await page.evaluate(async ({hour,weather})=>{
            const [{Assets},{Renderer},{World,STEP},{settings}] = await Promise.all(['assets','renderer','world','settings'].map(m=>import('/modules/'+m+'.js')));
            const assets=await Assets.load(), cfg=settings({seed:4101,time:'fixed',hour,weather});
            const w=new World(assets.map,assets.species,cfg,0);
            w.residents.length=0;
            const agents=[[25,100,150],[43,202,220],[133,200,100],[7,275,175],[129,385,142],[194,410,182],[276,220,85]];
            for(const [id,x,y] of agents){
                const s=assets.species.find(s=>s.id===id);
                const a=w.spawn(id===276?'air':id===129||id===194?'water':'land',false,s,undefined,true);
                if(!a)throw Error('Missing fixture actor '+id);
                a.x=x; a.y=y; a.prev={x,y};
                await assets.ready(s,'walk');
            }
            const c=document.querySelector('#clearing'),r=new Renderer(c,assets,4101);r.resize();
            const render=[],frame=[];
            for(let repeat=0;repeat<3;repeat++){
                const samples=[],interval=[];let last;
                for(let i=0;i<130;i++){
                    await new Promise(resolve=>requestAnimationFrame(resolve));
                    w.time+=1/30;
                    const now=performance.now(); r.draw(w,(i%8)/8);
                    if(i>=30){samples.push(performance.now()-now);interval.push(now-last);}
                    last=now;
                }
                samples.sort((a,b)=>a-b);interval.sort((a,b)=>a-b);render.push(samples[94]);frame.push(interval[94]);
            }
            const cpu=[];
            for(let rep=0;rep<4;rep++){
                const ordinary=new World(assets.map,assets.species,cfg,0);
                const start=performance.now();
                for(let i=0;i<3600/STEP;i++)ordinary.step(STEP,(ordinary.time+STEP)*1000);
                if(rep)cpu.push(performance.now()-start);
            }
            return {hour,weather,drawP95Ms:render,frameIntervalP95Ms:frame,simulationMsPerHour:cpu};
        },{hour,weather});
        console.log(JSON.stringify(measures));
    }
}finally{await browser?.close();server.kill();}
