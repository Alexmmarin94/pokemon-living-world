import { campHosts } from './rest-fire.js';
import { contactPanel } from './contact.js';
import { observeDisplay, panForZoom, presentation, scenePoint } from './display.js';
import { residentCard } from './resident-card.js';
import { sceneInput } from './scene-input.js';
import { framedEdges } from './frame-edges.js';
import { ForestFrame, applyForestColor, forestColor } from './forest-frame.js';
import { isTopic, startConversation } from './encounters.js';
import { signaturePreview } from './signature-preview.js';
import { cozyPreview, previewResident } from './cozy-preview.js';
import { SEASONS } from './seasons.js';
import { solarPhase } from './environment.js';
import { orchardPreview, passingPreview, showerPreview, slakothPreview, steppingStonePreview } from './preview.js';
import { Assets } from './assets.js';
import { fromURL, MIN_ZOOM, MAX_ZOOM } from './settings.js';
import { readPrefs, readHabitat, savePrefs, saveHabitat } from './persistence.js';
import { Renderer } from './renderer.js';
import { clamp } from './types.js';
import { World, FixedClock } from './world.js';
import { panel } from './ui.js';
import { quickPanel } from './quick.js';
async function start() {
    const query = new URLSearchParams(document.documentElement?.dataset.options ?? '');
    new URLSearchParams(location.search).forEach((value, key) => query.set(key, value));
    const wallpaper = query.get('wallpaper') === '1';
    const controlsEnabled = query.get('controls') !== '0';
    const canvas = document.querySelector('#clearing'), debug = document.querySelector('#debug');
    const launchSeed = crypto.getRandomValues(new Uint32Array(1))[0];
    let storage;
    try {
        storage = window.localStorage;
    }
    catch { /* A private web view may disable persistence. */
    }
    // Keep the original seeded gallery links isolated. A plain season choice follows the current visit.
    const seasonPreview = query.has('seed') && SEASONS.includes(query.get('season'));
    let preview = wallpaper ? null : query.get('preview') ?? (seasonPreview ? 'season' : null);
    if (preview === 'signature') {
        const id = Number(query.get('species'));
        if (id === 130)
            preview = 'gyarados';
        if ([144, 145, 146].includes(id))
            preview = 'legendary-flight';
        if (id === 151)
            preview = 'mew';
        if ([243, 244, 245].includes(id))
            preview = 'legendary-run';
    }
    const prefs = readPrefs(storage);
    const viewerPrefs = preview ? { notes: prefs?.notes, noteLanguage: prefs?.noteLanguage } : prefs;
    let cfg = fromURL(query, viewerPrefs, launchSeed);
    if (!preview && prefs?.seed === undefined)
        savePrefs(storage, fromURL(new URLSearchParams(), prefs, launchSeed));
    const host = document.querySelector('main');
    const scene = document.querySelector('#scene');
    const frameCanvas = document.querySelector('#forest-frame');
    if (document.documentElement) {
        document.documentElement.dataset.wallpaper = String(wallpaper);
        const initialHour = cfg.rest ? 22.5 : cfg.time === 'local' ? new Date().getHours() : cfg.hour;
        applyForestColor(forestColor(initialHour, cfg.weather === 'rain' ? 1 : 0));
    }
    const assets = await Assets.load();
    const shiny = new Set(assets.species.filter(s => assets.hasShiny(s)).map(s => s.id));
    if (preview === 'encounter')
        cfg.seed = 6954;
    if (preview === 'showers' || preview === 'stepping-stone')
        cfg = { ...cfg, rest: false, time: 'fixed', hour: 13, weather: 'clear' };
    if (preview === 'rest' || preview === 'campfire')
        cfg = { ...cfg, rest: false, time: 'fixed', hour: 16, weather: query.has('weather') ? cfg.weather : 'clear' };
    if (preview?.startsWith('cozy') && !query.has('time')) {
        const scene = query.get('scene')?.toUpperCase();
        const dark = !scene && preview === 'cozy' || ['C-P01', 'C-P06', 'C-E02', 'C-E04'].includes(scene ?? '');
        cfg = { ...cfg, time: 'fixed', hour: dark ? 22 : 14 };
    }
    if (preview?.startsWith('cozy') && !query.has('weather'))
        cfg = { ...cfg, weather: 'clear' };
    if (preview?.startsWith('signature')) {
        const scene = query.get('scene')?.toUpperCase() ?? query.get('action')?.toUpperCase();
        const dark = ['P-03', 'P-22', 'P-25', 'P-28', 'P-51', 'P-53', 'G-19', 'G-27'].includes(scene ?? '');
        if (!query.has('time'))
            cfg = { ...cfg, time: 'fixed', hour: dark ? 22 : 14 };
        if (!query.has('weather'))
            cfg = { ...cfg, weather: scene === 'P-16' ? 'auto' : scene === 'G-06' || scene === 'G-25' ? 'rain' : 'clear' };
    }
    const saved = preview ? undefined : readHabitat(storage, cfg.seed, Date.now());
    let world = new World(assets.map, assets.species, cfg, Date.now(), shiny, saved, assets.rates);
    if (preview === 'rest' || preview === 'campfire') {
        world.residents.length = 0;
        if (preview === 'rest')
            previewResident(world, 4, 213, 168, 'land');
        else
            world.campCursor = Math.max(0, campHosts.indexOf(Number(query.get('species'))));
        for (const [id, x, y] of [[133, 248, 177], [25, 173, 195], [1, 125, 109], [179, 300, 149]])
            previewResident(world, id, x, y, 'land');
        for (const [id, x, y] of [[270, 371, 130], [194, 410, 171], [129, 384, 185]])
            previewResident(world, id, x, y, 'water');
        world.cfg = cfg = { ...cfg, rest: true };
    }
    if (preview === 'wetland')
        world.env.wetness = 1;
    if (preview === 'passing')
        passingPreview(world);
    if (preview === 'stepping-stone')
        steppingStonePreview(world, Number(query.get('species')), query.get('from') === 'east');
    if (preview === 'showers')
        showerPreview(world);
    if (preview === 'slakoth')
        slakothPreview(world);
    if (preview === 'orchard')
        orchardPreview(world, Number(query.get('species')));
    if (preview === 'gyarados' || preview === 'legendary-run') {
        const id = preview === 'gyarados' ? 130 : [243, 244, 245].includes(Number(query.get('species'))) ? Number(query.get('species')) : 243;
        // Clear only the isolated demonstration, never the saved world.
        world.residents.length = 0;
        if (id === 130) {
            // Deliberate observers make the isolated demo show the real reaction.
            for (const [speciesId, lane, x, y] of [[25, 'land', 280, 161], [258, 'water', 420, 174], [129, 'water', 390, 192], [118, 'water', 380, 149]]) {
                const observer = world.spawn(lane, true, assets.species.find(s => s.id === speciesId));
                if (!observer)
                    continue;
                const point = world.nav.nearest({ x, y }, observer.mode);
                Object.assign(observer, point, { prev: { ...point }, path: [], state: 'idle', timeLeft: 20 });
            }
        }
        if (id !== 130) {
            for (const [speciesId, x, y] of [[25, 224, 40], [133, 176, 120], [255, 128, 236]]) {
                previewResident(world, speciesId, x, y, 'land');
            }
        }
        world.specials.start(world, id, false, query.get('direction') === 'north');
    }
    if (preview === 'legendary-flight') {
        const id = [144, 145, 146].includes(Number(query.get('species'))) ? Number(query.get('species')) : 144;
        world.residents.length = 0;
        previewResident(world, 25, 223, 146, 'land');
        previewResident(world, 133, 264, 192, 'land');
        previewResident(world, 270, 392, 171, 'water');
        world.specials.start(world, id, false, false, query.get('direction') === 'west');
    }
    if (preview) {
        cozyPreview(world, preview, query);
        signaturePreview(world, preview, query);
    }
    if (preview === 'mew')
        world.showMew();
    if (preview === 'flight')
        world.spawn('air', false, assets.species.find(s => s.id === 276), undefined, true);
    if (preview === 'encounter') {
        world.residents.length = 0;
        const torchic = previewResident(world, 255, 223, 175, 'land');
        const eevee = previewResident(world, 133, 251, 175, 'land');
        previewResident(world, 194, 354, 160, 'water');
        if (torchic && eevee) {
            torchic.socialLeft = eevee.socialLeft = 0;
            if (startConversation(world, torchic, eevee)) {
                const topic = query.get('topic');
                torchic.interaction = eevee.interaction = 'play';
                if (isTopic(topic))
                    torchic.topic = eevee.topic = topic;
            }
        }
    }
    let renderer = new Renderer(canvas, assets, cfg.seed);
    const card = residentCard(canvas);
    const positionContact = controlsEnabled ? contactPanel(card.close) : undefined;
    if (!controlsEnabled)
        document.querySelector('#contact')?.remove();
    const warm = () => Promise.all([...world.residents, ...(world.specials.active ? [world.specials.active.actor] : [])].map(async (a) => {
        await assets.ready(a.species, a.shiny ? 'shiny' : 'walk');
        if (cfg.rest && !a.flight)
            await assets.ready(a.species, a.shiny ? 'shinySleep' : 'sleep');
        if (a.species.id === 130)
            await assets.ready(a.species, a.shiny ? 'shinyRearUp' : 'rearUp');
        if (a.shiny)
            await assets.ready(a.species, 'shinyIdle');
        if (a.flight)
            await assets.ready(a.species, a.shiny ? 'shinyFly' : 'fly');
        if (a.lane === 'water' || a.mode === 'amphibious')
            await assets.ready(a.species, a.shiny ? 'shinySwim' : 'swim');
        if (a.species.id === 35)
            await assets.ready(a.species, a.shiny ? 'shinyDance' : 'dance');
        if (!a.shiny)
            await assets.ready(a.species, 'idle');
    }));
    const frameArt = frameCanvas && new ForestFrame(frameCanvas, assets);
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let layout, measuredDpr = 0;
    let paused = false, currentFraction = 0;
    function panCamera() {
        if (layout && (cfg.view === 'fill' || cfg.view === 'zoom') && (layout.overflowX > 1 || layout.overflowY > 1))
            return { layout, pan: cfg.pan };
    }
    function positionScene(width, height) {
        if (!scene)
            return;
        layout = presentation(width, height, measuredDpr, cfg.view, cfg.anchor, cfg.pan, cfg.zoom);
        renderer.camera = layout;
        const previousEdges = renderer.frameEdges;
        const edges = renderer.frameEdges = framedEdges(layout);
        if (paused && (previousEdges?.left !== edges?.left || previousEdges?.right !== edges?.right ||
            previousEdges?.top !== edges?.top || previousEdges?.bottom !== edges?.bottom)) {
            renderer.draw(world, currentFraction);
        }
        scene.style.left = layout.left + 'px';
        scene.style.top = layout.top + 'px';
        scene.style.setProperty('--scene-top', scene.style.top);
        scene.style.setProperty('--scene-left', scene.style.left);
        scene.style.width = layout.visibleWidth + 'px';
        scene.style.height = layout.visibleHeight + 'px';
        canvas.style.left = layout.x - layout.left + 'px';
        canvas.style.top = layout.y - layout.top + 'px';
        canvas.style.width = layout.width + 'px';
        canvas.style.height = layout.height + 'px';
        card.position();
        positionContact?.();
        const pannable = Boolean(panCamera()), zoomable = cfg.view === 'zoom';
        if (canvas.dataset.pannable !== String(pannable) || canvas.dataset.zoomable !== String(zoomable)) {
            canvas.dataset.pannable = String(pannable);
            canvas.dataset.zoomable = String(zoomable);
            if (pannable || zoomable) {
                canvas.tabIndex = 0;
                canvas.setAttribute('aria-describedby', zoomable ? 'zoom-help' : 'pan-help');
            }
            else {
                canvas.removeAttribute('tabindex');
                canvas.removeAttribute('aria-describedby');
            }
        }
        frameArt?.paint(layout, world);
    }
    function zoomPan(previous, nextZoom, from, to = from) {
        const next = presentation(previous.hostWidth, previous.hostHeight, measuredDpr, 'zoom', cfg.anchor, cfg.pan, nextZoom);
        return next.overflowX > 0 || next.overflowY > 0 ? panForZoom(previous, next, from, to) : null;
    }
    function moveCamera(zoom, pan) {
        if (!layout)
            return;
        card.close();
        cfg = { ...cfg, zoom, pan };
        world.cfg = cfg;
        positionScene(layout.hostWidth, layout.hostHeight);
    }
    function magnify(factor, fromClient, toClient) {
        if (!host || !layout || cfg.view !== 'zoom' || !Number.isFinite(factor) || factor <= 0)
            return false;
        const zoom = clamp(cfg.zoom * factor, MIN_ZOOM, MAX_ZOOM);
        const { left, top } = host.getBoundingClientRect();
        const from = { x: fromClient.x - left, y: fromClient.y - top };
        const to = { x: toClient.x - left, y: toClient.y - top };
        if (zoom === cfg.zoom && from.x === to.x && from.y === to.y)
            return false;
        const pan = zoomPan(layout, zoom, from, to);
        if (zoom === cfg.zoom) {
            const next = presentation(layout.hostWidth, layout.hostHeight, measuredDpr, 'zoom', cfg.anchor, pan, zoom);
            if (Math.abs(next.cameraOrigin.x - layout.cameraOrigin.x) < 1e-8 &&
                Math.abs(next.cameraOrigin.y - layout.cameraOrigin.y) < 1e-8)
                return false;
        }
        moveCamera(zoom, pan);
        return true;
    }
    function resize() {
        if (!host || !scene) {
            renderer.resize();
            return;
        }
        const { width, height } = host.getBoundingClientRect();
        if (width <= 0 || height <= 0)
            return;
        measuredDpr = window.devicePixelRatio || 1;
        positionScene(width, height);
        document.querySelector('#quick[open]')?.dispatchEvent(new Event('viewchange'));
    }
    await warm();
    resize();
    renderer.air.reducedMotion = !!motion?.matches;
    renderer.draw(world, 0);
    canvas.dataset.ready = 'true';
    const persist = () => {
        if (!preview)
            saveHabitat(storage, world.cfg.seed, Date.now(), world.snapshot());
    };
    function reset() {
        card.close();
        world = new World(assets.map, assets.species, cfg, Date.now(), shiny, undefined, assets.rates);
        renderer = new Renderer(canvas, assets, cfg.seed);
        resize();
        void warm();
        persist();
    }
    function change(v, recenter) {
        const was = cfg;
        if (!recenter && layout && was.view === 'zoom' && v.view === 'zoom' && v.zoom !== was.zoom) {
            const center = { x: layout.hostWidth / 2, y: layout.hostHeight / 2 };
            v = { ...v, pan: zoomPan(layout, v.zoom, center) };
        }
        cfg = v;
        if (!cfg.notes)
            card.close();
        else if (cfg.noteLanguage !== was.noteLanguage)
            card.language(cfg.noteLanguage);
        world.cfg = cfg;
        if (v.view !== was.view || v.zoom !== was.zoom || v.anchor !== was.anchor ||
            v.pan?.x !== was.pan?.x || v.pan?.y !== was.pan?.y) {
            card.close();
            resize();
        }
        controls?.sync(v);
        if (v.weather !== was.weather)
            world.env.quickWeather();
        if (v.rest && !was.rest)
            void warm();
        if (!preview)
            savePrefs(storage, v);
        else if (was.notes !== v.notes || was.noteLanguage !== v.noteLanguage) {
            // Merge only the presentation choices explicitly changed in this isolated demo.
            const saved = readPrefs(storage);
            const next = saved && typeof saved === 'object' ? { ...saved } : {};
            if (was.notes !== v.notes)
                next.notes = v.notes;
            if (was.noteLanguage !== v.noteLanguage)
                next.noteLanguage = v.noteLanguage;
            savePrefs(storage, next);
        }
        if (was.seed !== v.seed) {
            reset();
            return;
        }
        if (was.time !== v.time && v.time === 'cycle' || v.time === 'cycle' && was.hour !== v.hour)
            world.env.cycleHour = solarPhase(v.hour);
        world.populationChanged(was);
        debug.hidden = wallpaper || !v.debug;
    }
    const controls = wallpaper || !controlsEnabled ? null : panel(cfg, change, reset, () => {
        world.env.gust = 1.5;
    });
    if (controls && query.get('settings') === '1')
        controls.show();
    else if (!controls)
        document.querySelector('#settings')?.remove();
    let clock = new FixedClock(), lastWall = Date.now(), lastDraw = -Infinity;
    function togglePause() {
        paused = !paused;
        if (paused) {
            // Pin the interpolation for redraws, including a rotation during a crossing.
            renderer.draw(world, currentFraction);
        }
        else {
            clock = new FixedClock();
            lastWall = Date.now();
            lastDraw = -Infinity;
            queueFrame();
        }
        return paused;
    }
    const quick = controlsEnabled && document.querySelector('#quick-trigger') ?
        quickPanel(assets, () => cfg, change, (s, lane) => {
            const status = world.invite(s.id, lane);
            if (status === 'arriving')
                void warm();
            return status;
        }, controls?.show, togglePause, () => {
            if (!layout)
                return 1;
            return Math.min(layout.visibleWidth / layout.width, layout.visibleHeight / layout.height);
        }) : null;
    if (!wallpaper && query.get('quick') === '1')
        quick?.show();
    debug.hidden = wallpaper || !cfg.debug;
    let greetingTimer = 0;
    sceneInput(canvas, panCamera, pan => moveCamera(cfg.zoom, pan), () => {
        controls?.sync(cfg);
        if (!preview)
            savePrefs(storage, cfg);
    }, (x, y) => {
        const hit = scenePoint(x, y, canvas.getBoundingClientRect(), scene?.getBoundingClientRect());
        const resident = hit && renderer.residentAt(hit);
        const previous = world.greeting;
        if (!hit)
            world.greeting = undefined;
        const reply = hit ? world.react(hit, resident ?? null, paused) : undefined;
        if (greetingTimer)
            window.clearTimeout(greetingTimer);
        if (previous || reply)
            renderer.draw(world, currentFraction);
        if (reply) {
            // The feedback can end while the simulation is paused.
            greetingTimer = window.setTimeout(() => {
                if (world.greeting !== reply)
                    return;
                world.greeting = undefined;
                if (paused)
                    renderer.draw(world, currentFraction);
            }, 1700);
        }
        if (cfg.notes && hit && reply) {
            const a = reply.subject;
            const habitat = a.flight ? 'sky' : !a.crossing && world.nav.isWater(a) ? 'lake' : 'meadow';
            card.open(a, hit, renderer.residentFootprints(a), cfg.noteLanguage, habitat, renderer.portrait(a));
        }
        else
            card.close();
    }, controls?.show, { enabled: () => cfg.view === 'zoom', magnify });
    let disconnect = host ? observeDisplay(host, resize) : undefined;
    window.addEventListener('pagehide', () => {
        persist();
        disconnect?.();
        disconnect = undefined;
    });
    window.addEventListener('pageshow', () => {
        if (host && !disconnect)
            disconnect = observeDisplay(host, resize);
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden)
            persist();
    });
    let lastSave = 0, lastText = 0, scheduled = false;
    function queueFrame(delay = 0) {
        if (scheduled || paused)
            return;
        scheduled = true;
        if (delay > 0)
            window.setTimeout(() => requestAnimationFrame(frame), delay);
        else
            requestAnimationFrame(frame);
    }
    function frame(now) {
        scheduled = false;
        if (host && measuredDpr !== (window.devicePixelRatio || 1))
            resize();
        if (paused)
            return;
        const stamp = Date.now();
        const wallGap = (stamp - lastWall) / 1000;
        lastWall = stamp;
        // Some WebKit hosts stop the monotonic timer while the Mac sleeps.
        let resumed = false;
        const f = clock.advance(now, dt => world.step(dt, stamp), gap => {
            world.resume(Math.max(gap, wallGap));
            resumed = true;
        });
        currentFraction = f;
        if (!resumed && wallGap > 3)
            world.resume(wallGap);
        const interval = 1000 / cfg.fps;
        if (now - lastDraw >= interval - .6) {
            lastDraw = Number.isFinite(lastDraw) && now - lastDraw < interval * 3 ? lastDraw + interval : now;
            renderer.air.reducedMotion = !!motion?.matches;
            renderer.draw(world, f);
            if (layout && frameArt)
                frameArt.paint(layout, world);
        }
        if (!debug.hidden && now - lastText > 500) {
            debug.textContent = 'Seed ' + cfg.seed + '  ·  ' + world.env.weather + '  ·  ' + world.env.hour.toFixed(2) + ' h\n' + world.residents.map(a => a.species.name + ' / ' + a.state).join('   ');
            lastText = now;
        }
        if (now - lastSave > 30000) {
            persist();
            lastSave = now;
        }
        const untilNext = lastDraw + interval - performance.now();
        queueFrame(untilNext > 13 ? untilNext - 10 : 0);
    }
    queueFrame();
}
void start().catch(error => {
    const message = document.querySelector('#error');
    message.hidden = false;
    message.textContent = 'The clearing could not load. Reload the page. For a local copy, extract the complete project and open start.command.';
    console.error('World initialization failed.', error);
});
