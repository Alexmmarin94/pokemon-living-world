import { cleanNeighborhood, type NeighborhoodState } from './neighborhood.js';
import { cleanCozy, type CozyState } from './cozy-scenes.js';
import { cleanSpecial, type SpecialState } from './special-visits.js';
import { Seasons, cleanSeason, surfaceWetness, type SeasonState } from './seasons.js';
import { orchardTreeCount, Orchard, validCrop, type Crop } from './orchard.js';
import { clamp, type Weather } from './types.js';
import { Random } from './random.js';
import { isRain, WEATHERS, type Settings } from './settings.js';
type WeatherValues = {
    cloud: number;
    rain: number;
    wind: number;
    fog: number;
};
const sky: Record<Weather, WeatherValues> = {
    clear: { cloud: .04, rain: 0, wind: .22, fog: 0 }, 'partly-cloudy': { cloud: .38, rain: 0, wind: .48, fog: 0 },
    overcast: { cloud: .76, rain: 0, wind: .44, fog: 0 }, breeze: { cloud: .19, rain: 0, wind: .9, fog: 0 },
    drizzle: { cloud: .65, rain: .45, wind: .45, fog: .10 }, rain: { cloud: .88, rain: .88, wind: .62, fog: .14 },
    mist: { cloud: .42, rain: 0, wind: .12, fog: .70 }
};
const next: Record<Weather, Weather[]> = {
    clear: ['partly-cloudy', 'breeze', 'mist'], 'partly-cloudy': ['clear', 'breeze', 'overcast', 'drizzle'],
    overcast: ['partly-cloudy', 'drizzle', 'mist', 'rain'], breeze: ['clear', 'partly-cloudy', 'overcast'],
    drizzle: ['overcast', 'rain', 'partly-cloudy', 'mist'], rain: ['drizzle', 'overcast'], mist: ['clear', 'partly-cloudy', 'overcast']
};
export type HabitatState = {
    wetness?: number;
    dryLeft?: number;
    recentVisitors?: { land?: number; water?: number; air?: number };
    campCursor?: number;
    visitRandom?: number;
    lastEast?: number;
    lastTrails?: Record<number, number>;
    season?: SeasonState;
    berries: number[];
    crops?: (Crop | undefined)[];
    blooms: number;
    mushrooms: number;
    weather: Weather;
    mewLeft?: number;
    mewRandom?: number;
    shinyRandom?: number;
    specials?: SpecialState;
    weatherLeft: number;
    cycleHour: number;
    virtualDay?: number;
    cozy?: CozyState;
    neighborhood?: NeighborhoodState;
};
export function cleanHabitat(raw: unknown): HabitatState | undefined {
    if (!raw || typeof raw !== 'object')
        return;
    const r = raw as HabitatState;
    if (!Array.isArray(r.berries) || ![2, 3, 4, orchardTreeCount].includes(r.berries.length) || !r.berries.every(Number.isFinite) ||
        ![r.blooms, r.mushrooms, r.weatherLeft, r.cycleHour].every(Number.isFinite) || !WEATHERS.includes(r.weather))
        return;
    const count = r.berries.length === 3 ? 2 : r.berries.length;
    const crops = Array.isArray(r.crops) && r.crops.length >= count ?
        Array.from({ length: count }, (_, i) => validCrop(r.crops![i]) ? { ...r.crops![i] } : undefined) : undefined;
    return {
        wetness: Number.isFinite(r.wetness) ? clamp(r.wetness!, 0, 1) : 0, season: cleanSeason(r.season),
        dryLeft: Number.isFinite(r.dryLeft) ? clamp(r.dryLeft!, 0, 60) : undefined,
        campCursor: Number.isSafeInteger(r.campCursor) && r.campCursor! >= 0 ? r.campCursor : undefined,
        visitRandom: Number.isSafeInteger(r.visitRandom) ? r.visitRandom! >>> 0 : undefined,
        lastEast: Number.isSafeInteger(r.lastEast) ? r.lastEast : undefined,
        lastTrails: Object.fromEntries(Object.entries(r.lastTrails ?? {}).filter(([id, y]) =>
            /^[1-9]\d{0,3}$/.test(id) && Number.isInteger(y) && y >= 0 && y <= 300).slice(0, 256)),
        recentVisitors: Object.fromEntries((['land','water','air'] as const)
            .filter(k => Number.isSafeInteger(r.recentVisitors?.[k])).map(k => [k, r.recentVisitors![k]])),
        crops,
        berries: r.berries.slice(0, count).map(x => clamp(x, 0, 1)), blooms: clamp(r.blooms, 0, 1), mushrooms: clamp(r.mushrooms, 0, 1),
        specials: cleanSpecial(r.specials), cozy: cleanCozy(r.cozy), neighborhood: cleanNeighborhood(r.neighborhood),
        virtualDay: Number.isSafeInteger(r.virtualDay) ? (r.virtualDay! & 7) : undefined,
        shinyRandom: Number.isSafeInteger(r.shinyRandom) ? r.shinyRandom! >>> 0 : undefined,
        mewRandom: Number.isSafeInteger(r.mewRandom) ? r.mewRandom! >>> 0 : undefined,
        mewLeft: Number.isFinite(r.mewLeft) ? Math.max(0, r.mewLeft!) : undefined, weather: r.weather, weatherLeft: clamp(r.weatherLeft, 0, 480), cycleHour: ((r.cycleHour % 24) + 24) % 24
    };
}
export function localHour(ms: number) {
    const d = new Date(ms);
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 3600000;
}
export function periodWeight(period: string, h: number) {
    const day = h >= 6 && h < 19, night = h >= 20 || h < 5, twilight = (h >= 4.5 && h < 8.5) || (h >= 17 && h < 21);
    switch (period) {
        case 'day': return night ? 0 : day ? 1.35 : .36;
        case 'night': return day && !twilight ? 0 : night ? 1.55 : .62;
        case 'dawn': return h >= 5 && h < 10 ? 1.65 : night ? .14 : .74;
        case 'twilight': return twilight ? 1.85 : .48;
        default: return 1;
    }
}
export function weatherWeight(pref: string, w: Weather) {
    const map: Record<string, Weather[]> = {
        fair: ['clear', 'partly-cloudy'], rain: ['rain', 'drizzle'], mist: ['mist', 'drizzle'], cloudy: ['overcast', 'partly-cloudy'], breeze: ['breeze', 'partly-cloudy']
    };
    return map[pref]?.includes(w) ? 1.8 : 1;
}
// The persisted clock stores linear phase in hour units. Only display time warps.
const solarSegments = [[0, 5.5], [4, 8], [18, 17], [25, 20.5], [36, 29.5]];
const slopes = solarSegments.slice(1).map(([time, hour], i) =>
    (hour - solarSegments[i][1]) / (time - solarSegments[i][0]));
