import { facing, setState, type Resident } from './behaviour.js';
import { fires } from './cozy-scenes.js';
import { openLine } from './encounters.js';
import { restPoses, startPose } from './quiet-poses.js';
import { Random } from './random.js';
import { clamp, distance, type Point } from './types.js';
import type { World } from './world.js';

type Sleeper = { start: number; asleep: number };
type Stir = { actor: Resident; start: number; end: number; origin: Point; target?: Point; heading: number };
type Hearth = { origin: Point; host: Resident; lit: number; warmth: number };

// A hearth needs bare, reachable ground within a short breath of the host.
// Keep a clear sightline to the logs, including from behind a sleeping neighbor.
function fireSite(w: World, host: Resident) {
    const side = Math.ceil(host.species.size / 2) + 7;
    for (const [dx, dy] of [[side, 4], [-side, 4], [0, 15], [side, -8], [-side, -8], [14, 14], [-14, 14],
        [0, 21], [24, 0], [-24, 0], [20, 15], [-20, 15], [side, -16], [-side, -16]]) {
        const p = { x: Math.round(host.x + dx), y: Math.round(host.y + dy) };
        if (!openLine(w.nav, host, p, false) || w.map.deck[0] <= p.x + 6 && p.x < w.map.deck[0] + w.map.deck[2] + 6 &&
            p.y >= w.map.deck[1] - 3 && p.y <= w.map.deck[1] + w.map.deck[3] + 3) continue;
        if ([-6, 6].some(x => [-3, 3].some(y => {
            const q = { x: p.x + x, y: p.y + y };
            return w.nav.isWater(q) || !w.nav.can(w.nav.index(q), 'land');
        }))) continue;
        if (w.residents.some(a => !a.flight && Math.abs(a.x - p.x) < a.species.size / 2 + 6 &&
            a.y > p.y - 10 && a.y < p.y + a.species.size + 2)) continue;
        if (w.map.props.some(q => q.y >= p.y - 6 && q.y < p.y + w.map.atlas[q.k].base[3] &&
            Math.abs(q.x - p.x) < w.map.atlas[q.k].base[2] / 2 + 4)) continue;
        if (w.map.flowers.some(([x, y]) => Math.abs(x - p.x) < 10 && Math.abs(y - p.y) < 11)) continue;
        return p;
    }
}

export class RestMode {
    active = false;
    hearth?: Hearth;
    private sleepers = new Map<Resident, Sleeper>();
    private stir?: Stir;
    private last?: Resident;
    private dream?: { actor: Resident; start: number };
    private rng = new Random(0);
    private nextStir = 0;
    private nextDream = 0;
    private nextFlight = 0;

    private enter(w: World) {
        this.active = true;
        this.rng = new Random(w.cfg.seed ^ Math.floor(w.time * 8) ^ 0x5d1ef4);
        this.nextStir = w.time + this.rng.between(23, 36);
        this.nextDream = w.time + this.rng.between(9, 15);
        this.nextFlight = w.time + this.rng.between(300, 540);
        w.pendingFlock = undefined;
        // Reuse the regular release paths for props, reserved fruit and witnesses.
        w.cozy.step(w, 0, w.env.weather);
    }

    private nearby(w: World, a: Resident, wet: boolean) {
        const n = (this.rng.int(2) ? -1 : 1) * (4 + this.rng.int(4));
        for (const x of [n, -n]) {
            const p = { x: a.x + x, y: a.y };
            if (!openLine(w.nav, a, p, wet) || w.nav.inTrailMargin(p) ||
                wet && w.nav.outsideLake(p) ||
                this.hearth && distance(p, this.hearth.origin) < a.species.size / 2 + 8) continue;
            if (!w.residents.some(b => b !== a && !b.flight && distance(b, p) < (a.species.size + b.species.size) / 2 + 2))
                return p;
        }
    }

    private stirOne(w: World, asleep: Resident[]) {
        const others = asleep.filter(a => a !== this.last);
        const a = this.last = this.rng.pick(others.length ? others : asleep);
        const wet = w.nav.isWater(a), t = w.time;
        const move = this.rng.next() < (wet ? .52 : restPoses[a.species.id] ? .32 : .65);
        const target = move ? this.nearby(w, a, wet) : undefined;
        const span = this.rng.between(target ? 4.8 : 3.8, 5.85);
        this.dream = undefined;
        setState(a, wet ? 'surface' : 'look', span);
        facing(a, target ?? (this.hearth && !wet ? this.hearth.origin : { x: 325, y: 145 }));
        this.stir = { actor: a, start: t, end: t + span, origin: { x: a.x, y: a.y }, target, heading: a.dir };
        if (wet) w.fx.add('ripple', a, 2.8, .65);
        else if (!target) startPose(a, t + .45, span * .69);
    }

