import { largeSwimmer } from './cozy-profiles.js';
import type { Resident } from './behaviour.js';
import type { Navigation } from './navigation.js';
import type { Random } from './random.js';
import { distance, type Frame, type Point } from './types.js';

type TurnProfile = { normal: string; shiny: string; frames?: readonly [number, number] };
type VerticalSwim = TurnProfile & { cycle: readonly number[] };

// Pixels below the surface in side, turning and curled sleeping drawings.
// The trailing fins and transparent padding vary between the three poses.
const waterlines: Partial<Record<number, readonly [number, number, number]>> = {
    118: [8, 7, 7], 116: [7, 6, 7], 170: [7, 6, 7], 171: [10, 8, 8],
    456: [7, 6, 7], 746: [4, 3, 4], 223: [7, 6, 5], 370: [6, 5, 6]
};
export function waterline(a: Resident, sheet: Frame, sole: number, dir: number, sleeping: boolean) {
    const cuts = waterlines[a.species.id];
    if (cuts && sheet.file.startsWith('local-assets/residents/' + a.species.id + '-'))
        return Math.min(sole, cuts[sleeping ? 2 : dir === 0 || dir === 4 ? 1 : 0]);
    if (sleeping) return Math.min(3, sole * .18);
    return sheet.surfaceCut ?? (a.species.id === 129 ? 4 : a.mode === 'amphibious' ?
        Math.min(7, a.species.size * .31) : Math.min(4, a.species.size * .17));
}
// These pairs have been reviewed at the waterline in both directions and palettes.
const verticalSwims: Partial<Record<number, VerticalSwim>> = {
    54: { normal: '54-idle.png', shiny: '54-shiny-walk.png', cycle: [0, 1, 2, 1] }, // Psyduck
    79: { normal: '79-swim.png', shiny: '79-shinySwim.png', cycle: [0, 2] }, // Slowpoke
    170: { normal: '170-swim.png', shiny: '170-shinySwim.png', cycle: [0, 2, 4, 2] }, // Chinchou
    194: { normal: '194-idle.png', shiny: '194-shiny-walk.png', cycle: [0, 1] }, // Wooper
    258: { normal: '258-idle.png', shiny: '258-shiny-walk.png', cycle: [0, 1, 2, 1] }, // Mudkip
    270: { normal: '270-swim.png', shiny: '270-shinySwim.png', cycle: [0, 1] } // Lotad
};

// Select a single waterline pose for each end of a turn, using the same poses
// in the normal and shiny sheets. A missing frame pair means frame zero in both directions.
const turnProfiles: Partial<Record<number, TurnProfile>> = {
    ...verticalSwims,
    60: { normal: '60-swim.png', shiny: '60-shinySwim.png', frames: [2, 0] }, // Poliwag
    86: { normal: '86-swim.png', shiny: '86-shinySwim.png' }, // Seel
    90: { normal: '90-swim.png', shiny: '90-shinySwim.png', frames: [1, 1] }, // Shellder
    116: { normal: '116-swim.png', shiny: '116-shinySwim.png' }, // Horsea
    118: { normal: '118-swim.png', shiny: '118-shinySwim.png' }, // Goldeen
    120: { normal: '120-swim.png', shiny: '120-shinySwim.png' }, // Staryu
    131: { normal: '131-swim.png', shiny: '131-shinySwim.png' }, // Lapras
    134: { normal: '134-swim.png', shiny: '134-shinySwim.png' }, // Vaporeon
    147: { normal: '147-walk.png', shiny: '147-shiny-walk.png', frames: [1, 1] }, // Dratini
    171: { normal: '171-swim.png', shiny: '171-shinySwim.png' }, // Lanturn
    186: { normal: '186-swim.png', shiny: '186-shinySwim.png' }, // Politoed
    223: { normal: '223-swim.png', shiny: '223-shinySwim.png' }, // Remoraid
    226: { normal: '226-swim.png', shiny: '226-shinySwim.png', frames: [5, 5] }, // Mantine
    271: { normal: '271-swim.png', shiny: '271-shinySwim.png' }, // Lombre
    272: { normal: '272-swim.png', shiny: '272-shinySwim.png' }, // Ludicolo
    341: { normal: '341-swim.png', shiny: '341-shinySwim.png' }, // Corphish
    370: { normal: '370-swim.png', shiny: '370-shinySwim.png', frames: [1, 1] }, // Luvdisc
    400: { normal: '400-swim.png', shiny: '400-shinySwim.png', frames: [1, 0] }, // Bibarel
    458: { normal: '458-swim.png', shiny: '458-shinySwim.png' }, // Mantyke
    501: { normal: '501-idle.png', shiny: '501-shiny.png' }, // Oshawott
    535: { normal: '535-walk.png', shiny: '535-shiny.png', frames: [1, 1] }, // Tympole
    550: { normal: '550-walk.png', shiny: '550-shiny.png', frames: [1, 1] }, // Basculin
    580: { normal: '580-idle.png', shiny: '580-shiny.png' }, // Ducklett
    656: { normal: '656-idle.png', shiny: '656-shiny.png' }, // Froakie
    692: { normal: '692-walk.png', shiny: '692-shiny.png' }, // Clauncher
    704: { normal: '704-idle.png', shiny: '704-shiny.png' }, // Goomy
    746: { normal: '746-walk.png', shiny: '746-shiny.png' }, // Wishiwashi
    751: { normal: '751-idle.png', shiny: '751-shiny.png' }, // Dewpider
    767: { normal: '767-idle.png', shiny: '767-shiny.png' }, // Wimpod
    846: { normal: '846-walk.png', shiny: '846-shiny.png' } // Arrokuda
};

