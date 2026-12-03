import { distance, type Point, type Travel } from './types.js';
import type { World } from './world.js';
import type { Resident } from './behaviour.js';
import { largeSwimmer, type Action } from './cozy-profiles.js';

export const lake = { x: 388, y: 153 };
export const moonBank = { x: 286, y: 165 };
export const meadow = { x: 230, y: 170 };
export const fireSpot = { x: 229, y: 163 };
export const shore = { x: 315, y: 166 };
export const hollows = [{ x: 100, y: 126 }, { x: 245, y: 222 }];
export const shoreWaders = (a: Resident) => a.species.abilities.includes('wade');

export function wideWater(w: World, p: Point) {
    return p.y >= 108 && p.y <= 190 &&
        [-15, 0, 15].every(dx => [-8, 0, 8].every(dy => w.nav.isWater({ x: p.x + dx, y: p.y + dy })));
}

const seasonalBlooms = { spring: .2, summer: 0, autumn: -.15, winter: -.35 };
export function blossom(w: World, index: number) {
    const { from, to, mix } = w.env.season.blend;
    const flowering = seasonalBlooms[from] * (1 - mix) + seasonalBlooms[to] * mix;
    if (index % 13 / 13 > w.env.blooms + .28 + flowering) return 'absent';
    const night = Math.min(1, (Math.cos(w.env.hour * Math.PI / 12) + .05) * 1.3);
    return night > .45 && index % 9 / 9 < night || w.env.current.rain > .35 && index % 3 === 0 ? 'closed' : 'open';
}

export function siteFor(w: World, actor: Resident, action: Action): Point {
    const wet = w.nav.isWater(actor);
    if (action === 'roots' || action === 'hollow') {
        const root = actor.species.id === 133 ? hollows[1] :
            hollows[actor.species.id % hollows.length];
        return { x: root.x + (action === 'hollow' ? 0 : 13), y: root.y + 5 };
    }
    if (action === 'flowers') {
        const flowers = w.map.flowers.flatMap(([x, y], i) =>
            blossom(w, i) === 'open' ? [{ x: x + 5, y: y + 4 }] : []);
        if (!flowers.length) return actor;
        return flowers.reduce((near, p) => distance(p, actor) < distance(near, actor) ? p : near);
    }
    if (action === 'moon' || action === 'dance') return moonBank;
    if (action === 'bank' || action === 'twig' && actor.mode === 'amphibious') return shore;
    if (action === 'wade') return wet ? shore : { x: 338, y: 165 };
    if (action === 'shoal' || actor.species.id === 270) return { x: 354, y: 177 };
    if (action === 'sun' || action === 'warm') return meadow;
    return actor;
}

function safe(w: World, a: Resident, p: Point, mode: Travel) {
    if (p.x < 14 || p.x > 498 || p.y < 17 || p.y > 282 || !w.nav.can(w.nav.index(p), mode))
        return false;
    const wet = w.nav.isWater(p);
    if (mode === 'water' && !wet || mode === 'land' && wet)
        return false;
    if (largeSwimmer(a.species.id) && !wideWater(w, p))
        return false;
    return !shoreWaders(a) || !wet || p.x < 363 || p.x > 435 || p.y < 115 || p.y > 177;
}

// Returns physical paths from the current actor positions. Empty routes are
// valid when the actor already occupies its slot.
export function routeTo(w: World, a: Resident, goal: Point, mode: Travel, span: number) {
    if (!safe(w, a, goal, mode)) return;
    if (distance(a, goal) < 3) return [];
    const path = w.nav.route(a, goal, mode);
    if (!path.length || path.length > span || path.some(p => !safe(w, a, p, mode)))
        return;
    // Preserve the pixel location supplied by the navigation cell.
    return path;
}

export function findSlot(w: World, actor: Resident, anchor: Point, mode: Travel,
                         used: readonly Point[], span = 10, buffer = 10) {
    const base = w.nav.nearest(anchor, mode);
    for (const [dx, dy] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [-8, 8], [8, 8],
        [16, 0], [-16, 0], [0, 16], [0, -16], [16, 16], [-16, 16], [-16, -16], [16, -16],
        [25, 0], [-25, 0], [0, 25], [0, -25]]) {
        const goal = w.nav.point(w.nav.index({ x: base.x + dx, y: base.y + dy }));
        if (used.some(p => distance(p, goal) < buffer)) continue;
        const path = routeTo(w, actor, goal, mode, span);
        if (path) return { goal, path };
    }
}
