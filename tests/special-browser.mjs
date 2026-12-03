import assert from 'node:assert/strict';
import path from 'node:path';
// Compare the finished canvas with and without the effect. Palette checks on
// source colors alone miss trails that are too faint after scenery and lighting.
async function captureTrails(page, base, output) {
    for (const [id, hue] of [[144, 'blue'], [145, 'yellow'], [146, 'red'], [243, 'yellow'], [244, 'red'], [245, 'blue']]) {
        const sky = id < 200;
        await page.goto(base + '/special-capture.html');
        const result = await page.evaluate(async ({ id, sky, hue }) => {
            const [{ Assets }, { World }, { Renderer }, { settings }, { previewResident }] = await Promise.all([
                import('/modules/assets.js'), import('/modules/world.js'), import('/modules/renderer.js'),
                import('/modules/settings.js'), import('/modules/cozy-preview.js')
            ]);
            const assets = await Assets.load(), cfg = settings({
                seed: 5200, time: 'fixed', hour: sky ? 18.5 : 13, weather: 'clear', shinyChance: 0
            });
            const world = new World(assets.map, assets.species, cfg, 1796299200000,
                new Set(assets.species.map(s => s.id)));
            world.residents.length = 0;
            previewResident(world, 25, 177, 123, 'land');
            previewResident(world, 133, 264, 177, 'land');
            previewResident(world, 270, 384, 169, 'water');
            const legend = assets.species.find(s => s.id === id);
            for (const s of [legend, ...world.residents.map(a => a.species)])
                for (const key of ['walk', 'idle', 'swim', 'fly'])
                    await assets.ready(s, key);
            world.specials.start(world, id, false, false, false);
            const age = sky ? 5.25 : 2.5;
            for (let i = 0; i < 160 && (world.specials.active?.age ?? 0) < age; i++)
                world.step(.125, 1796299200000 + world.time * 1000);
            const visitor = world.specials.active;
            if (visitor?.actor.species.id !== id) throw Error('Missing legendary visitor');
            const r = new Renderer(document.querySelector('canvas'), assets, cfg.seed);
            r.resize();
            r.draw(world, .5);
            const visible = r.ctx.getImageData(0, 0, 512, 300).data;
            const trail = world.specials.trail.splice(0);
            r.draw(world, .5);
            const plain = r.ctx.getImageData(0, 0, 512, 300).data;
            world.specials.trail.push(...trail);
            r.draw(world, .5);
            let pixels = 0;
            for (let i = 0; i < visible.length; i += 4) {
                const red = visible[i] - plain[i], green = visible[i+1] - plain[i+1], blue = visible[i+2] - plain[i+2];
                if (hue === 'red' && red - (green + blue) / 2 > 12 ||
                    hue === 'yellow' && (red + green) / 2 - blue > 12 ||
                    hue === 'blue' && blue - red > 12 && green - red > 4)
                    pixels++;
            }
            return pixels;
        }, { id, sky, hue });
        assert.ok(result >= 24, `Legendary ${id}: only ${result} clearly ${hue} trail pixels`);
        await page.screenshot({path: path.join(output, `trail-${id}.png`)});
    }
}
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
        await captureTrails(page, base, output);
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
