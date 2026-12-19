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
    } else if (name === 'pond') {
        steppingStonePreview(w, 427, false);
        const fish = water(129,332,147);
        fish.path = [{x:397,y:147}];
        setState(fish,'swim',60);
        water(270,414,116);
        water(118,421,172);
        land(1,270,180);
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
    window.at = (t, light) => {
        while (w.time + STEP <= t) w.step(STEP, stamp + w.time * 1000);
        // Paint both sides of each wipe from one simulation tick. Only the
        // light and foliage change, so even a flying visitor stays registered.
        const { hour, season } = w.env, before = season.preview;
        if (light) {
            w.env.hour = light.hour;
            season.preview = light.season;
        }
        renderer.draw(w, (t - w.time) / STEP);
        w.env.hour = hour;
        season.preview = before;
        return renderer.canvas;
    };
}

const shots = [
    ['intro',13,'summer',0,10], ['pond',14,'summer',0,7,427],
    ['P-36',14,'spring',0,13], ['P-09',16.5,'summer',5,18],
    ['calendar',13,'summer',0,14],
    ['talk',14,'spring',0,11], ['hop',13,'summer',0,6,427], ['berry',14,'autumn',0,12],
    ['P-45',13,'summer',0,11], ['P-42',14,'spring',0,12], ['rain',13,'summer',0,10,5282],
    ['run',17,'autumn',0,12], ['lake',14,'summer',0,16], ['P-51',22,'summer',2,11], ['rest',16,'autumn',18,32,5255]
];

// 64 beats at 75 BPM. Name, beats, game ages, locked [center X, center Y, integer scale], caption.
const edit = [
    ['intro',4,3.8,7.0,[201,117,5]],
    ['pond',5,1.15,5.15,[325,192,4],'A LIVING WALLPAPER FOR YOUR DESK'],
    ['P-36',6,1.6,8.4,[235,154,7],'POKÉMON MEET AND PLAY ON THEIR OWN'],
    ['P-09',5,6.55,14.95,[235,154,7],'JUST SIT BACK AND UNWIND'],
    ['calendar',16,.6,13.4,[256,150,3]],
    ['talk',3.5,5.3,10.34,[237,151,7],'A CHAT TURNS INTO A DANCE'],
    ['P-45',3,2.15,6.6,[236,154,8],'PSYDUCK LIFTS THREE STONES'],
    ['P-42',3.5,4.4,10.1,[242,148,8],'PICHU FINDS THE OTHER HALF'],
    ['rain',3,5,7.55,[178,161,8],'WOOPER LOVES A GOOD PUDDLE'],
    ['run',3,3.3,5.51,[188,139,4],'SUICUNE RACES DOWN THE TRAIL'],
    ['lake',4.5,4.25,8.7,[358,134,5],'GYARADOS RISES FROM THE LAKE'],
    ['P-51',3.5,1.9,10.95,[373,146,8],'ONE LIGHT ANSWERS ANOTHER'],
    ['rest',4,22,25.2,[219,173,6],'REST TOGETHER BY THE FIRE']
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
            const [,beats,from,to,camera,caption] = cut;
            const shot = {name,beats,start:from,end:to,camera,caption};
            const count = beats*24;
            console.log(name, index, count);
            for (let frame=0; frame<count; frame++) {
                if (proof && !(name === 'calendar' ? frame % 24 === 0 : [.2,.5,.75].some(x=>Math.floor(x*count) === frame))) continue;
                const data = await page.evaluate(([s,u])=>window.frame(s,u),[shot,frame/count]);
                const file = proof ? name+'-'+(name === 'calendar' ? frame/24 : Math.round(frame/count*100)) : 'frame-'+String(index+frame).padStart(4,'0');
                await fs.writeFile(join(output,file+'.png'),Buffer.from(data,'base64'));
            }
            if (name==='P-42') {
                await page.evaluate(scene,{name,hour,season,seed});
                const poster = await page.evaluate(s=>window.frame(s,0,true),{...shot,start:8.6,camera:[244,143,9]});
                await fs.writeFile(join(output,'poster.jpg'),Buffer.from(poster,'base64'));
            }
            index += count;
        }
    }
    if (!scout && index!==1536) throw Error('Incorrect running time.');
    if (errors.length) throw Error(errors.join('\n'));
} finally {
    await browser?.close();
    server.kill();
}
