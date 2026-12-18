import type { Resident } from './behaviour.js';
import type { Navigation } from './navigation.js';
import type { Random } from './random.js';
import { distance, type Point, type Travel } from './types.js';

export type Passage = 'trail' | 'grass' | 'lake';
export const GRASS_FADE = 2.4;
export const LAKE_PASSAGE = 3.25;

// Approaching the exit inside the clearing is still an ordinary visit.
// The uninterrupted strip between the landing and the edge is transit only.
export function crossingTrail(a: Resident) {
    return a.passage === 'trail' && (a.state === 'arrive' || a.state === 'depart' && a.path.length === 1);
}

// Resting front poses with good cover from a native tuft in both palettes.
const grassVisitors = new Set([10, 155, 258, 285, 363, 406, 517, 546, 590, 595, 704, 840]);

export function trailLeg(nav: Navigation, point: Point) {
    return nav.trailEnds.find(end => Math.abs(point.x - end.edge.x) < .01 &&
        point.y >= Math.min(end.outside.y, end.landing.y) && point.y <= Math.max(end.outside.y, end.landing.y));
}

export function landEntrance(nav: Navigation, id: number, residents: readonly Resident[], r: Random, invited: boolean, lastY?: number) {
    if (!invited && grassVisitors.has(id) && r.next() < .28) {
        const cover = nav.grassCover.filter(p => residents.every(a => a.flight || distance(a, p) >= 24));
        if (cover.length) return { passage: 'grass' as const, point: r.pick(cover), path: [] };
    }
    // Reserve the entire crossing, including the first fully visible position.
    // An invite can wait offstage when both entrances are in use.
    const clear = nav.trailEnds.filter(end => !residents.some(a => atEntrance(a, end) ||
        a.rainExit && a.state === 'depart' && a.path.at(-1)?.y === end.outside.y));
    const end = r.weighted(clear, option => option.edge.y === lastY ? .18 : 1);
    if (end) return { passage: 'trail' as const, point: end.edge, path: [end.landing] };
}

export function atEntrance(a: Resident, end: Navigation['trailEnds'][number]) {
    return !a.flight && Math.abs(a.x - end.edge.x) <= 22 &&
        (end.edge.y === 0 ? a.y <= end.landing.y + 20 : a.y >= end.landing.y - 20);
}

function exactRoute(nav: Navigation, from: Point, goal: Point, mode: Travel): Point[] | undefined {
    if (nav.index(from) === nav.index(goal)) return distance(from, goal) < .01 ? [] : [goal];
    const route = nav.route(from, goal, mode);
    const last = route.at(-1);
    if (!last) return;
    if (distance(last, goal) > .01) route.push(goal);
    return route;
}

export type Crossing = { from: Point; to: Point; stone: Point; exit: boolean; elapsed: number; prev: number };

// Keep the outlet closed to ordinary walking, swimming and scene searches.
// Only this two-hop crossing may join the two dry paths.
export function approachStone(a: Resident, nav: Navigation, exit = false) {
    const bank = nav.crossing;
    if (!bank || a.flight || a.mode === 'water' || nav.isWater(a)) return false;
    const east = nav.eastBank(a);
    if (exit && !east) return false;
    const from = east ? bank.east : bank.west, to = east ? bank.west : bank.east;
    const path = exactRoute(nav, a, from, 'land');
    if (!path) return false;
    // A wader just out of the pond can still have a fraction of its swimming
    // depth. The entire approach and both landings take place above the water.
    a.prevDepth = a.depth = 0;
    a.swimStroke = undefined;
    a.path = path;
    a.crossing = { from, to, stone: bank.stone, exit, elapsed: -1, prev: -1 };
    a.homeGoal = undefined;
    return true;
}

export function landDeparture(a: Resident, nav: Navigation, r: Random, forceTrail = false): { passage: 'trail' | 'grass'; path: Point[] } | undefined {
    const onTrail = trailLeg(nav, a);
    if (onTrail) return { passage: 'trail', path: [onTrail.outside] };
    if (!forceTrail && grassVisitors.has(a.species.id) && r.next() < .28) {
        const cover = nav.grassCover.filter(p => distance(a, p) <= 68).sort((p, q) => distance(a, p) - distance(a, q));
        for (const point of cover) {
            const path = exactRoute(nav, a, point, 'land');
            if (path && path.length <= 12) return { passage: 'grass', path };
        }
    }
    let best: Point[] | undefined, length = Infinity;
    for (const end of nav.trailEnds) {
        const route = exactRoute(nav, a, end.landing, 'land');
        if (!route) continue;
        const path = [...route, end.outside];
        const span = path.reduce((total, p, i) => total + distance(path[i - 1] ?? a, p), 0);
        if (span < length) { best = path; length = span; }
    }
    if (best) return { passage: 'trail', path: best };
}

export function lakeDeparture(a: Resident, nav: Navigation): Point[] | undefined {
    if (nav.isWater(a) && !nav.outsideLake(a)) return [];
    // At the pier a water tile can include a dry pixel. Swim out from under
    // the boards before diving instead of retrying at this same pixel.
    if (a.mode !== 'amphibious' && a.mode !== 'water') return;
    for (const goal of [nav.nearest(a, 'water'), nav.nearest({ x: 384, y: 148 }, 'water')]) {
        if (!nav.isWater(goal)) continue;
        const route = exactRoute(nav, a, goal, a.mode);
        if (route) return route;
    }
}

export function grassArrivalAt(nav: Navigation, id: number, point: Point) {
    return grassVisitors.has(id) && nav.grassCover.some(p => distance(p, point) < .01);
}
