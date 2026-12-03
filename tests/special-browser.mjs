import assert from 'node:assert/strict';
import path from 'node:path';
export async function specialBrowser(browser,base,output,errors) {
    const page=await browser.newPage({viewport:{width:1024,height:600},deviceScaleFactor:1});
    page.on('pageerror',e=>errors.push(String(e)));
    await page.route('**/special-capture.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body><main><canvas></canvas></main></body></html>'}));
    try {
        // Exercise the real entry point as well as controlled scene captures.
        await page.goto(base+'/special-capture.html');
        const saved = {'living-world.settings.v2': JSON.stringify({seed:321,shinyChance:0}), 'living-world.habitat.v1': JSON.stringify({sentinel:true})};
        await page.evaluate(saved => {for(const [key,value] of Object.entries(saved))localStorage.setItem(key,value);}, saved);
        for(const query of ['preview=gyarados&shinyChance=1','preview=legendary-run&species=245','season=autumn','preview=wetland']) {
            await page.goto(base+'/?'+query+'&seed=5200&time=13&weather=clear');
            await page.locator('canvas[data-ready="true"]').waitFor();
            await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
            const actual=await page.evaluate(keys => Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)])),Object.keys(saved));
            assert.deepEqual(actual,saved,'Isolated viewer demos must not overwrite normal saved progress');
        }
        for(const id of [130,243,244,245])for(const shiny of [false,true])for(const north of (id===130?[false]:[false,true])) {
            await page.goto(base+'/special-capture.html');
            await page.evaluate(async ({id,shiny,north})=>{
                const [{Assets},{World},{Renderer},{settings}]=await Promise.all([import('/modules/assets.js'),import('/modules/world.js'),import('/modules/renderer.js'),import('/modules/settings.js')]);
                const assets=await Assets.load(),cfg=settings({seed:5200,time:'fixed',hour:13,weather:'clear',shinyChance:shiny?1:0});
                const world=new World(assets.map,assets.species,cfg,1796299200000,new Set(assets.species.map(s=>s.id)));
                world.residents.length=0;
                const observer=world.spawn(id===130?'water':'land',true,assets.species.find(s=>s.id===(id===130?258:25)));
                if(id===130) {
                    const fish=world.spawn('water',true,assets.species.find(s=>s.id===129));
                    Object.assign(fish,{x:390,y:155,prev:{x:390,y:155},path:[],state:'idle',timeLeft:20});
                    const land=world.spawn('land',true,assets.species.find(s=>s.id===25));
                    Object.assign(land,{x:280,y:161,prev:{x:280,y:161},path:[],state:'idle',timeLeft:20});
                }
                if(observer){observer.x=observer.prev.x=id===130?420:176;observer.y=observer.prev.y=id===130?174:120;observer.path=[];observer.timeLeft=20;}
                if(!world.specials.start(world,id,false,north))throw Error('Special preview could not start');
                const actorSpecies=assets.species.find(s=>s.id===id);
                for(const a of [{species:actorSpecies},...world.residents])for(const key of ['walk','idle','swim','shinySwim','shiny','shinyIdle','rearUp','shinyRearUp'])await assets.ready(a.species,key);
                const renderer=new Renderer(document.querySelector('canvas'),assets,cfg.seed);renderer.resize();
                window.capture={world,renderer};renderer.draw(world,0);
            },{id,shiny,north});
            for(const tick of [0.5,1.5]) {
                await page.evaluate(tick=>{
                    const {world,renderer}=window.capture;
                    while(world.time<tick)world.step(.125,1796299200000+world.time*1000);
                    renderer.draw(world,0);
                },tick);
                if(!shiny&&!north)await page.screenshot({path:path.join(output,`${id}-preparation-${tick}.png`)});
            }
            let previous=await page.evaluate(()=>{
                const {world,renderer}=window.capture;
                for(let i=0;i<240&&!world.specials.active;i++)world.step(.125,1796299200000+world.time*1000);
                if(!world.specials.active)throw Error('Preparation did not clear the scene');
                window.capture.actor=world.specials.active.actor;renderer.draw(world,0);
                return world.specials.active.age;
            });
            for(const seconds of (id===130?[4,6,9,11,12.5]:[1,2.5,4,5.5])) {
                const result=await page.evaluate(({seconds,previous})=>{
                    const {world,renderer,actor}=window.capture;
                    for(let i=0;i<Math.round((seconds-previous)/.125);i++)world.step(.125,1796299200000+world.time*1000);
                    renderer.draw(world,0);
                    return {active:!!world.specials.active,shiny:actor.shiny,natural:[world.specials.naturalLake,world.specials.naturalRunners],position:[actor.x,actor.y]};
                },{seconds,previous});previous=seconds;
                assert.equal(result.shiny,shiny);assert.deepEqual(result.natural,[0,0]);
                if(seconds===(id===130?12.5:5.5))assert.equal(result.active,false);
                if((id===130&&[4,6,9].includes(seconds))||(id!==130&&seconds===2.5))await page.screenshot({path:path.join(output,`${id}-${shiny?'shiny':'normal'}-${north?'north':'south'}-${seconds}.png`)});
            }
        }
        // Missing shiny variants are exercised through their real actor poses.
        for(const id of [509,590,692,714,151]) {
            await page.goto(base+'/special-capture.html');
            await page.evaluate(async id=>{
                const [{Assets},{World},{Renderer},{settings}]=await Promise.all([import('/modules/assets.js'),import('/modules/world.js'),import('/modules/renderer.js'),import('/modules/settings.js')]);
                const assets=await Assets.load(),cfg=settings({seed:5200,time:'fixed',hour:13,weather:'clear',shinyChance:1});
                const world=new World(assets.map,assets.species,cfg,1796299200000,new Set(assets.species.map(s=>s.id)));world.residents.length=0;
                const species=assets.species.find(s=>s.id===id),lane=species.abilities.includes('fly')?'air':species.abilities.includes('swim')?'water':'land';
                const actor=world.spawn(lane,true,species);
                if(!actor?.shiny)throw Error('Missing forced shiny');
                if(lane!=='air'){actor.x=actor.prev.x=lane==='water'?390:220;actor.y=actor.prev.y=160;actor.path=[];actor.timeLeft=10;}
                else for(let i=0;i<24;i++)world.step(.125,1796299200000+i*125);
                for(const key of ['shiny','shinyIdle','shinyFly','shinySleep'])await assets.ready(species,key);
                const renderer=new Renderer(document.querySelector('canvas'),assets,cfg.seed);renderer.resize();renderer.draw(world,0);
            },id);
            await page.screenshot({path:path.join(output,`${id}-shiny.png`)});
        }
        // Render the supplied swim sheets in both directions and palettes.
        await page.goto(base+'/special-capture.html');
        await page.evaluate(async ()=>{
            const [{Assets},{World},{Renderer},{settings}]=await Promise.all([import('/modules/assets.js'),import('/modules/world.js'),import('/modules/renderer.js'),import('/modules/settings.js')]);
            const assets=await Assets.load(),cfg=settings({seed:5200,density:1.8,time:'fixed',hour:13,weather:'clear',shinyChance:0});
            const world=new World(assets.map,assets.species,cfg,1796299200000,new Set(assets.species.map(s=>s.id)));
            world.residents.length=0;
            const species=assets.species.find(s=>s.id===129);
            for(const shiny of [false,true])for(const dir of [6,2]) {
                const actor=world.spawn('water',true,species),x=dir===6?375:430,y=shiny?185:135;
                Object.assign(actor,{x,y,prev:{x,y},dir,swimDir:dir,shiny,depth:.21,phase:0,age:3,state:'swim',path:[{x:x+(dir===6?-16:16),y}]});
            }
            for(const key of ['swim','shinySwim'])await assets.ready(species,key);
            const renderer=new Renderer(document.querySelector('canvas'),assets,cfg.seed);renderer.resize();
            window.capture={world,renderer};renderer.draw(world,0);
        });
        for(const [state,depth,timeLeft,total] of [['swim',.21,5,5],['leap',0,.5,1],['submerge',.7,5,5]]) {
            await page.evaluate(({state,depth,timeLeft,total})=>{
                const {world,renderer}=window.capture;
                for(const actor of world.residents)Object.assign(actor,{state,depth,timeLeft,total});
                renderer.draw(world,0);
            },{state,depth,timeLeft,total});
            await page.screenshot({path:path.join(output,'magikarp-'+state+'.png')});
        }
    } finally {await page.close();}
}