export type SwimStroke = {
    side: 2 | 6;
    horizontal: number;
    lastAt: number;
    turn?: { heading: 0 | 4; endsAt: number };
};

export function swimTurnSpeed(a: Resident, nav: Navigation, now: number, dt: number, speed: number): number {
    if (!turnProfiles[a.species.id]) return speed;
    const goal = a.path[0];
    if (!goal || a.state !== 'swim' || a.depth > .34 || !nav.isWater(a) || !nav.isWater(goal) ||
        !nav.can(nav.index(a), 'water') || !nav.can(nav.index(goal), 'water')) {
        a.swimStroke = undefined;
        return speed;
    }
    const dx = goal.x - a.x, dy = goal.y - a.y, horizontal = Math.abs(dx);
    if (horizontal <= .06 || horizontal < 1.4 * Math.abs(dy)) {
        a.swimStroke = undefined;
        return speed;
    }
    const side = dx > 0 ? 2 : 6;
    let stroke = a.swimStroke;
    if (stroke && now - stroke.lastAt > 1.875) stroke = undefined;
    if (!stroke || stroke.side !== side) {
        const previous = stroke;
        stroke = { side, horizontal: 0, lastAt: now };
        // Include the usual pause between glides. Skip short shifts and keep the
        // wider head-on sprites of Lapras and Mantine inside the open water.
        if (previous && previous.horizontal >= 8 && horizontal >= 10 &&
            (!largeSwimmer(a.species.id) || [-26, 26].every(offset => nav.isWater({ x: a.x + offset, y: a.y })))) {
            stroke.turn = { heading: dy < -.14 * horizontal ? 4 : 0, endsAt: now + .25 };
        }
        a.swimStroke = stroke;
    }
    stroke.lastAt = now;
    if (stroke.turn) {
        const remaining = stroke.turn.endsAt - now;
        if (remaining > 0) speed *= remaining > dt ? .42 : .60;
        else stroke.turn = undefined;
    }
    stroke.horizontal += horizontal * Math.min(1, dt * speed / Math.hypot(dx, dy));
    return speed;
}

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
    const stroke = a.swimStroke, turn = stroke?.turn, artwork = turnProfiles[a.species.id];
    if (turn && t < turn.endsAt && artwork && stroke.side === a.swimDir && a.depth <= .34 &&
        a.state === 'swim' && a.path.length && sheet.dirs === 8 &&
        sheet.file === 'local-assets/residents/' + (a.shiny ? artwork.shiny : artwork.normal)) {
        const frame = artwork.frames?.[turn.heading === 0 ? 0 : 1] ?? 0;
        if (frame < sheet.frames) return { dir: turn.heading, frame, turning: true };
    }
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
    return { dir, frame, turning: false };
}
