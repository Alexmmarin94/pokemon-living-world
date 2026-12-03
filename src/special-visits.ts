import { Random } from './random.js';
import { makeResident, move, facing, setState, type Resident } from './behaviour.js';
import { distance, type Point } from './types.js';
import type { World } from './world.js';
export const GYARADOS_INTERVAL = 7200, LEGENDARY_INTERVAL = 43200;
export type SpecialState = {
    lakeLeft: number;
    runnerLeft: number;
    random: number;
};
export function cleanSpecial(raw: unknown): SpecialState | undefined {
    if (!raw || typeof raw !== 'object')
        return;
    const s = raw as SpecialState;
    if (![s.lakeLeft, s.runnerLeft].every(n => Number.isFinite(n) && n >= 0) || !Number.isSafeInteger(s.random))
        return;
    return { lakeLeft: Math.min(s.lakeLeft, GYARADOS_INTERVAL + 180), runnerLeft: Math.min(s.runnerLeft, LEGENDARY_INTERVAL + 300), random: s.random >>> 0 };
}
export function legendaryPath(north = false): Point[] {
    const route = [[224, -40], [224, 72], [216, 80], [184, 80], [176, 88], [176, 184], [168, 192], [136, 192], [128, 200], [128, 340]].map(([x, y]) => ({ x, y }));
    return north ? route.reverse() : route;
}
export function pathDistance(point: Point, path: Point[]) {
    let nearest = Infinity;
    for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], dx = b.x - a.x, dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
        nearest = Math.min(nearest, Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy));
    }
    return nearest;
}
export type SpecialVisit = {
    actor: Resident;
    age: number;
    kind: 'lake' | 'runner';
    natural: boolean;
    seen: Set<number>;
    symbols: number;
    roared: boolean;
    speed: number;
    path: Point[];
};
export class SpecialVisits {
    readonly rng: Random;
    lakeLeft: number;
    runnerLeft: number;
    active?: SpecialVisit;
    naturalLake = 0;
    naturalRunners = 0;
    private retry = 0;
    private uid = -1;
    constructor(seed: number, saved?: SpecialState) {
        this.rng = new Random((seed ^ 0x528ade71) >>> 0);
        this.lakeLeft = this.rng.between(30, GYARADOS_INTERVAL);
        this.runnerLeft = this.rng.between(30, LEGENDARY_INTERVAL);
        if (saved) {
            this.lakeLeft = saved.lakeLeft;
            this.runnerLeft = saved.runnerLeft;
            this.rng.state = saved.random;
        }
    }
    snapshot(): SpecialState { return { lakeLeft: Math.max(0, this.lakeLeft), runnerLeft: Math.max(0, this.runnerLeft), random: this.rng.state }; }
    start(w: World, id: number, natural = false, north?: boolean) {
        if (this.active || w.cfg.density <= 0 || w.cfg.events <= 0 || w.residents.some(a => a.species.special === 'mythic' || a.state === 'social' || a.state === 'approach'))
            return false;
        const species = w.species.find(s => s.id === id && s.appearance === 'extraordinary');
        if (!species)
            return false;
        let position: Point = { x: 390, y: 155 }, path: Point[] = [], kind: 'lake' | 'runner' = id === 130 ? 'lake' : 'runner';
        if (kind === 'lake') {
            // Reserve a real, clear footprint; never remove a swimmer to make room.
            const candidates = [{ x: 390, y: 155 }, { x: 387, y: 137 }, { x: 409, y: 157 }];
            const found = candidates.find(p => [-32, -16, 0, 16, 32].every(dx => [-12, 0, 12].every(dy => w.nav.isWater({ x: p.x + dx, y: p.y + dy }) && w.nav.can(w.nav.index({ x: p.x + dx, y: p.y + dy }), 'water'))) &&
                w.residents.every(a => a.lane === 'air' || distance(a, p) > 48));
            if (!found)
                return false;
            position = found;
        }
        else {
            path = legendaryPath(north ?? this.rng.next() < .5);
            for (let i = 1; i < path.length; i++) {
                const a = path[i - 1], b = path[i], steps = Math.ceil(distance(a, b));
                for (let j = 0; j <= steps; j++) {
                    const x = a.x + (b.x - a.x) * j / steps, y = a.y + (b.y - a.y) * j / steps;
                    if (y < 0 || y >= 300)
                        continue;
                    if (w.map.grid[Math.floor(y / w.map.cell)]?.[Math.floor(x / w.map.cell)] !== 'p')
                        return false;
                }
            }
            if (w.residents.some(a => a.lane !== 'air' && pathDistance(a, path) < 22))
                return false;
            position = path[0];
        }
        const actor = makeResident(this.uid--, species, kind === 'lake' ? 'water' : 'land', position, this.rng, true, w.rollShiny());
        actor.dir = kind === 'lake' ? 7 : 0;
        actor.path = path.slice(1);
        actor.state = kind === 'lake' ? 'surface' : 'walk';
        actor.depth = 0;
        actor.altitude = 0;
        const length = path.reduce((sum, p, i) => sum + (i ? distance(p, path[i - 1]) : 0), 0);
        this.active = { actor, age: 0, kind, natural, seen: new Set(), symbols: 0, roared: false, speed: length / 5.15, path };
        if (natural) {
            if (kind === 'lake') {
                this.lakeLeft = GYARADOS_INTERVAL + this.rng.between(0, 120);
                this.naturalLake++;
            }
            else {
                this.runnerLeft = LEGENDARY_INTERVAL + this.rng.between(0, 240);
                this.naturalRunners++;
            }
        }
        return true;
    }
    blocks(p: Point) {
        const v = this.active;
        if (!v)
            return false;
        return v.kind === 'lake' ? distance(p, v.actor) < 48 : pathDistance(p, v.path) < 19;
    }
    step(w: World, dt: number) {
        if (w.cfg.events <= 0 || w.cfg.density <= 0) {
            this.active = undefined;
            return;
        }
        this.lakeLeft = Math.max(0, this.lakeLeft - dt);
        this.runnerLeft = Math.max(0, this.runnerLeft - dt);
        this.retry = Math.max(0, this.retry - dt);
        if (!this.active && this.retry <= 0) {
            if (this.lakeLeft <= 0)
                this.start(w, 130, true);
            if (!this.active && this.runnerLeft <= 0)
                this.start(w, [243, 244, 245][this.rng.int(3)], true);
            this.retry = 8;
        }
        const v = this.active;
        if (!v)
            return;
        const a = v.actor;
        a.prev = { x: a.x, y: a.y };
        v.age += dt;
        a.age = v.age;
        if (v.kind === 'runner')
            move(a, dt, v.speed);
        if ((v.kind === 'runner' && !a.path.length) || v.age >= 12) {
            this.active = undefined;
            return;
        }
        if (v.kind === 'lake' && v.age < 2)
            return;
        // React again to the roar, after the emergence symbols have faded.
        if (v.kind === 'lake' && v.age >= 5 && !v.roared) {
            v.roared = true;
            v.seen.clear();
            v.symbols = 0;
        }
        if (v.kind === 'lake' && v.age >= 8) return;
        for (const observer of w.residents) {
            if (v.seen.has(observer.uid) || observer.flight || observer.state === 'hide' || observer.state === 'depart' || distance(a, observer) > (v.kind === 'lake' ? (w.nav.isWater(observer) ? 96 : 180) : 76))
                continue;
            v.seen.add(observer.uid);
            observer.path = [];
            observer.partner = undefined;
            observer.berry = undefined;
            facing(observer, a);
            setState(observer, 'look', v.kind === 'lake' ? 3 : 2);
            if (w.nav.isWater(observer) && v.kind === 'lake') {
                const direction = { x: observer.x - a.x, y: observer.y - a.y }, m = Math.hypot(direction.x, direction.y) || 1;
                const goal = w.nav.nearest({ x: observer.x + direction.x / m * 15, y: observer.y + direction.y / m * 15 }, observer.mode);
                const route = w.nav.route(observer, goal, observer.mode);
                if (route.length && distance(goal, a) > distance(observer, a)) {
                    observer.path = route;
                    setState(observer, 'swim', 5);
                }
            }
            if (v.symbols < 3) {
                v.symbols++;
                w.fx.add('surprise', { x: observer.x, y: observer.y - observer.species.size - 5 }, 2);
            }
        }
    }
}
