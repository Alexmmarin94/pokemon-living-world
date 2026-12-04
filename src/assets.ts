import { rarityRates, type RATES } from './spawning.js';
import type { Frame, MapData, SheetSet, Sheets, Species } from './types.js';
declare global {
    interface Window {
        __WORLD_FILES__?: Record<string, string>;
    }
}
function safePath(path: string) {
    return !path.includes('..') && !path.includes('\\') && /^(art|local-assets)\/[a-zA-Z0-9._/-]+$/.test(path);
}
function address(path: string) {
    if (!safePath(path))
        throw Error('Invalid local asset path.');
    return window.__WORLD_FILES__?.[path] ?? new URL(path, document.baseURI).href;
}
async function json<T>(path: string): Promise<T> {
    const embedded = window.__WORLD_FILES__?.[path];
    if (embedded)
        return JSON.parse(embedded) as T;
    const r = await fetch(address(path));
    if (!r.ok)
        throw Error('Cannot read ' + path);
    return await r.json() as T;
}
function picture(path: string): Promise<HTMLImageElement> {
    return new Promise((ok, fail) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => fail(Error('Cannot load ' + path));
        img.src = address(path);
    });
}
export type Drawing = {
    frame: Frame;
    image: HTMLImageElement;
};
export function validFrame(f: Frame): boolean {
    return !!f && typeof f.file === 'string' && safePath(f.file) && f.file.startsWith('local-assets/') && [f.w, f.h, f.frames, f.dirs, f.anchorX, f.anchorY].every(Number.isFinite) &&
        [f.w, f.h, f.frames, f.dirs].every(Number.isInteger) && f.w > 0 && f.w <= 256 && f.h > 0 && f.h <= 256 && f.frames > 0 && f.frames <= 64 && [1, 8].includes(f.dirs) &&
        (f.surfaceCut === undefined || Number.isInteger(f.surfaceCut) && f.surfaceCut >= 0 && f.surfaceCut <= f.anchorY) &&
        (!f.feet || Array.isArray(f.feet) && f.feet.length === f.frames * f.dirs) &&
        Array.isArray(f.durations) && f.durations.length === f.frames && f.durations.every(d => Number.isFinite(d) && d > 0);
}
type Gestures = Partial<Record<number, Record<string, {normal: Frame; shiny: Frame; directions: number[]}>>>;
export class Assets {
    private cache = new Map<string, Drawing>();
    private loading = new Map<string, Promise<void>>();
    private broken = new Set<string>();
    private constructor(readonly map: MapData, readonly species: Species[], readonly pack: Sheets, readonly custom: Partial<Sheets>, readonly ground: HTMLImageElement, readonly scenery: HTMLImageElement, readonly rates: typeof RATES, readonly gestures: Gestures) {
    }
    static async load() {
        const [map, species, pack, custom, ground, scenery, ecology, gestures] = await Promise.all([json<MapData>('art/map.json'), json<Species[]>('art/species.json'),
            json<Sheets>('local-assets/residents/pack.json'), json<Partial<Sheets>>('local-assets/overrides.json').catch(() => ({})), picture('art/ground.png'), picture('art/scenery.png'), json<{
                rarity: unknown;
            }>('art/ecology.json'), json<Gestures>('local-assets/residents/gestures.json').catch(() => ({}))]);
        return new Assets(map, species, pack, custom && typeof custom === 'object' ? custom : {}, ground, scenery, rarityRates(ecology.rarity), gestures ?? {});
    }
    reference(s: Species) {
        return this.frames(s, 'walk')[0];
    }
    portrait(s: Species) {
        const f = this.frames(s, s.id === 129 ? 'swim' : 'walk')[0];
        return f ? { frame: f, src: address(f.file) } : undefined;
    }
    hasShiny(s: Species) {
        return !!this.pack[s.art]?.shiny || validFrame(this.custom[s.art]?.shiny as Frame);
    }
    private frames(s: Species, key: keyof SheetSet) {
        const orig = this.pack[s.art], custom = this.custom[s.art];
        const shiny = key.startsWith('shiny');
        const candidates = shiny ? [custom?.[key], orig?.[key], custom?.shiny, orig?.shiny] :
            [custom?.[key], orig?.[key], custom?.walk, orig?.walk];
        return candidates.filter((f): f is Frame => !!f && validFrame(f) && !this.broken.has(f.file));
    }
    get(s: Species, key: keyof SheetSet): Drawing | undefined {
        const list = this.frames(s, key);
        if (list[0] && !this.cache.has(list[0].file))
            void this.prepare(list[0]);
        for (const f of list) {
            const v = this.cache.get(f.file);
            if (v) {
                this.cache.delete(f.file);
                this.cache.set(f.file, v);
                return v;
            }
        }
        return undefined;
    }
    gesture(s: Species, key: string, shiny: boolean, direction: number): Drawing | undefined {
        const clip = this.gestures[s.id]?.[key];
        if (!clip?.directions?.includes(direction)) return;
        const frame = shiny ? clip.shiny : clip.normal;
        if (!validFrame(frame)) return;
        const art = this.cache.get(frame.file);
        if (!art) { void this.prepare(frame); return; }
        this.cache.delete(frame.file);
        this.cache.set(frame.file, art);
        return art;
    }
    async ready(s: Species, key: keyof SheetSet = 'walk') {
        for (const f of this.frames(s, key)) {
            await this.prepare(f);
            if (this.cache.has(f.file))
                return;
        }
    }
    private prepare(f: Frame) {
        if (this.cache.has(f.file) || this.broken.has(f.file))
            return Promise.resolve();
        const inFlight = this.loading.get(f.file);
        if (inFlight)
            return inFlight;
        const job = picture(f.file).then(image => {
            if (image.naturalWidth !== f.w * f.frames || image.naturalHeight !== f.h * f.dirs)
                throw Error('Sprite sheet dimensions differ from its manifest.');
            if (this.cache.size >= 52)
                this.cache.delete(this.cache.keys().next().value!);
            this.cache.set(f.file, { image, frame: f });
        }).catch(error => {
            console.error('Sprite asset failed to load:', f.file, error);
            this.broken.add(f.file);
        }).finally(() => this.loading.delete(f.file));
        this.loading.set(f.file, job);
        return job;
    }
}
