import { largeSwimmer } from './cozy-profiles.js';
import type { Resident } from './behaviour.js';
import type { Navigation } from './navigation.js';
import type { Random } from './random.js';
import { distance, type Frame, type Point } from './types.js';

type VerticalSwim = { normal: string; shiny: string; cycle: readonly number[] };
// These pairs have been reviewed at the waterline in both directions and palettes.
const verticalSwims: Partial<Record<number, VerticalSwim>> = {
    54: { normal: '54-idle.png', shiny: '54-shiny-walk.png', cycle: [0, 1, 2, 1] }, // Psyduck
    79: { normal: '79-swim.png', shiny: '79-shinySwim.png', cycle: [0, 2] }, // Slowpoke
    170: { normal: '170-swim.png', shiny: '170-shinySwim.png', cycle: [0, 2, 4, 2] }, // Chinchou
    194: { normal: '194-idle.png', shiny: '194-shiny-walk.png', cycle: [0, 1] }, // Wooper
    258: { normal: '258-idle.png', shiny: '258-shiny-walk.png', cycle: [0, 1, 2, 1] }, // Mudkip
    270: { normal: '270-swim.png', shiny: '270-shinySwim.png', cycle: [0, 1] } // Lotad
};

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
        const reach = r.between(18, length), slope = r.between(-.52, .52);
        // Use the short end of the first ordinary roll for an occasional turn across the lake.
        // After a vertical leg, look for a lateral one before offering another.
        if (i === 0 && verticalSwims[a.species.id] && a.state !== 'submerge' &&
            a.dir !== 0 && a.dir !== 4 && reach < 18 + (length - 18) * .16 &&
            nav.can(nav.index(a), 'water')) {
            const heading = slope < 0 ? -1 : 1;
            const x = a.x + slope * reach * .25;
            for (const direction of [heading, -heading]) {
                const p = { x, y: a.y + direction * reach };
                if (clearWater(nav, a, p, safe)) return [p];
            }
        }
        const dx = reach * (i < 5 ? sign : -sign), dy = slope * reach;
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
export function waterPose(a: Resident, sheet: Frame, t: number) {
    let dir = sheet.dirs === 1 ? 0 : a.swimDir;
    let sequence: readonly number[] | undefined = poses[a.species.id];
    const profile = verticalSwims[a.species.id];
    if (profile && sheet.dirs === 8 && a.state === 'swim' && a.path.length &&
        sheet.file === 'local-assets/residents/' + (a.shiny ? profile.shiny : profile.normal)) {
        const dx = a.x - a.prev.x, dy = a.y - a.prev.y;
        const heading = dy > 0 ? 0 : 4;
        if (a.dir === heading && Math.abs(dy) > .05 && Math.abs(dx) <= Math.abs(dy) * .4) {
            dir = heading;
            sequence = profile.cycle;
        }
    }
    const pace = a.species.id === 129 ? (a.path.length ? 4.5 : 2.2) : a.species.id === 270 ? .85 : a.species.primary ? (a.path.length ? 3.4 : 1.4) : 1.7;
    const tick = Math.floor(t * pace + a.phase);
    const frame = sequence ? sequence[tick % sequence.length] % sheet.frames : tick % sheet.frames;
    return { dir, frame };
}
