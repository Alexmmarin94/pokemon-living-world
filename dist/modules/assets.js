import { rarityRates } from './spawning.js';
function safePath(path) {
    return !path.includes('..') && !path.includes('\\') && /^(art|local-assets)\/[a-zA-Z0-9._/-]+$/.test(path);
}
function address(path) {
    if (!safePath(path))
        throw Error('Invalid local asset path.');
    return window.__WORLD_FILES__?.[path] ?? new URL(path, document.baseURI).href;
}
async function json(path) {
    const embedded = window.__WORLD_FILES__?.[path];
    if (embedded)
        return JSON.parse(embedded);
    const r = await fetch(address(path));
    if (!r.ok)
        throw Error('Cannot read ' + path);
    return await r.json();
}
function picture(path) {
    return new Promise((ok, fail) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => fail(Error('Cannot load ' + path));
        img.src = address(path);
    });
}
export function validFrame(f) {
    return !!f && typeof f.file === 'string' && safePath(f.file) && f.file.startsWith('local-assets/') && [f.w, f.h, f.frames, f.dirs, f.anchorX, f.anchorY].every(Number.isFinite) &&
        [f.w, f.h, f.frames, f.dirs].every(Number.isInteger) && f.w > 0 && f.w <= 256 && f.h > 0 && f.h <= 256 && f.frames > 0 && f.frames <= 64 && [1, 8].includes(f.dirs) &&
        (f.surfaceCut === undefined || Number.isInteger(f.surfaceCut) && f.surfaceCut >= 0 && f.surfaceCut <= f.anchorY) &&
        (!f.feet || Array.isArray(f.feet) && f.feet.length === f.frames * f.dirs) &&
        Array.isArray(f.durations) && f.durations.length === f.frames && f.durations.every(d => Number.isFinite(d) && d > 0);
}
export class Assets {
    map;
    species;
    pack;
    custom;
    ground;
    scenery;
    rates;
    gestures;
    cache = new Map();
    loading = new Map();
    broken = new Set();
    constructor(map, species, pack, custom, ground, scenery, rates, gestures) {
        this.map = map;
        this.species = species;
        this.pack = pack;
        this.custom = custom;
        this.ground = ground;
        this.scenery = scenery;
        this.rates = rates;
        this.gestures = gestures;
    }
    static async load() {
        const [map, species, pack, custom, ground, scenery, ecology, gestures] = await Promise.all([json('art/map.json'), json('art/species.json'),
            json('local-assets/residents/pack.json'), json('local-assets/overrides.json').catch(() => ({})), picture('art/ground.png'), picture('art/scenery.png'), json('art/ecology.json'), json('local-assets/residents/gestures.json').catch(() => ({}))]);
        return new Assets(map, species, pack, custom && typeof custom === 'object' ? custom : {}, ground, scenery, rarityRates(ecology.rarity), gestures ?? {});
    }
    reference(s) {
        return this.frames(s, 'walk')[0];
    }
    portrait(s) {
        const f = this.frames(s, s.id === 129 ? 'swim' : 'walk')[0];
        return f ? { frame: f, src: address(f.file) } : undefined;
    }
    hasShiny(s) {
        return !!this.pack[s.art]?.shiny || validFrame(this.custom[s.art]?.shiny);
    }
    frames(s, key) {
        const orig = this.pack[s.art], custom = this.custom[s.art];
        const shiny = key.startsWith('shiny');
        const candidates = shiny ? [custom?.[key], orig?.[key], custom?.shiny, orig?.shiny] :
            [custom?.[key], orig?.[key], custom?.walk, orig?.walk];
        return candidates.filter((f) => !!f && validFrame(f) && !this.broken.has(f.file));
    }
    get(s, key) {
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
    gesture(s, key, shiny, direction) {
        const clip = this.gestures[s.id]?.[key];
        if (!clip?.directions?.includes(direction))
            return;
        const frame = shiny ? clip.shiny : clip.normal;
        if (!validFrame(frame))
            return;
        const art = this.cache.get(frame.file);
        if (!art) {
            void this.prepare(frame);
            return;
        }
        this.cache.delete(frame.file);
        this.cache.set(frame.file, art);
        return art;
    }
    async ready(s, key = 'walk') {
        for (const f of this.frames(s, key)) {
            await this.prepare(f);
            if (this.cache.has(f.file))
                return;
        }
    }
    prepare(f) {
        if (this.cache.has(f.file) || this.broken.has(f.file))
            return Promise.resolve();
        const inFlight = this.loading.get(f.file);
        if (inFlight)
            return inFlight;
        const job = picture(f.file).then(image => {
            if (image.naturalWidth !== f.w * f.frames || image.naturalHeight !== f.h * f.dirs)
                throw Error('Sprite sheet dimensions differ from its manifest.');
            if (this.cache.size >= 52)
                this.cache.delete(this.cache.keys().next().value);
            this.cache.set(f.file, { image, frame: f });
        }).catch(error => {
            console.error('Sprite asset failed to load:', f.file, error);
            this.broken.add(f.file);
        }).finally(() => this.loading.delete(f.file));
        this.loading.set(f.file, job);
        return job;
    }
}
