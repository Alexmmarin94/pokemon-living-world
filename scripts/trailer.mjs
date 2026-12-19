// Capture the real 512 x 300 clearing on a deterministic clock. No UI or network assets.
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { titles } from './trailer-art.mjs';

const output = process.argv[2];
if (!output) throw Error('Supply an output directory for the film frames.');
const scout = process.argv.includes('--scout');
const proof = process.argv.includes('--proof');
await fs.mkdir(output, { recursive: true });
const server = spawn('python3', ['scripts/serve.py', '--port', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
let browser;

async function scene({ name, hour, season, seed }) {
    const [{ Assets }, { World, STEP }, { Renderer }, { settings }, { signaturePreview },
        { previewResident, previewAir }, { steppingStonePreview, showerPreview, orchardPreview },
        { startConversation }, { setState }] = await Promise.all(['assets', 'world', 'renderer', 'settings', 'signature-preview',
            'cozy-preview', 'preview', 'encounters', 'behaviour'].map(s => import('/modules/' + s + '.js')));
    const assets = window.atlas ??= await Assets.load(), stamp = 1796299200000;
    const cfg = settings({ seed, time: 'fixed', hour, weather: 'clear', season, shinyChance: 0 });
    const w = new World(assets.map, assets.species, cfg, stamp, new Set(assets.species.map(s => s.id)), undefined, assets.rates);
    window.world = w;
    const land = (id, x, y) => previewResident(w, id, x, y, 'land');
    const water = (id, x, y) => previewResident(w, id, x, y, 'water');
    const bird = (id, x, y) => previewAir(previewResident(w, id, x, y, 'air'), x, y, 14);
    const walk = (a, x, y) => {
        a.path = [{x, y}];
        setState(a, 'walk', 50);
    };
    w.residents.length = 0;
    if (name.startsWith('P-')) {
        signaturePreview(w, 'signature-pair', new URLSearchParams({scene: name}));
        if (w.cozy.scene?.id !== name) throw Error('Missing moment ' + name);
    } else if (name === 'hop') steppingStonePreview(w, 427, false);
    else if (name === 'rain') {
        showerPreview(w);
        walk(w.residents.find(p => p.species.id === 1), 92, 204);
    } else if (name === 'berry') orchardPreview(w, 25);
    else if (name === 'rest') {
        for (const [id, x, y] of [[4,213,168], [133,248,177], [25,173,195], [1,125,109], [179,300,149]]) land(id, x, y);
        water(270,371,130);
        water(194,410,171);
        water(129,384,185);
        w.cfg = {...w.cfg, rest:true};
    } else if (name === 'lake') {
        land(25,280,161);
        water(258,420,174);
        water(129,390,192);
        water(118,380,149);
        w.specials.start(w, 130, false);
    } else if (name === 'run') {
        land(25,224,40);
        land(133,176,120);
        w.specials.start(w, 245, false);
    } else if (name === 'talk') {
        const a = land(255,223,175), b = land(133,251,175);
        a.socialLeft = b.socialLeft = 0;
        if (!startConversation(w,a,b)) throw Error('No conversation.');
        a.interaction = b.interaction = 'play';
        a.topic = b.topic = 'race';
    } else {
        const a = land(25,181,160), b = land(133,213,160);
        a.socialLeft = b.socialLeft = 0;
        if (!startConversation(w,a,b)) throw Error('No greeting.');
        a.interaction = b.interaction = 'play';
        a.topic = b.topic = 'garden';
        walk(land(255,148,220), 148, 144);
        walk(land(831,104,144), 158, 144);
        const fish = water(129,365,160);
        fish.path = [{x:409,y:160}];
        setState(fish,'swim',60);
        water(270,374,119);
        land(1,269,183);
        bird(333,30,110);
    }
    w.env.season.preview = season;
    const cast = new Set(w.residents.map(a => a.species));
    if (name === 'lake' || name === 'run') cast.add(assets.species.find(s => s.id === (name === 'lake' ? 130 : 245)));
    await Promise.all([...cast].map(async s => {
        for (const key of Object.keys(assets.pack[s.art])) await assets.ready(s, key);
        for (const [key, clip] of Object.entries(assets.gestures[s.id] ?? {})) {
            const ready = () => assets.gesture(s, key, false, clip.directions[0]);
            for (let i=0; i<75 && !ready(); i++) await new Promise(resolve => setTimeout(resolve, 10));
            if (!ready()) throw Error(s.name + ' ' + key);
        }
    }));
    const renderer = new Renderer(document.querySelector('canvas'), assets, cfg.seed);
    renderer.resize();
    window.at = t => {
        while (w.time + STEP <= t) w.step(STEP, stamp + w.time * 1000);
        renderer.draw(w, (t - w.time) / STEP);
        return renderer.canvas;
    };
}

const shots = [
    ['intro',13,'summer',0,10], ['spring',6.5,'spring',0,6], ['summer',13,'summer',2,9],
    ['autumn',18.5,'autumn',3,10], ['winter',21,'winter',0,9],
    ['talk',14,'spring',0,11], ['hop',13,'summer',0,6,427], ['berry',14,'autumn',0,12],
    ['P-45',13,'summer',0,11], ['P-42',14,'spring',0,12], ['rain',13,'summer',0,10,5282],
    ['run',17,'autumn',0,12], ['lake',14,'summer',0,16], ['P-51',22,'summer',2,11], ['rest',16,'autumn',18,32,5255]
];

// 36 beats at 75 BPM. Each cut advances the simulation between two real ages,
// with an optional pan and change in the width of the camera in meadow pixels.
const edit = [
    ['intro',4,3.8,7.0,[201,117,285,0,1,-16]],
    ['spring',2,.6,2.2,[240,148,476,1,0,0],'SPRING · DAWN','#ffc6d1'],
    ['summer',2,2.2,3.8,[241,148,476,1,0,0],'SUMMER · DAY','#ffe588'],
    ['autumn',2,3.8,5.4,[242,148,476,1,0,0],'AUTUMN · DUSK','#ffc57f'],
    ['winter',2,5.4,7,[243,148,476,1,0,0],'WINTER · NIGHT','#abe7ff'],
    ['talk',4,5.1,10.38,[237,149,154,0,0,-6],'GOOD NEWS TRAVELS FAST'],
    ['P-45',2,2.6,6.1,[235,154,151,3,0,-6]],
    ['P-42',2,5,9.8,[244,148,125,0,-1,-5]],
    ['rain',3,5,7.55,[187,160,132,2,0,-3],'A REASON TO LOVE THE RAIN'],
    ['run',3,3.2,5.75,[187,87,252,-38,121,0],'A LEGEND ON THE TRAIL'],
    ['lake',4,4.35,8.55,[371,130,243,-1,1,-24]],
    ['P-51',2,7.25,10.9,[371,146,153,0,0,0]],
    ['rest',4,22,25.2,[219,173,192,0,0,32],'REST A WHILE']
];

try {
    const base = (await once(server.stdout, 'data'))[0].toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1024, height: 600 } });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/film.html', route => route.fulfill({ contentType: 'text/html', body:
        '<!doctype html><link rel="stylesheet" href="/style.css"><main><canvas></canvas></main>' }));
    await page.goto(base + '/film.html');
    await page.evaluate(titles);
    let index = 0;
    for (const [name, hour, season, start, end, seed = 5200] of shots) {
        const cut = edit.find(a => a[0] === name);
        if (!scout && !cut && name!=='hop') continue;
        await page.evaluate(scene, {name,hour,season,seed});
        if (name==='hop' && !scout) {
            const data = await page.evaluate(() => {
                const image = window.at(3.5);
                const actor = window.world.residents[0];
                if (actor.species.id !== 427 || actor.crossing?.elapsed !== 1.5) throw Error('Missed Buneary.');
                const tile = document.createElement('canvas');
                tile.width = 1024;
                tile.height = 600;
                const c = tile.getContext('2d');
                c.imageSmoothingEnabled = false;
                c.drawImage(image, 0, 0, 512, 300, -1884, -1152, 3072, 1800);
                return tile.toDataURL().split(',')[1];
            });
            await fs.writeFile(join(output,'stone.png'),Buffer.from(data,'base64'));
            continue;
        }
        if (scout) {
            for (let t=start;t<=end;t+=.5) {
                const [data, status] = await page.evaluate(t => {
                    const image = window.at(t);
                    const w = window.world, event = w.specials.active;
                    const a = w.residents[0];
                    return [image.toDataURL().split(',')[1], [event?.age,event?.actor.x,event?.actor.y,
                        a?.crossing?.elapsed, w.residents.find(p=>p.splash)?.splash?.elapsed, a?.state, a?.total,
                        w.cozy.scene?.program?.elapsed, w.rest.hearth?.host.species.name].map(v=>typeof v==='number'?v.toFixed(2):v).join(' ')];
                },t);
                console.log(name, t, status);
                await fs.writeFile(join(output, name + '-' + Math.round(t*10) + '.png'), Buffer.from(data,'base64'));
            }
        } else {
            const [,beats,from,to,camera,caption,ink] = cut;
            const shot = {name,beats,start:from,end:to,camera,caption,ink};
            const count = beats*24;
            console.log(name, index, count);
            for (let frame=0; frame<count; frame++) {
                if (proof && ![.2,.5,.75].map(x=>Math.floor(x*count)).includes(frame)) continue;
                const data = await page.evaluate(([s,u])=>window.frame(s,u),[shot,frame/count]);
                const file = proof ? name+'-'+Math.round(frame/count*100) : 'frame-'+String(index+frame).padStart(4,'0');
                await fs.writeFile(join(output,file+'.png'),Buffer.from(data,'base64'));
            }
            if (name==='P-42') {
                await page.evaluate(scene,{name,hour,season,seed});
                const poster = await page.evaluate(s=>window.frame(s,0,true),{...shot,start:8.6,camera:[244,143,172,0,0,0]});
                await fs.writeFile(join(output,'poster.jpg'),Buffer.from(poster,'base64'));
            }
            index += count;
        }
    }
    if (!scout && index!==864) throw Error('Incorrect running time.');
    if (errors.length) throw Error(errors.join('\n'));
} finally {
    await browser?.close();
    server.kill();
}
