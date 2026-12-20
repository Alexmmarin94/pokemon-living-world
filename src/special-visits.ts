import { SpecialArrival, type VisitRequest } from './special-arrival.js';
import { advanceFlight, beginFlight, planLegendaryFlight, skirtLamp } from './flight.js';
import { Random } from './random.js';
import { makeResident, move, facing, setState, type Resident } from './behaviour.js';
import { distance, type Point } from './types.js';
import type { World } from './world.js';
export const GYARADOS_INTERVAL = 7200, LEGENDARY_INTERVAL = 43200;
export const SKY_INTERVAL = LEGENDARY_INTERVAL;
export const SKY_IDS = [144, 145, 146];
const echoSpecies: Readonly<Record<number, readonly number[]>> = {
    144: [86, 87, 471], 145: [25, 135, 403, 595], 146: [4, 37, 136, 155, 255, 390, 653],
    243: [25, 135, 403, 595], 244: [4, 37, 136, 155, 255, 390, 653], 245: [7, 54, 133, 134, 194, 258]
};
const SPECIAL_IDS = [130, 243, 244, 245, ...SKY_IDS];
export type SpecialState = {
    skyLeft?: number;
    skyRandom?: number;
    lakeLeft: number;
    runnerLeft: number;
    random: number;
    request?: VisitRequest;
};
export function cleanSpecial(raw: unknown): SpecialState | undefined {
    if (!raw || typeof raw !== 'object')
        return;
    const s = raw as SpecialState;
    if (![s.lakeLeft, s.runnerLeft].every(n => Number.isFinite(n) && n >= 0) || !Number.isSafeInteger(s.random))
        return;
    return { lakeLeft: Math.min(s.lakeLeft, GYARADOS_INTERVAL + 180), runnerLeft: Math.min(s.runnerLeft, LEGENDARY_INTERVAL + 300), random: s.random >>> 0,
        skyLeft: Number.isFinite(s.skyLeft) ? Math.min(Math.max(0, s.skyLeft!), SKY_INTERVAL + 300) : undefined,
        skyRandom: Number.isSafeInteger(s.skyRandom) ? s.skyRandom! >>> 0 : undefined,
        request: s.request && SPECIAL_IDS.includes(s.request.id) && typeof s.request.natural === 'boolean' && typeof s.request.north === 'boolean' ? { id: s.request.id, natural: s.request.natural, north: s.request.north, west: typeof s.request.west === 'boolean' ? s.request.west : undefined } : undefined };
}
export function legendaryPath(north = false): Point[] {
    const route = [[224, -40], [224, 72], [216, 80], [184, 80], [176, 88], [176, 184], [168, 192], [136, 192], [128, 200], [128, 340]].map(([x, y]) => ({ x, y }));
    return north ? route.reverse() : route;
}
export { routeDistance as pathDistance } from './special-arrival.js';
export type SpecialVisit = {
    actor: Resident;
    age: number;
    kind: 'lake' | 'runner' | 'sky';
    natural: boolean;
    seen: Set<number>;
    symbols: number;
    roared: boolean;
    speed: number;
    path: Point[];
};
export class SpecialVisits {
    readonly rng: Random;
    readonly skyRandom: Random;
    skyLeft: number;
    naturalSky = 0;
    readonly trail: { x: number; y: number; age: number; id: number }[] = [];
    private readonly watchers = new Set<number>();
    lakeLeft: number;
    runnerLeft: number;
    active?: SpecialVisit;
    arrival?: SpecialArrival;
    queued?: VisitRequest;
    naturalLake = 0;
    naturalRunners = 0;
    private retry = 0;
    private uid = -1;
    get busy() { return !!(this.active || this.arrival || this.queued); }
    get sceneLocked() { return !!(this.active || this.arrival); }
    constructor(seed: number, saved?: SpecialState) {
        this.rng = new Random((seed ^ 0x528ade71) >>> 0);
        this.lakeLeft = this.rng.between(30, GYARADOS_INTERVAL);
        this.runnerLeft = this.rng.between(30, LEGENDARY_INTERVAL);
        this.skyRandom = new Random((seed ^ 0x9fe154ab) >>> 0);
        this.skyLeft = this.skyRandom.between(30, SKY_INTERVAL);
        if (saved) {
            this.skyLeft = saved.skyLeft ?? this.skyLeft;
            this.skyRandom.state = saved.skyRandom ?? this.skyRandom.state;
            this.lakeLeft = saved.lakeLeft;
            this.runnerLeft = saved.runnerLeft;
            this.rng.state = saved.random;
            this.queued = saved.request;
        }
    }
    snapshot(): SpecialState {
        return { skyLeft: this.skyLeft, skyRandom: this.skyRandom.state, lakeLeft: Math.max(0, this.lakeLeft), runnerLeft: Math.max(0, this.runnerLeft), random: this.rng.state,
            request: this.queued ?? (!this.active ? this.arrival?.request : undefined) };
    }
    start(w: World, id: number, natural = false, north = false, west?: boolean) {
        if (w.cfg.rest || !SPECIAL_IDS.includes(id) || w.cfg.density <= 0 || w.cfg.events <= 0 || !w.species.some(s => s.id === id && s.appearance === 'extraordinary'))
            return false;
        if (this.active?.actor.species.id === id || this.arrival?.request.id === id || this.queued?.id === id)
            return true;
        if (this.queued || natural && this.busy)
            return false;
        this.queued = { id, natural, north, west };
        this.retry = 0;
        this.prepare(w);
        return true;
    }
    private prepare(w: World) {
        if (!this.queued || this.active || this.arrival || this.retry > 0 ||
            w.residents.some(a => a.species.special === 'mythic' || a.state === 'social' || a.state === 'approach' ||
                a.splash || a.crossing && a.crossing.elapsed >= 0))
            return;
        const request = this.queued, path = legendaryPath(request.north);
        let anchor: Point = { x: 390, y: 155 };
        if (request.id === 130) {
            const found = [{ x: 390, y: 155 }, { x: 387, y: 137 }, { x: 409, y: 157 }].find(p => [-32, -16, 0, 16, 32].every(dx => [-12, 0, 12].every(dy => w.nav.isWater({ x: p.x + dx, y: p.y + dy }) && w.nav.can(w.nav.index({ x: p.x + dx, y: p.y + dy }), 'water'))));
            if (!found) {
                this.retry = 2;
                return;
            }
            anchor = found;
        }
        else if (!SKY_IDS.includes(request.id)) {
            for (let i = 1; i < path.length; i++) {
                const a = path[i - 1], b = path[i], steps = Math.ceil(distance(a, b));
                for (let j = 0; j <= steps; j++) {
                    const x = a.x + (b.x - a.x) * j / steps, y = a.y + (b.y - a.y) * j / steps;
                    if (y >= 0 && y < 300 && w.map.grid[Math.floor(y / w.map.cell)]?.[Math.floor(x / w.map.cell)] !== 'p') {
                        this.retry = 2;
                        return;
                    }
                }
            }
            anchor = path[0];
        }
        w.cozy.yieldToVisitor(w, SKY_IDS.includes(request.id));
        const arrival = new SpecialArrival(request, path, anchor);
        if (!arrival.prepare(w)) {
            this.retry = 2;
            return;
        }
        this.arrival = arrival;
        this.queued = undefined;
    }
    private begin(w: World) {
        const arrival = this.arrival!, { id, natural } = arrival.request;
        const species = w.species.find(s => s.id === id)!, kind = arrival.kind;
        const actor = makeResident(this.uid--, species, kind === 'lake' ? 'water' : kind === 'sky' ? 'air' : 'land', arrival.anchor, kind === 'sky' ? this.skyRandom : this.rng, true, w.rollShiny());
        actor.dir = kind === 'lake' ? 7 : arrival.request.north ? 4 : 0;
        actor.path = kind === 'runner' ? arrival.path.slice(1) : [];
        actor.state = kind === 'lake' ? 'surface' : 'walk';
        actor.depth = 0;
        actor.altitude = 0;
        const length = arrival.path.reduce((sum, p, i) => sum + (i ? distance(p, arrival.path[i - 1]) : 0), 0);
        this.active = { actor, age: kind === 'lake' ? 2 : 0, kind, natural, seen: new Set(), symbols: 0, roared: false, speed: length / 5.15, path: arrival.path };
        if (kind === 'sky') {
            const west = arrival.request.west ?? this.skyRandom.next() < .5;
            beginFlight(actor, planLegendaryFlight(species, this.skyRandom, west));
        }
        arrival.phase = 'running';
        if (natural) {
            if (kind === 'lake') {
                this.lakeLeft = GYARADOS_INTERVAL + this.rng.between(0, 120);
                this.naturalLake++;
            }
            else if (kind === 'sky') {
                this.skyLeft = SKY_INTERVAL + this.skyRandom.between(0, 240);
                this.naturalSky++;
            }
            else {
                this.runnerLeft = LEGENDARY_INTERVAL + this.rng.between(0, 240);
                this.naturalRunners++;
            }
        }
    }
    blocks(p: Point, w: World) { return this.arrival?.blocks(p, w) ?? false; }
    blocksArrival(lane: string) { return !!this.arrival && (this.arrival.kind === 'runner' ? lane !== 'air' : this.arrival.kind === 'lake' ? lane === 'water' : lane !== 'air'); }
    control(a: Resident, w: World, dt: number) { return this.arrival?.control(a, w, dt) ?? false; }
    watching(a: Resident) { return this.watchers.has(a.uid); }
    private release(w: World) {
        this.arrival?.release(w);
        this.arrival = undefined;
        this.active = undefined;
        this.watchers.clear();
    }
    private echo(w: World, v: SpecialVisit) {
        if (w.cfg.rest) return;
        const ids = echoSpecies[v.actor.species.id] ?? [];
        const witness = w.residents.find(a => ids.includes(a.species.id) && !a.flight && !a.path.length &&
            ['idle', 'look', 'rest', 'surface'].includes(a.state) && !w.cozy.owns(a) &&
            (v.kind === 'sky' ? this.watchers.has(a.uid) : v.path.slice(1, -1).some(p => distance(a, p) < 70)));
        if (!witness) return;
        if (v.kind === 'runner' && w.nav.isWater(witness) && v.actor.species.id !== 245) return;
        const last = this.trail.at(-1);
        if (last) facing(witness, last);
        setState(witness, w.nav.isWater(witness) ? 'surface' : 'look', 1.8);
        if (v.actor.species.id === 145 || v.actor.species.id === 243)
            w.fx.add('spark', { x: witness.x, y: witness.y - witness.species.size * .73 }, 1.6);
    }
    private admire(w: World) {
        for (const a of w.residents) {
            if (a.passage === 'trail' && w.nav.inTrailMargin(a) || a.flight && a.state !== 'perch' || a.state === 'hide' ||
                a.state === 'arrive' && a.passage !== 'trail' && a.timeLeft / a.total > .75 || a.depth >= .78 ||
                a.x < 8 || a.x > 504 || a.y < 8 || a.y >= 297 || a.shelterAlpha && a.shelterAlpha < .5)
                continue;
            this.watchers.add(a.uid);
            w.fx.add('admire', { x: a.x, y: a.y - a.altitude - a.species.size - 4 }, 1.65);
        }
    }
    step(w: World, dt: number) {
        if (w.cfg.events <= 0 || w.cfg.density <= 0) {
            this.release(w);
            this.queued = undefined;
            this.trail.length = 0;
            return;
        }
        for (const p of this.trail) p.age += dt;
        while (this.trail.length && this.trail[0].age >= 1.3) this.trail.shift();
        if (w.cfg.rest) {
            // Finish a visible crossing. Keep an unstarted request for the morning.
            this.watchers.clear();
            if (!this.active) {
                if (this.arrival) {
                    this.queued ??= this.arrival.request;
                    this.release(w);
                }
                return;
            }
        } else {
            this.lakeLeft = Math.max(0, this.lakeLeft - dt);
            this.runnerLeft = Math.max(0, this.runnerLeft - dt);
            this.skyLeft = Math.max(0, this.skyLeft - dt);
            this.retry = Math.max(0, this.retry - dt);
        }
        if (!w.cfg.rest && !this.busy && this.retry <= 0) {
            if (this.lakeLeft <= 0)
                this.start(w, 130, true);
            else if (this.runnerLeft <= 0)
                this.start(w, [243, 244, 245][this.rng.int(3)], true);
            else if (this.skyLeft <= 0)
                this.start(w, this.skyRandom.weighted(SKY_IDS, id => id === 144 ? 1 + w.env.snow * .5 : 1 - w.env.snow * .25)!, true);
        }
        if (!w.cfg.rest) this.prepare(w);
        if (this.arrival && !this.active) {
            this.arrival.step(dt);
            if (this.arrival.kind === 'sky' || this.arrival.ready(w))
                this.begin(w);
            else if (this.arrival.age > 15) {
                // Release a stalled evacuation and retry later; never force a crossing.
                this.queued ??= this.arrival.request;
                this.release(w);
                this.retry = 3;
            }
        }
        const v = this.active;
        if (!v)
            return;
        const a = v.actor;
        a.prevGait = a.gait;
        a.prev = { x: a.x, y: a.y };
        if (w.holding(a)) {
            a.prevHeight = a.altitude;
            return;
        }
        v.age += dt;
        a.age = v.age;
        if (v.kind === 'sky') {
            if (advanceFlight(a)) {
                this.echo(w, v);
                this.release(w);
                return;
            }
            skirtLamp(a, w.nav.lamp);
            if (!w.cfg.rest && !v.roared && a.x >= 0 && a.x <= 512) {
                this.admire(w);
                v.roared = true;
            }
        }
        else if (v.kind === 'runner')
            move(a, dt, v.speed);
        if (v.kind !== 'lake') {
            this.trail.push({ x: a.prev.x, y: a.prev.y - (a.flight ? a.prevHeight : 0), age: 0, id: a.species.id });
            if (this.trail.length > 16) this.trail.shift();
        }
        if ((v.kind === 'runner' && !a.path.length) || v.kind === 'lake' && v.age >= 12) {
            this.release(w);
            if (v.kind === 'runner') this.echo(w, v);
            return;
        }
        if (w.cfg.rest || v.kind !== 'lake')
            return;
        if (v.kind === 'lake' && v.age < 2)
            return;
        // React again to the roar, after the emergence symbols have faded.
        if (v.kind === 'lake' && v.age >= 5 && !v.roared) {
            v.roared = true;
            v.seen.clear();
            v.symbols = 0;
        }
        if (v.kind === 'lake' && v.age >= 8)
            return;
        for (const observer of w.residents) {
            if (observer.passage === 'trail' && w.nav.inTrailMargin(observer) || this.arrival?.retreats.has(observer.uid) ||
                v.seen.has(observer.uid) || observer.flight || observer.state === 'hide' || observer.state === 'depart' ||
                distance(a, observer) > (v.kind === 'lake' ? (w.nav.isWater(observer) ? 96 : 180) : 76))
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
                w.cozy.startled(w, observer);
                w.fx.add('surprise', { x: observer.x, y: observer.y - observer.species.size - 5 }, 2);
            }
        }
    }
}
