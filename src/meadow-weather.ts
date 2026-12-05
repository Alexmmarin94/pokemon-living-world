import { blossom } from './cozy-sites.js';
import type { AtmosphereEvent } from './cozy-scenes.js';
import { distance, type Point } from './types.js';
import type { World } from './world.js';
import type { Beat } from './signatures.js';

// A school forms behind the first swimmer; the last arrival peels away first.
export const weatherBeats: Partial<Record<string, Beat[]>> = {
    'C-E03': [
        { at: 0, role: 0, cue: 'step', motion: 'current', effect: 'ripple' },
        { at: 2, role: 1, cue: 'step', motion: 'trail' },
        { at: 4, role: 2, cue: 'step', motion: 'trail' },
        { at: 7, role: 0, cue: 'step', motion: 'turn' },
        { at: 9, role: 1, cue: 'step', motion: 'trail' },
        { at: 10, role: 2, cue: 'step', motion: 'spread' },
        { at: 13, role: 1, cue: 'step', motion: 'spread' },
        { at: 15, role: 0, cue: 'surface', face: 'lake' }
    ],
    'C-E04': [
        { at: 0, role: 0, cue: 'look', face: 'lake' },
        { at: 2, role: 1, cue: 'look', face: 'partner' },
        { at: 5, role: 1, cue: 'rest', face: 'lake' },
        { at: 7, role: 2, cue: 'rest', face: 'lake' },
        { at: 14, role: 0, cue: 'rest', face: 'lake' }
    ]
};

export type Petal = Point & { from: Point; landed: number; wet: boolean; leaf?: boolean };

// Land one of the visible petals at the foot of an open flower. The other
// events have their own visual anchors in drawCozyAir.
export function noticeWeather(w: World, event: AtmosphereEvent, dt: number) {
    const age = event.age;
    const crosses = (time: number) => age < time && age + dt >= time;
    if (event.id === 'C-E01' && age === 0) {
        const flowers = w.map.flowers.map(([x, y], i) => ({ x, y, i }))
            .filter(p => blossom(w, p.i) === 'open')
            .sort((a, b) => distance(a, event.origin) - distance(b, event.origin));
        const flower = flowers[0];
        if (!flower) return;
        const landing = { x: flower.x + 14, y: flower.y + 8 };
        const wet = w.nav.isWater(landing);
        const point = w.nav.nearest(landing, wet ? 'water' : 'land');
        w.cozy.petal = { ...point, from: flower, landed: w.time + 4, wet };
    } else if (event.id === 'C-E01' && crosses(4) && w.cozy.petal) {
        w.cozy.notice(w, w.cozy.petal, 'petal', event.id);
    } else if (event.id === 'C-E02' && crosses(3)) {
        const lakeside = w.residents.some(a => distance(a, { x: 387, y: 141 }) < 84);
        w.cozy.notice(w, lakeside ? { x: 387, y: 141 } : { x: 246, y: 201 }, 'light', event.id);
    } else if (event.id === 'C-E05' && crosses(4) && w.env.wetness > .15) {
        w.cozy.notice(w, event.origin, 'weather', event.id);
    }
}

// The local autumn gust at the dock carries a leaf from the path into the cove.
export function windfall(w: World, dt: number) {
    if (w.time % 75 >= dt && !w.cozy.petal?.leaf) return;
    if (w.cozy.event || w.specials.busy || w.env.season.blend.from !== 'autumn') return;
    if (!w.cozy.petal && w.env.gustAt(286) > .3) {
        const from = w.nav.nearest({x:273, y:158}, 'land');
        const to = w.nav.nearest({x:334, y:166}, 'water');
        w.cozy.petal = {...to, from, wet:true, leaf:true, landed:w.time + 4};
    }
    const p = w.cozy.petal;
    if (p?.leaf && w.time >= p.landed && w.time - dt < p.landed)
        w.cozy.notice(w, p, 'petal', 'Autumn leaf');
}

export function groundPetal(c: CanvasRenderingContext2D, petal: Petal, w: World) {
    const age = w.time - petal.landed;
    const u = Math.max(0, Math.min(1, (age + 4) / 4));
    const x = Math.round(petal.from.x + (petal.x - petal.from.x) * u + Math.sin(u * Math.PI * 2) * 2);
    const y = Math.round(petal.from.y - 5 + (petal.y - petal.from.y + 5) * u + (age >= 0 && petal.wet ? Math.sin(age * .8) : 0));
    c.save();
    c.globalAlpha = Math.min(1, (age + 4) * 2, Math.max(0, (46 - age) / 5));
    c.fillStyle = petal.leaf ? '#98784f' : '#d0958c';
    c.fillRect(x - 1, y + 1, 3, 1);
    c.fillStyle = petal.leaf ? '#cdab68' : '#efc3ad';
    c.fillRect(x, y, 2, 1);
    c.restore();
}
