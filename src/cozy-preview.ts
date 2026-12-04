import { setState, type Resident } from './behaviour.js';
import { advanceFlight, beginFlight } from './flight.js';
import { habits, priorityScenes, profiles } from './cozy-profiles.js';
import type { OccasionId } from './cozy-scenes.js';
import type { Lane } from './types.js';
import type { World } from './world.js';

export function previewResident(w: World, id: number, x: number, y: number, preferred?: Lane) {
    const species = w.species.find(s => s.id === id);
    if (!species) return;
    const lane = preferred ?? (species.abilities.includes('fly') ? 'air' : species.abilities.includes('swim') ? 'water' : 'land');
    const a = w.spawn(lane, true, species, undefined, lane === 'air' && [16, 333, 396, 722].includes(id), true);
    if (!a) return;
    if (lane !== 'air') {
        const p = w.nav.nearest({ x, y }, lane);
        Object.assign(a, p, { prev: { ...p }, path: [], visitLeft: 120, depth: lane === 'water' ? .21 : 0 });
        setState(a, 'idle', 50);
    }
    return a;
}
export function previewAir(a: Resident, x: number, waterline: number, crossing = 24) {
    const west = x > 340, from = { x: west ? 572 : -60, y: waterline - 9 };
    const to = { x: west ? -60 : 572, y: waterline + 13 };
    beginFlight(a, { from, to, first: crossing, last: 0, pause: 0, height: 36, bend: 14, mythical: false });
    // Show the two independent flights already in progress, at their real phase.
    a.age = Math.abs(x - from.x) / 632 * crossing;
    advanceFlight(a);
    a.prev = { x: a.x, y: a.y };
}

export function cozyPreview(w: World, preview: string, query: URLSearchParams) {
    if (!['cozy', 'cozy-event', 'cozy-species', 'cozy-moment'].includes(preview)) return;
    w.residents.length = 0;
    const name = query.get('scene')?.toUpperCase() ?? 'C-P01';
    if (preview === 'cozy') {
        const id = Object.hasOwn(priorityScenes, name) ? name as keyof typeof priorityScenes : 'C-P01';
        const { ids, style } = priorityScenes[id];
        const positions: [number, number, Lane][] = id === 'C-P01' ? [[273, 155, 'air'], [242, 170, 'air']] :
            id === 'C-P03' || id === 'C-P15' ? [[381, 126, 'water'], [417, 155, 'water']] :
            id === 'C-P04' || id === 'C-P05' || id === 'C-P08' || id === 'C-P10' ? [[295, 164, ids[0] === 270 ? 'water' : 'land'], [349, 161, ids[1] === 595 ? 'land' : 'water']] :
            id === 'C-P07' ? [[302, 169, 'land'], [346, 167, 'water'], [370, 182, 'water']] :
            id === 'C-P09' ? [[83, 208, 'land'], [118, 205, 'land']] :
            id === 'C-P11' ? [[136, 121, 'air'], [145, 114, 'land']] :
            id === 'C-P12' ? [[290, 173, 'land'], [261, 178, 'land']] :
            [[211, 165, 'land'], [248, 172, 'land']];
        const group: Resident[] = [];
        ids.forEach((species, i) => {
            const [x, y, lane] = positions[i];
            const a = previewResident(w, species, x, y, lane);
            if (!a) return;
            if (lane === 'air') previewAir(a, x, y);
            group.push(a);
        });
        if (style === 'gift') w.env.orchard.growth[1] = 1;
        if (group.length === ids.length) w.cozy.startPair(w, group, style, id);
        return;
    }
    if (preview === 'cozy-species') {
        const id = Number(query.get('species')) || 270;
        const a = previewResident(w, id, id === 417 ? 103 : 354, id === 417 ? 208 : 172);
        if (!a) return;
        if (!a.flight) {
            const profile = profiles[id];
            const action = id === 270 ? 'float' : id === 417 ? 'gift' :
                profile?.[query.get('action') === 'b' ? 1 : 0] ?? habits[id];
            if (action) w.cozy.startSolo(w, a, action);
        }
        if (id === 417) previewResident(w, 650, 122, 210, 'land');
        return;
    }
    if (preview === 'cozy-event') {
        const id = /^C-E0[1-6]$/.test(name) ? name as OccasionId : 'C-E01';
        if (id === 'C-E03') {
            previewResident(w, 116, 367, 140, 'water');
            previewResident(w, 370, 410, 159, 'water');
            previewResident(w, 118, 374, 174, 'water');
        } else {
            previewResident(w, id === 'C-E06' ? 4 : 133, id === 'C-E06' ? 202 : 264, 169, 'land');
            previewResident(w, id === 'C-E06' ? 37 : 152, id === 'C-E06' ? 234 : 298, 173, 'land');
            previewResident(w, 270, 382, 168, 'water');
        }
        if (id === 'C-E05') w.env.wetness = 1;
        w.cozy.tryEvent(w, id, true);
        return;
    }
    const clean = query.get('moment') === 'after-rain';
    if (clean) w.env.wetness = 1;
    previewResident(w, clean ? 37 : 152, 225, 175, 'land');
    previewResident(w, 831, 207, 204, 'land');
    previewResident(w, 270, 361, 170, 'water');
    previewResident(w, w.env.hour > 19 ? 313 : 267, 300, 180, 'air');
}
