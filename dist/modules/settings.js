import { clamp } from './types.js';
import { SEASONS } from './seasons.js';
export const WEATHERS = ['clear', 'partly-cloudy', 'overcast', 'breeze', 'drizzle', 'rain', 'mist'];
export const isRain = (weather) => weather === 'rain' || weather === 'drizzle';
export const restWeatherNotice = "Let's keep the clearing dry while everyone sleeps. Turn off Rest mode for rain.";
export const DAY_MINUTES = 36 / 1.25;
export const PRESETS = {
    'ultra-chill': { density: 0.54, speed: 0.63, spawns: 0.63, events: 0.55, ambient: 0.80 },
    natural: { density: 1, speed: 1, spawns: 1, events: 1, ambient: 1 },
    lively: { density: 1.35, speed: 1.17, spawns: 1.35, events: 1.5, ambient: 1.12 }
};
export const MIN_ZOOM = 1, MAX_ZOOM = 4;
export function clampZoom(value) {
    return Number.isFinite(value) ? clamp(value, MIN_ZOOM, MAX_ZOOM) : MIN_ZOOM;
}
export const DEFAULTS = {
    rest: false, season: 'auto',
    view: 'fit', zoom: MIN_ZOOM, anchor: 'center', pan: null, shortcuts: true, notes: true, noteLanguage: 'en', preset: 'natural', ...PRESETS.natural, time: 'cycle', hour: 10, cycleMinutes: DAY_MINUTES, seasonDays: 5, weather: 'auto', fps: 30, seed: 1, shinyChance: 1 / 2048, debug: false
};
const bounds = {
    zoom: [MIN_ZOOM, MAX_ZOOM], density: [0, 1.8], speed: [0.3, 1.8], spawns: [0.1, 2], events: [0, 3], ambient: [0, 1.6], hour: [0, 23.99], cycleMinutes: [2, 1440], seasonDays: [1, 90], seed: [0, 4294967295], shinyChance: [0, 1]
};
function readPan(value) {
    let coordinates = [];
    if (typeof value === 'string')
        coordinates = value.split(',');
    else if (value && typeof value === 'object' && 'x' in value && 'y' in value)
        coordinates = [value.x, value.y];
    if (coordinates.length !== 2 || !coordinates.every(n => (typeof n === 'number' || typeof n === 'string' && n.trim() !== '') && Number.isFinite(Number(n))))
        return;
    return { x: clamp(Number(coordinates[0]), 0, 1), y: clamp(Number(coordinates[1]), 0, 1) };
}
export function settings(raw, base = DEFAULTS) {
    const c = { ...base };
    if (!raw || typeof raw !== 'object')
        return c;
    const r = raw;
    if (typeof r.preset === 'string' && Object.hasOwn(PRESETS, r.preset))
        Object.assign(c, { preset: r.preset }, PRESETS[r.preset]);
    for (const [key, [a, b]] of Object.entries(bounds)) {
        const v = r[key];
        if ((typeof v === 'string' && v.trim() !== '') || typeof v === 'number') {
            const n = Number(v);
            if (Number.isFinite(n))
                Object.assign(c, { [key]: clamp(n, a, b) });
        }
    }
    c.seed = Math.trunc(c.seed);
    if (r.view === 'auto')
        c.view = 'fit';
    else if (r.view === 'fit' || r.view === 'adapt' || r.view === 'fill' || r.view === 'integer' || r.view === 'zoom')
        c.view = r.view;
    if (r.anchor === 'center' || r.anchor === 'meadow' || r.anchor === 'lake') {
        c.anchor = r.anchor;
        c.pan = null;
    }
    if (r.pan === null)
        c.pan = null;
    else
        c.pan = readPan(r.pan) ?? c.pan;
    for (const key of ['shortcuts', 'notes', 'rest']) {
        const value = r[key];
        if (typeof value === 'boolean' || value === '1' || value === '0')
            c[key] = value === true || value === '1';
    }
    if (r.noteLanguage === 'en' || r.noteLanguage === 'es')
        c.noteLanguage = r.noteLanguage;
    if (r.season === 'auto' || SEASONS.includes(r.season))
        c.season = r.season;
    if (['local', 'fixed', 'cycle'].includes(String(r.time)))
        c.time = r.time;
    if (r.weather === 'auto' || WEATHERS.includes(r.weather))
        c.weather = r.weather;
    if ([15, 30, 60].includes(Number(r.fps)))
        c.fps = Number(r.fps);
    if (typeof r.debug === 'boolean' || ['0', '1'].includes(String(r.debug)))
        c.debug = r.debug === true || r.debug === '1';
    if (c.shinyChance === 1 / 4096)
        c.shinyChance = 1 / 2048;
    return c;
}
export function fromURL(query, stored, randomSeed) {
    const base = settings(stored, { ...DEFAULTS, seed: randomSeed });
    const args = Object.fromEntries(query);
    // Older Plash links included the old default even when it was never edited.
    if (args.wallpaper === '1' && Number(args.cycleMinutes) === 36 && !args.clock)
        args.cycleMinutes = String(DAY_MINUTES);
    if (args.time && /^\d{1,2}(:\d{2})?$/.test(args.time)) {
        const [h, m = '0'] = args.time.split(':');
        args.hour = String(Number(h) + Number(m) / 60);
        args.time = 'fixed';
    }
    if (args.time === 'accelerated')
        args.time = 'cycle';
    const c = settings(args, base);
    // Deliberate forced variants belong to isolated demos, never ordinary Plash links.
    if (!args.preview || args.wallpaper === '1')
        c.shinyChance = 1 / 2048;
    return c;
}
// A wallpaper link must reproduce the settings even in a different browser profile.
export function wallpaperLink(c, base) {
    const url = new URL(base);
    url.search = '';
    url.hash = '';
    const q = url.searchParams;
    q.set('wallpaper', '1');
    if (c.cycleMinutes === 36)
        q.set('clock', 'custom');
    q.set('view', c.view);
    if (c.view === 'zoom')
        q.set('zoom', String(clampZoom(c.zoom)));
    q.set('anchor', c.anchor);
    if (c.pan)
        q.set('pan', [c.pan.x, c.pan.y].join(','));
    if (!c.shortcuts)
        q.set('shortcuts', '0');
    q.set('notes', c.notes ? '1' : '0');
    q.set('noteLanguage', c.noteLanguage);
    q.set('rest', c.rest ? '1' : '0');
    for (const k of ['preset', 'time', 'weather', 'fps', 'seed', 'hour', 'cycleMinutes', 'season', 'seasonDays', 'shinyChance'])
        q.set(k, String(k === 'shinyChance' ? 1 / 2048 : c[k]));
    for (const k of ['density', 'speed', 'spawns', 'events', 'ambient'])
        if (c[k] !== PRESETS[c.preset][k])
            q.set(k, String(c[k]));
    return url.href;
}
export function plashURL(cfg) {
    const base = window.__WORLD_FILES__ ? 'https://pokemon-living-world.smokypanel7.chatgpt.site/' : new URL('./', location.href).href;
    return wallpaperLink(cfg, base);
}
export function caps(c) {
    const n = c.density;
    if (n <= 0)
        return { land: 0, water: 0, air: 0 };
    return {
        land: Math.min(7, Math.max(1, Math.round(5 * n))), water: Math.min(4, Math.round(3 * n)), air: Math.min(3, Math.max(1, Math.round(2 * n)))
    };
}