    step(w: World, dt: number) {
        if (!this.active) this.enter(w);
        const t = w.time;
        if (this.hearth) {
            const target = t < this.hearth.lit || w.env.current.rain > .30 ? 0 : t - this.hearth.lit > 42 ? .56 : 1;
            this.hearth.warmth += clamp(target - this.hearth.warmth, -dt * .22, dt * .55);
        }
        if (this.stir && t >= this.stir.end) {
            const { actor: a, origin } = this.stir;
            a.x = origin.x;
            a.y = origin.y;
            setState(a, 'sleep', 0);
            this.dream = { actor: a, start: t };
            this.stir = undefined;
        }
        if (t >= this.nextDream || t >= this.nextStir) {
            const asleep = [...this.sleepers.keys()].filter(a => a.state === 'sleep');
            if (t >= this.nextStir) {
                this.nextStir = t + this.rng.between(32, 64);
                if (asleep.length && w.cfg.events > 0) this.stirOne(w, asleep);
            } else if (asleep.length && !this.stir && w.cfg.ambient > 0) {
                this.dream = { actor: this.rng.pick(asleep), start: t };
            }
            this.nextDream = t + this.rng.between(12, 25);
        }
        if (t >= this.nextFlight) {
            this.nextFlight = t + this.rng.between(300, 540);
            if (w.cfg.events > 0 && !w.residents.some(a => a.flight))
                w.spawn('air', false, undefined, undefined, false);
        }
    }

    control(w: World, a: Resident, dt: number) {
        // Never stop in a fade, above the water mid-leap, or in the air mid-flight.
        if (a.flight || a.state === 'arrive' || a.state === 'hide' ||
            a.state === 'depart' && w.nav.inTrailMargin(a)) return false;
        const wet = w.nav.isWater(a);
        if (a.state === 'leap' && a.timeLeft > dt) {
            a.timeLeft -= dt;
            return true;
        }
        let nap = this.sleepers.get(a);
        if (!nap) {
            a.path = [];
            a.partner = a.berry = a.snack = a.homeGoal = a.gesture = a.shelterAlpha = undefined;
            a.dance = false;
            a.visitLeft = Math.max(a.visitLeft, 1);
            const start = w.time + this.rng.between(0, .95);
            nap = { start, asleep: start + this.rng.between(2.25, 4.2) };
            this.sleepers.set(a, nap);
            if (!wet && !this.hearth && w.env.current.rain <= .3 && (fires.includes(a.species.id) || a.species.id === 58)) {
                const origin = fireSite(w, a);
                if (origin) {
                    this.hearth = { origin, host: a, lit: start + 1.5, warmth: 0 };
                    nap.asleep = start + 4.6;
                    facing(a, origin);
                }
            }
            if (a.state !== 'sleep' || this.hearth?.host === a) {
                setState(a, wet ? 'surface' : 'rest', 5);
                if (!wet && restPoses[a.species.id]) {
                    const when = this.hearth?.host === a ? this.hearth.lit + .15 : start + this.rng.between(.2, 1);
                    const span = this.rng.between(2.1, 2.7);
                    startPose(a, when, span);
                    nap.asleep = when + span;
                }
            }
        }
        if (this.stir?.actor === a && this.stir.target) {
            // A short trip out and back with a pause to look around. The resident
            // stays on the same terrain and never acquires an ordinary travel goal.
            const { target, origin, start, end } = this.stir;
            const u = (w.time - start) / (end - start);
            const phase = clamp((Math.min(u, 1-u) - .07) / .31, 0, 1);
            const x = origin.x + (target.x - origin.x) * (.5 - .5 * Math.cos(Math.PI * phase));
            if (u > .56) facing(a, origin);
            a.gait += Math.abs(x - a.x);
            a.x = x;
        } else if (this.stir?.actor === a && !wet && !a.quietPose) {
            // A small glance toward the viewer when there is no room to walk.
            const { start, end, heading } = this.stir;
            const u = (w.time - start) / (end - start);
            a.dir = u > .3 && u < .74 ? (heading + (heading > 0 && heading <= 4 ? 7 : 1)) % 8 : heading;
        } else if (a.state !== 'sleep' && this.stir?.actor !== a) {
            if (w.time >= nap.asleep) setState(a, 'sleep', 0);
            else if (!wet && this.hearth && distance(a, this.hearth.origin) < 56) facing(a, this.hearth.origin);
        }
        // A diving swimmer comes gently back to the surface and stays afloat.
        const drift = wet && this.stir?.actor === a && !this.stir.target ?
            Math.sin(Math.PI * (w.time - this.stir.start) / (this.stir.end - this.stir.start)) ** 2 : 0;
        a.depth += clamp((wet ? .21 - .19 * drift : 0) - a.depth, -dt * .38, dt * .26);
        return true;
    }

    cue(a: Resident, t: number) {
        const nap = this.sleepers.get(a);
        if (nap && t >= nap.start && t < nap.start + 2.2)
            return { kind: 'goodnight', phase: (t - nap.start) / 2.2 } as const;
        if (this.dream?.actor === a && t - this.dream.start < 3.8)
            return { kind: 'dream', phase: (t - this.dream.start) / 3.8 } as const;
    }

    wake(w: World) {
        for (const a of this.sleepers.keys()) {
            if (!w.residents.includes(a) || a.state === 'depart' || a.state === 'hide') continue;
            const delay = this.rng.between(1, 4.5);
            setState(a, w.nav.isWater(a) ? 'surface' : 'idle', delay);
            a.socialLeft = Math.max(a.socialLeft, delay);
        }
        this.sleepers.clear();
        this.last = this.stir = this.dream = this.hearth = undefined;
        this.active = false;
    }
}
