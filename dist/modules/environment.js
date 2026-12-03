import { cleanSpecial } from './special-visits.js';
import { Seasons, cleanSeason, surfaceWetness } from './seasons.js';
import { Orchard, validCrop } from './orchard.js';
import { clamp } from './types.js';
import { WEATHERS } from './settings.js';
const sky = {
    clear: { cloud: .04, rain: 0, wind: .22, fog: 0 }, 'partly-cloudy': { cloud: .38, rain: 0, wind: .48, fog: 0 },
    overcast: { cloud: .76, rain: 0, wind: .44, fog: 0 }, breeze: { cloud: .19, rain: 0, wind: .9, fog: 0 },
    drizzle: { cloud: .65, rain: .45, wind: .45, fog: .10 }, rain: { cloud: .88, rain: .88, wind: .62, fog: .14 },
    mist: { cloud: .42, rain: 0, wind: .12, fog: .70 }
};
const next = {
    clear: ['partly-cloudy', 'breeze', 'mist'], 'partly-cloudy': ['clear', 'breeze', 'overcast', 'drizzle'],
    overcast: ['partly-cloudy', 'drizzle', 'mist', 'rain'], breeze: ['clear', 'partly-cloudy', 'overcast'],
    drizzle: ['overcast', 'rain', 'partly-cloudy', 'mist'], rain: ['drizzle', 'overcast'], mist: ['clear', 'partly-cloudy', 'overcast']
};
export function cleanHabitat(raw) {
    if (!raw || typeof raw !== 'object')
        return;
    const r = raw;
    if (!Array.isArray(r.berries) || ![2, 3].includes(r.berries.length) || !r.berries.every(Number.isFinite) ||
        ![r.blooms, r.mushrooms, r.weatherLeft, r.cycleHour].every(Number.isFinite) || !WEATHERS.includes(r.weather))
        return;
    return {
        wetness: Number.isFinite(r.wetness) ? clamp(r.wetness, 0, 1) : 0, season: cleanSeason(r.season),
        crops: Array.isArray(r.crops) && r.crops.length === 2 && r.crops.every(validCrop) ? r.crops.map(c => ({ ...c })) : undefined,
        berries: r.berries.slice(0, 2).map(x => clamp(x, 0, 1)), blooms: clamp(r.blooms, 0, 1), mushrooms: clamp(r.mushrooms, 0, 1),
        specials: cleanSpecial(r.specials),
        shinyRandom: Number.isSafeInteger(r.shinyRandom) ? r.shinyRandom >>> 0 : undefined,
        mewRandom: Number.isSafeInteger(r.mewRandom) ? r.mewRandom >>> 0 : undefined,
        mewLeft: Number.isFinite(r.mewLeft) ? Math.max(0, r.mewLeft) : undefined, weather: r.weather, weatherLeft: clamp(r.weatherLeft, 0, 480), cycleHour: ((r.cycleHour % 24) + 24) % 24
    };
}
export function localHour(ms) {
    const d = new Date(ms);
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 3600000;
}
export function periodWeight(period, h) {
    const day = h >= 6 && h < 19, night = h >= 20 || h < 5, twilight = (h >= 4.5 && h < 8.5) || (h >= 17 && h < 21);
    switch (period) {
        case 'day': return night ? 0 : day ? 1.35 : .36;
        case 'night': return day && !twilight ? 0 : night ? 1.55 : .62;
        case 'dawn': return h >= 5 && h < 10 ? 1.65 : night ? .14 : .74;
        case 'twilight': return twilight ? 1.85 : .48;
        default: return 1;
    }
}
export function weatherWeight(pref, w) {
    const map = {
        fair: ['clear', 'partly-cloudy'], rain: ['rain', 'drizzle'], mist: ['mist', 'drizzle'], cloudy: ['overcast', 'partly-cloudy'], breeze: ['breeze', 'partly-cloudy']
    };
    return map[pref]?.includes(w) ? 1.8 : 1;
}
export class Environment {
    rng;
    wetness;
    season;
    weather;
    autoWeather;
    previousValues;
    previousTarget;
    weatherLeft;
    blend = 1;
    blendSeconds = 22;
    manual = false;
    quickWeather() {
        this.manual = true;
    }
    hour;
    cycleHour;
    current;
    orchard;
    get berries() {
        return this.orchard.growth;
    }
    blooms;
    mushrooms;
    gust = 0;
    elapsed = 0;
    animationTime = 0;
    windDistance = 0;
    constructor(rng, cfg, stamp, state, offlineSeconds = 0) {
        this.rng = rng;
        this.wetness = state?.wetness ?? 0;
        this.season = new Seasons(stamp, cfg.seasonDays, state?.season);
        this.autoWeather = state?.weather ?? rng.pick(['clear', 'clear', 'partly-cloudy', 'breeze', 'mist']);
        this.weather = cfg.weather === 'auto' ? this.autoWeather : cfg.weather;
        this.previousTarget = this.weather;
        this.previousValues = { ...sky[this.weather] };
        this.current = { ...sky[this.weather] };
        this.weatherLeft = state?.weatherLeft ?? rng.between(210, 360);
        this.cycleHour = state?.cycleHour ?? cfg.hour;
        this.orchard = new Orchard(cfg.seed, state?.berries, state?.crops);
        this.blooms = state?.blooms ?? .60;
        this.mushrooms = state?.mushrooms ?? .15;
        this.settle(offlineSeconds, cfg);
        this.hour = cfg.time === 'local' ? localHour(stamp) : cfg.time === 'fixed' ? cfg.hour : this.cycleHour;
    }
    settle(seconds, cfg) {
        seconds = clamp(seconds, 0, 4 * 3600);
        this.orchard.grow(seconds);
        if (cfg.time === 'cycle')
            this.cycleHour = (this.cycleHour + seconds * 24 / (60 * cfg.cycleMinutes)) % 24;
    }
    step(dt, cfg, stamp) {
        this.elapsed += dt;
        this.season.step(dt, stamp, cfg.seasonDays);
        if (cfg.time === 'cycle')
            this.cycleHour = (this.cycleHour + dt * 24 / (60 * cfg.cycleMinutes)) % 24;
        this.hour = cfg.time === 'local' ? localHour(stamp) : cfg.time === 'fixed' ? cfg.hour : this.cycleHour;
        if (cfg.weather === 'auto') {
            this.weatherLeft -= dt;
            if (this.weatherLeft <= 0) {
                this.autoWeather = this.rng.pick(next[this.autoWeather]);
                this.weatherLeft = this.rng.between(180, 480);
            }
        }
        const target = cfg.weather === 'auto' ? this.autoWeather : cfg.weather;
        if (target !== this.previousTarget) {
            this.previousValues = { ...this.current };
            this.previousTarget = target;
            this.blend = 0;
            this.blendSeconds = this.manual ? 2.4 : 22;
        }
        this.manual = false;
        this.weather = target;
        this.blend = clamp(this.blend + dt / this.blendSeconds, 0, 1);
        const t = this.blend * this.blend * (3 - 2 * this.blend);
        for (const key of ['cloud', 'rain', 'wind', 'fog'])
            this.current[key] = this.previousValues[key] + (sky[target][key] - this.previousValues[key]) * t;
        this.wetness = surfaceWetness(this.wetness, dt, this.current.rain, this.current.wind, this.hour > 7 && this.hour < 19 ? 1 - this.current.cloud : 0);
        this.gust = Math.max(0, this.gust - dt / 12);
        // Integrating velocity prevents a change of wind from moving a whole day's distance at once.
        this.animationTime += cfg.ambient * dt;
        this.windDistance += this.wind() * cfg.ambient * dt;
        this.orchard.grow(dt, this.current.rain);
        const flowerTarget = .54 + .32 * Math.sin((this.elapsed + 380) / 1900);
        this.blooms += (flowerTarget - this.blooms) * Math.min(1, dt / 1800);
        this.mushrooms = clamp(this.mushrooms + dt * (this.current.rain > .23 ? 1 / 650 : -1 / 5200), 0, 1);
    }
    wind() {
        return this.current.wind * (.73 + .22 * Math.sin(this.elapsed / 13) + .14 * Math.sin(this.elapsed / 31)) + this.gust;
    }
    snapshot() {
        return {
            wetness: this.wetness, season: this.season.snapshot(),
            berries: this.berries.slice(), crops: this.orchard.crops.map(c => ({ ...c })), blooms: this.blooms, mushrooms: this.mushrooms, weather: this.autoWeather, weatherLeft: this.weatherLeft, cycleHour: this.cycleHour
        };
    }
}
