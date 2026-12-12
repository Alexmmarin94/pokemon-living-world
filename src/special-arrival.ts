import { largeSwimmer } from './cozy-profiles.js';
import { wideWater } from './cozy-sites.js';
import { facing, setState, depart, travel, visitTree, type Resident } from './behaviour.js';
import { advanceRoute } from './passing.js';
import { distance, type Point, type Travel } from './types.js';
import type { World } from './world.js';
export type VisitRequest = {
    id: number;
    natural: boolean;
    north: boolean;
    west?: boolean;
};
export type Retreat = {
    actor: Resident;
    route: Point[];
    goal: Point;
    dive: boolean;
    departing: boolean;
    previousGoal?: Point;
    previousTree?: number;
};
export const ROAD_CLEARANCE = 24;
// Cardinal BFS chooses the nearest reachable slot without cutting obstacle corners.
function search(w: World, actor: Resident, mode: Travel, accept: (p: Point) => boolean, avoid: (p: Point) => boolean, farFrom?: Point): Point[] | undefined {
    const nav = w.nav, start = nav.index(actor);
    if (!nav.can(start, mode))
        return;
    const previous = new Int32Array(nav.count).fill(-1), queue = new Int32Array(nav.count);
    previous[start] = start;
    queue[0] = start;
    let read = 0, write = 1, best = -1, score = -Infinity;
    while (read < write) {
        const index = queue[read++], p = nav.point(index);
        if (index !== start && accept(p)) {
            if (!farFrom) {
                best = index;
                break;
            }
            const d = distance(p, farFrom);
            if (d > score) {
                score = d;
                best = index;
            }
        }
        const x = index % nav.width, y = Math.floor(index / nav.width);
        for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || xx >= nav.width || yy < 0 || yy >= nav.height)
                continue;
            const next = yy * nav.width + xx, q = nav.point(next);
            if (previous[next] !== -1 || !nav.can(next, mode) || avoid(q))
                continue;
            previous[next] = index;
            queue[write++] = next;
        }
    }
    if (best < 0)
        return;
    const path: Point[] = [];
    for (let i = best; i !== start; i = previous[i])
        path.push(nav.point(i));
    path.push(nav.point(start));
    return path.reverse();
}
export function routeDistance(p: Point, path: Point[]) {
    let nearest = Infinity;
    for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], dx = b.x - a.x, dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
        nearest = Math.min(nearest, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy));
    }
    return nearest;
}
export class SpecialArrival {
    phase: 'warning' | 'clearing' | 'running' = 'warning';
    age = 0;
    readonly retreats = new Map<number, Retreat>();
    readonly kind: 'lake' | 'runner' | 'sky';
    constructor(readonly request: VisitRequest, readonly path: Point[], readonly anchor: Point) {
        this.kind = request.id === 130 ? 'lake' : request.id >= 144 && request.id <= 146 ? 'sky' : 'runner';
    }
    blocks(p: Point, w: World) {
        return this.kind === 'runner' ? routeDistance(p, this.path) < ROAD_CLEARANCE : this.kind === 'lake' && w.nav.isWater(p);
    }
    prepare(w: World) {
        if (this.kind === 'sky')
            return true;
        const ground = w.residents.filter(a => !a.flight && a.state !== 'hide');
        // Reserve amphibians' exits before swimmers choose their refuges.
        if (this.kind === 'lake' && ground.some(a => w.nav.outsideLake(a))) return false;
        if (this.kind === 'lake')
            ground.sort((a, b) => Number(b.mode === 'amphibious') - Number(a.mode === 'amphibious'));
        const targets: Point[] = [], routes: Point[] = [];
        for (const a of ground) {
            const wet = w.nav.isWater(a);
            if (this.kind === 'lake' && !wet)
                continue;
            let route: Point[] = [], dive = false;
            const occupied = (p: Point) => ground.some(b => b !== a && distance(b, p) < 12) || routes.some(q => distance(q, p) < 8);
            const slot = (p: Point) => p.x >= 12 && p.x <= 500 && p.y >= 12 && p.y <= 284 &&
                targets.every(q => distance(q, p) >= 20) && ground.every(b => b === a || distance(b, p) >= 18);
            if (this.kind === 'runner' && routeDistance(a, this.path) < ROAD_CLEARANCE) {
                const found = search(w, a, 'land', p => slot(p) && routeDistance(p, this.path) >= ROAD_CLEARANCE + 4 &&
                    w.map.grid[Math.floor(p.y / w.map.cell)][Math.floor(p.x / w.map.cell)] !== 'p', occupied);
                if (!found)
                    return false; // Wait for a real exit; never move through another resident.
                route = found;
            }
            else if (this.kind === 'lake') {
                if (a.mode === 'amphibious') {
                    const found = search(w, a, 'amphibious', p => slot(p) && !w.nav.isWater(p) && w.nav.can(w.nav.index(p), 'land'), occupied);
                    if (!found)
                        return false;
                    route = found;
                }
                else {
                    const large = largeSwimmer(a.species.id);
                    const avoid = (p: Point) => p.y < 88 || occupied(p) || large && !wideWater(w, p);
                    const safe = (p: Point) => slot(p) && p.y >= 96 && distance(p, this.anchor) >= 64;
                    const mouth = (p: Point) => p.y >= w.nav.lakeSouthLimit - w.map.cell && p.x > 384 && p.x < 415;
                    route = (large ? undefined : search(w, a, 'water', p => mouth(p) && safe(p), avoid))
                        ?? search(w, a, 'water', safe, avoid, this.anchor) ?? [];
                    // If the shore is unreachable, sink in place instead of teleporting.
                    dive = !route.length;
                }
            }
            const goal = route.at(-1) ?? { x: a.x, y: a.y };
            targets.push(goal);
            routes.push(...route);
            this.retreats.set(a.uid, { actor: a, route, goal, dive, departing: a.state === 'depart',
                previousGoal: ['walk', 'swim'].includes(a.state) ? a.path.at(-1) : undefined, previousTree: a.berry });
        }
        for (const a of w.residents) {
            if (a.state === 'hide' || a.depth > .8 || a.x < 0 || a.x > 512 || a.y < 0 || a.y > 300)
                continue;
            if (this.kind === 'lake' && !w.nav.isWater(a))
                continue;
            w.cozy.startled(w, a);
            w.fx.add('surprise', { x: a.x, y: a.y - a.altitude - a.species.size - 5 }, 2.1);
        }
        for (const { actor: a } of this.retreats.values()) {
            a.path = [];
            a.partner = undefined;
            a.berry = undefined;
            a.snack = undefined;
            facing(a, this.kind === 'lake' ? this.anchor : this.path[0]);
            setState(a, 'look', 2);
        }
        return true;
    }
    step(dt: number) {
        this.age += dt;
        if (this.phase === 'warning' && this.age >= 1) {
            this.phase = 'clearing';
            for (const plan of this.retreats.values())
                plan.actor.path = plan.route;
        }
    }
    control(a: Resident, w: World, dt: number) {
        const plan = this.retreats.get(a.uid);
        if (!plan)
            return false;
        if (a.state === 'depart') {
            plan.departing = true;
            a.path = this.phase === 'clearing' ? plan.route : [];
        }
        // This short scene pauses the visitor's lifetime. Movement still uses native poses.
        if (this.phase === 'warning')
            return true;
        if (a.path.length && this.phase === 'clearing') {
            setState(a, w.nav.isWater(a) ? 'swim' : 'walk', 2);
            advanceRoute(w, a, dt, 46);
        }
        else {
            setState(a, plan.dive ? 'submerge' : 'look', 2);
            facing(a, w.specials.active?.actor ?? (this.kind === 'lake' ? this.anchor : this.path[0]));
        }
        const depth = plan.dive && !a.path.length ? .95 : w.nav.isWater(a) ? .21 : 0;
        a.depth += Math.max(-dt * .7, Math.min(dt * .7, depth - a.depth));
        return true;
    }
    ready(w: World) {
        if (this.phase !== 'clearing' || this.age < 2)
            return false;
        for (const plan of this.retreats.values()) {
            if (!w.residents.includes(plan.actor))
                continue;
            if (plan.actor.path.length || plan.dive && plan.actor.depth < .85)
                return false;
        }
        return !w.residents.some(a => !a.flight && (this.kind === 'runner' ? routeDistance(a, this.path) < ROAD_CLEARANCE :
            w.nav.isWater(a) && distance(a, this.anchor) < 60 && a.depth < .85));
    }
    release(w: World) {
        let resumed = 0;
        for (const { actor: a, departing, previousTree, previousGoal } of this.retreats.values()) {
            if (!w.residents.includes(a))
                continue;
            a.path = [];
            if (departing || a.state === 'depart' || w.cfg.density <= 0)
                depart(a, w.nav, w.rng);
            else if (this.kind === 'lake' && this.phase === 'running' && w.nav.isWater(a)) {
                if (a.y >= w.nav.lakeSouthLimit - 16) facing(a, this.anchor);
                setState(a, 'surface', 1.2 + Math.min(resumed++, 4) * .55);
            } else if (previousTree !== undefined && w.env.orchard.ready(previousTree) &&
                !w.residents.some(peer => peer !== a && peer.berry === previousTree) && visitTree(a, previousTree, w.nav)) {
                continue;
            } else if (!previousGoal || !travel(a, previousGoal, w.nav, w.nav.isWater(a) ? 'swim' : 'walk')) {
                setState(a, a.depth > .6 ? 'surface' : 'look', 1.5);
            }
        }
        this.retreats.clear();
    }
}
