import { largeSwimmer } from './cozy-profiles.js';
import type { Resident } from './behaviour.js';
import type { Navigation } from './navigation.js';
import type { Random } from './random.js';
import { distance, type Point } from './types.js';
// Straight oblique glides keep fish in profile. Check the complete path, including
// both sides of grid corners, so a shortcut never crosses rocks or the dock.
export function clearWater(nav: Navigation, a: Point, b: Point, safe?: (p: Point) => boolean): boolean {
    let previous = a;
    const steps = Math.ceil(distance(a, b) / 2);
    for (let i = 1; i <= steps; i++) {
        const x = a.x + (b.x - a.x) * i / steps, y = a.y + (b.y - a.y) * i / steps;
        if (safe && !safe({ x, y }) || !nav.can(nav.index({ x, y }), 'water') ||
            !nav.can(nav.index({ x: previous.x, y }), 'water') ||
            !nav.can(nav.index({ x, y: previous.y }), 'water'))
            return false;
        previous = { x, y };
    }
    return true;
}
export function swimPath(a: Resident, nav: Navigation, r: Random): Point[] {
    const broad = largeSwimmer(a.species.id), wade = a.species.abilities.includes('wade');
    const safe = broad ? ({ x, y }: Point) => y >= 108 && y <= 190 &&
        [-15, 0, 15].every(dx => [-8, 0, 8].every(dy => nav.isWater({ x: x + dx, y: y + dy }))) :
        wade ? ({ x, y }: Point) => x < 363 || x > 435 || y < 115 || y > 177 : undefined;
    const length = a.species.special === 'linger' ? 46 : a.species.special === 'glide' ? 107 : 82;
    const sign = a.swimDir === 2 ? 1 : -1;
    for (let i = 0; i < 14; i++) {
        const dx = r.between(18, length) * (i < 5 ? sign : -sign);
        const dy = r.between(-.52, .52) * Math.abs(dx);
        const p = { x: a.x + dx, y: a.y + dy };
        if (clearWater(nav, a, p, safe))
            return [p];
    }
    if (safe) return [];
    // Narrow channels and inlets lead back into the lake.
    const center = nav.near({ x: 382, y: 148 }, 'water', r, 52);
    return nav.route(a, center, a.mode === 'amphibious' && !nav.can(nav.index(a), 'water') ? 'amphibious' : 'water');
}
// Lateral frames that keep the head upright. Exclude jumps, dives and turns
// embedded in ground animations. Normal and shiny sets differ in length.
const poses: Record<number, readonly number[]> = {
    147: [1, 2], 194: [0, 1], 258: [0, 1, 2, 1],
    535: [0, 1, 2, 1], 656: [0, 1, 2, 1], 704: [0, 1]
};
export function waterPose(a: Resident, rows: number, frames: number, t: number) {
    const dir = rows === 1 ? 0 : a.swimDir;
    const sequence = poses[a.species.id];
    const pace = a.species.id === 129 ? (a.path.length ? 4.5 : 2.2) : a.species.id === 270 ? .85 : a.species.primary ? (a.path.length ? 3.4 : 1.4) : 1.7;
    const tick = Math.floor(t * pace + a.phase);
    const frame = sequence ? sequence[tick % sequence.length] % frames : tick % frames;
    return { dir, frame };
}