const tangents = solarSegments.map((_, i) => {
    const a = slopes[(i + slopes.length - 1) % slopes.length], b = slopes[i % slopes.length];
    return 2 * a * b / (a + b);
});
export function solarHour(phase: number) {
    const t = ((phase + 18.5) % 24) * 1.5;
    for (let i = 1; i < solarSegments.length; i++) {
        const [end, hour] = solarSegments[i], [start, prior] = solarSegments[i - 1];
        if (t <= end) {
            const span = end - start, u = (t - start) / span;
            const blend = u * u * (3 - 2 * u);
            const first = u * (1 - u) ** 2 * tangents[i - 1];
            const last = u * u * (u - 1) * tangents[i];
            return (prior + (hour - prior) * blend + span * (first + last)) % 24;
        }
    }
    return 5.5;
}
export function solarPhase(hour: number) {
    const normalized = hour < 5.5 ? hour + 24 : hour;
    let low = 0, high = 24;
    for (let i = 0; i < 48; i++) {
        const center = (low + high) / 2;
        const value = solarHour((center + 5.5) % 24);
        if ((value < 5.5 ? value + 24 : value) < normalized) low = center;
        else high = center;
    }
    return ((low + high) / 2 + 5.5) % 24;
}
export class Environment {
    wetness: number;
    private dryLeft: number;
    get snow() {
        const { from, to, mix } = this.season.blend;
        return from === 'winter' ? 1 - mix : to === 'winter' ? mix : 0;
    }
    get showers() { return !this.resting && isRain(this.weather) && this.snow < .5; }
    private forecast(cfg: Settings) {
        const weather = cfg.weather === 'auto' ? this.autoWeather : cfg.weather;
        return cfg.rest && isRain(weather) ? 'clear' : weather;
    }
    readonly season: Seasons;
    weather: Weather;
    private autoWeather: Weather;
    private previousValues: WeatherValues;
    private previousTarget: Weather;
    weatherLeft: number;
    blend = 1;
    private blendSeconds = 22;
    private manual = false;
    quickWeather() {
        this.manual = true;
    }
    hour: number;
    private resting: boolean;
    private twilight?: { from: number; elapsed: number; delta: number };
    get motionRate() { return this.resting ? .54 : 1; }
    lastHourChange = -Infinity;
    rainDue(cfg: Settings, within = 30) {
        if (cfg.rest || this.snow >= .5 || cfg.weather !== 'auto' || this.current.rain > .03 || this.weatherLeft > within) return false;
        // The weather stream is independent of fauna and atmosphere. Peek without advancing it.
        const preview = new Random(this.rng.state);
        return ['drizzle', 'rain'].includes(preview.pick(next[this.autoWeather]));
    }
    cycleHour: number;
    current: WeatherValues;
    virtualDay: number;
    get fullMoon() { return this.virtualDay === 0 && (this.hour >= 19.8 || this.hour < 5.6); }
    private gustIn = 54;
    private breezePulse = 10;
    private readonly airRng: Random;
    readonly orchard: Orchard;
    get berries() {
        return this.orchard.growth;
    }
    blooms: number;
    mushrooms: number;
    gust = 0;
    elapsed = 0;
    animationTime = 0;
    windDistance = 0;
    constructor(readonly rng: Random, cfg: Settings, stamp: number, state?: HabitatState, offlineSeconds = 0, trees?: readonly [number, number][]) {
        this.wetness = state?.wetness ?? 0;
        this.dryLeft = state?.dryLeft ?? 60;
        this.season = new Seasons(stamp, cfg.seasonDays, state?.season);
        this.season.selection = cfg.season;
        this.resting = cfg.rest;
        this.autoWeather = state?.weather ?? rng.pick(['clear', 'clear', 'partly-cloudy', 'breeze', 'mist'] as const);
        this.weather = this.forecast(cfg);
        this.previousTarget = this.weather;
        this.previousValues = { ...sky[this.weather] };
        this.current = { ...sky[this.weather] };
        this.weatherLeft = state?.weatherLeft ?? rng.between(210, 360);
        this.cycleHour = state?.virtualDay === undefined ? solarPhase(state?.cycleHour ?? cfg.hour) : state.cycleHour;
        this.virtualDay = state?.virtualDay ?? 0;
        this.airRng = new Random((cfg.seed ^ 0x7d814cd3) >>> 0);
        const neighbors = trees?.map(([x, y], i) => {
            let neighbor = -1, best = Infinity;
            trees.forEach(([xx, yy], j) => {
                const d = Math.hypot(x - xx, y - yy);
                if (j !== i && d < best) { best = d; neighbor = j; }
            });
            return neighbor;
        });
        this.orchard = new Orchard(cfg.seed, state?.berries, state?.crops, trees?.length, neighbors);
        this.blooms = state?.blooms ?? .60;
        this.mushrooms = state?.mushrooms ?? .15;
        this.settle(offlineSeconds, cfg);
        this.hour = this.targetHour(cfg, stamp);
    }
    private targetHour(cfg: Settings, stamp: number) {
        if (cfg.rest) return 22.5;
        return cfg.time === 'local' ? localHour(stamp) : cfg.time === 'fixed' ? cfg.hour : solarHour(this.cycleHour);
    }
    settle(seconds: number, cfg: Settings) {
        seconds = clamp(seconds, 0, 4 * 3600);
        if (seconds && !this.showers) this.dry(seconds);
        this.orchard.grow(seconds);
        if (cfg.time === 'cycle' && !cfg.rest)
            this.advanceSolar(seconds, cfg);
    }
    private dry(seconds: number) {
        if (!this.wetness) return;
        const left = Math.max(0, this.dryLeft - seconds);
        this.wetness = left ? this.wetness * left / this.dryLeft : 0;
        this.dryLeft = left;
    }
    private advanceSolar(seconds: number, cfg: Settings) {
        const nextPhase = this.cycleHour + seconds * 24 / (60 * cfg.cycleMinutes);
        const dawns = Math.floor((nextPhase - 5.5) / 24) - Math.floor((this.cycleHour - 5.5) / 24);
        this.virtualDay = (this.virtualDay + dawns) % 8;
        this.cycleHour = nextPhase % 24;
    }
    gustAt(x: number) {
        const u = (this.breezePulse - x / 340) / 4.5;
        return u > 0 && u < 1 ? Math.sin(u * Math.PI) * .67 : 0;
    }
    step(dt: number, cfg: Settings, stamp: number) {
        this.elapsed += dt;
        this.season.selection = cfg.season;
        this.season.step(dt, stamp, cfg.seasonDays);
        const before = this.hour;
        if (cfg.rest !== this.resting) {
            const delta = (this.targetHour(cfg, stamp) - before + 36) % 24 - 12;
            this.twilight = { from: before, elapsed: 0, delta };
            this.resting = cfg.rest;
        }
        if (cfg.time === 'cycle' && !cfg.rest)
            this.advanceSolar(dt, cfg);
        this.hour = this.targetHour(cfg, stamp);
        if (this.twilight) {
            const from = this.twilight.from;
            const u = Math.min(1, (this.twilight.elapsed += dt) / 4);
            // Keep the chosen direction even if the running clock passes the 12-hour midpoint.
            const turn = this.twilight.delta;
            const delta = turn + (this.hour - from - turn + 36) % 24 - 12;
            if (u < 1) this.hour = (24 + from + delta * u * u * (3 - 2 * u)) % 24;
            else this.twilight = undefined;
        }
        else if (!cfg.rest && cfg.time !== 'fixed' && (Math.floor(before) + 1) % 24 === Math.floor(this.hour) &&
            (24 + this.hour - before) % 24 < .1) this.lastHourChange = this.elapsed;
        if (cfg.weather === 'auto' && !cfg.rest) {
            this.weatherLeft -= dt;
            if (this.weatherLeft <= 0) {
                this.autoWeather = this.rng.pick(next[this.autoWeather]);
                this.weatherLeft = this.rng.between(180, 480);
            }
        }
        const target = this.forecast(cfg);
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
        for (const key of ['cloud', 'rain', 'wind', 'fog'] as const)
            this.current[key] = this.previousValues[key] + (sky[target][key] - this.previousValues[key]) * t;
        if (cfg.rest) this.current.rain = this.previousValues.rain = 0;
        if (this.showers) {
            this.dryLeft = 60;
            this.wetness = surfaceWetness(this.wetness, dt, this.current.rain);
        } else this.dry(dt);
        this.gust = Math.max(0, this.gust - dt / 12);
        this.gustIn -= dt;
        this.breezePulse += dt;
        if (this.gustIn <= 0) {
            this.breezePulse = 0;
            this.gustIn = this.airRng.between(42, 119);
        }
        // Integrating velocity prevents a change of wind from moving a whole day's distance at once.
        this.animationTime += cfg.ambient * this.motionRate * dt;
        this.windDistance += this.wind() * cfg.ambient * this.motionRate * dt;
        this.orchard.grow(dt, this.current.rain);
        const flowerTarget = .54 + .32 * Math.sin((this.elapsed + 380) / 1900);
        this.blooms += (flowerTarget - this.blooms) * Math.min(1, dt / 1800);
        this.mushrooms = clamp(this.mushrooms + dt * (this.current.rain > .23 ? 1 / 650 : -1 / 5200), 0, 1);
    }
    wind() {
        return this.current.wind * (.73 + .22 * Math.sin(this.elapsed / 13) + .14 * Math.sin(this.elapsed / 31)) + this.gust;
    }
    snapshot(): HabitatState {
        return {
            wetness: this.wetness, dryLeft: this.dryLeft, season: this.season.snapshot(),
            berries: this.berries.slice(), crops: this.orchard.crops.map(c => ({ ...c })), blooms: this.blooms, mushrooms: this.mushrooms, weather: this.autoWeather, weatherLeft: this.weatherLeft, cycleHour: this.cycleHour, virtualDay: this.virtualDay
        };
    }
}
