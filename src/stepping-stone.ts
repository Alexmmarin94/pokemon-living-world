import { depart, facing, setState, type Resident } from './behaviour.js';
import { advanceRoute, clearLandStep } from './passing.js';
import { Random } from './random.js';
import { approachStone, type Crossing } from './resident-visits.js';
import { clamp, distance } from './types.js';
import type { World } from './world.js';

const prepare = .625, flight = .625, second = prepare + flight + .5;
const settled = second + flight + .375;

// The feet and the shadow follow the same horizontal progress. Only the
// drawing gains height, so picking, tap pauses and the camera stay in sync.
export function stoneLift(c: Crossing, f: number) {
    const t = c.prev + f * (c.elapsed - c.prev);
    const jump = (start: number) => {
        const u = clamp((t - start) / flight, 0, 1);
        return 4 * u * (1 - u);
    };
    const tuck = (end: number) => Math.sin(Math.PI * clamp((end - t) / .375, 0, 1));
    return 11 * jump(prepare) + 10 * jump(second) - 1.5 * (tuck(prepare) + tuck(second) + tuck(settled));
}

function blocked(w: World, a: Resident, c: Crossing) {
    return w.residents.some(b => b !== a && !b.flight && (b.crossing && b.crossing.elapsed >= 0 ||
        distance(b, c.to) < (b.state === 'sleep' ? 28 : 21) || distance(b, c.stone) < 18));
}

function clearBank(w: World, a: Resident, east: boolean, rng: Random) {
    const spots = east ? [[452,220],[465,198],[472,159],[444,246],[477,233],[451,262]] :
        [[340,212],[307,220],[342,243],[318,187],[300,248]];
    const start = rng.int(spots.length);
    for (let i = 0; i < spots.length; i++) {
        const [x,y] = spots[(i + start) % spots.length];
        const goal = w.nav.near({x,y}, 'land', rng, 16);
        if (w.nav.eastBank(goal) !== east || distance(goal,a) < 22 ||
            w.residents.some(b => b !== a && !b.flight && distance(goal,b) < 24)) continue;
        a.path = w.nav.route(a, goal, 'land');
        if (a.path.length) break;
    }
    setState(a, a.path.length ? 'walk' : 'look', a.path.length ? 9999 : 2);
}

export class SteppingStone {
    private readonly rng: Random;
    private next: number;
    lastEast?: number;
    constructor(seed: number) {
        this.rng = new Random(seed ^ 0x71a1b5);
        this.next = this.rng.between(36, 82);
    }
    // Ordinary walks are short. Occasionally choose a longer outing so
    // residents discover the opposite bank even without a departure.
    plan(w: World) {
        const banks = w.nav.crossing;
        if (!banks || w.time < this.next || w.specials.busy || !w.cfg.events ||
            w.residents.some(a => a.crossing)) return;
        this.next = w.time + this.rng.between(6, 12);
        const candidates = w.residents.filter(a => a.lane === 'land' && !w.nav.isWater(a) &&
            !w.cozy.owns(a) && !w.reserved(a) && a.berry === undefined && !a.gesture && !a.quietPose &&
            !a.partner && ['idle','rest','look','walk'].includes(a.state) && !a.homeGoal &&
            (w.nav.eastBank(a) || distance(a, banks.west) < 205 && a.visitLeft > 48));
        if (!candidates.length) return;
        const a = this.rng.weighted(candidates, b => (b.species.id === this.lastEast && !w.nav.eastBank(b) ? .08 : 1) *
            (w.nav.eastBank(b) ? 5 : 100 / Math.max(50, distance(b, banks.west))))!;
        if (!approachStone(a, w.nav)) return;
        setState(a, 'walk', 9999);
        this.next = w.time + this.rng.between(115, 208) / Math.sqrt(w.cfg.events);
    }
    control(w: World, a: Resident, dt: number) {
        const c = a.crossing!;
        if (c.elapsed < 0) {
            if (a.path.length) {
                const pace = c.exit && a.rainExit !== undefined ? 22 : clamp(a.species.speed * 1.3, 7, 14);
                advanceRoute(w, a, dt, pace * w.cfg.speed);
                if (a.path.length) return;
            }
            if (distance(a, c.from) > .01 || blocked(w, a, c)) {
                // Yield away from the landing, including two opposite requests.
                a.crossing = undefined;
                const east = w.nav.eastBank(a);
                // In the narrow east meadow all the usual goals may be on
                // the far side of the same neighbor. Back out along the open
                // end of the lane and finish that walk before trying again.
                if (east && c.exit && distance(a, c.from) > .01) {
                    const escape = w.nav.route(a, p => distance(a,p) >= 22, 'land', clearLandStep(w,a));
                    if (escape.length) {
                        a.path = escape;
                        a.visitLeft = 1 + escape.length * w.map.cell * Math.SQRT2 / (a.species.speed * a.speedFactor * w.cfg.speed);
                        setState(a, 'walk', a.visitLeft);
                        return;
                    }
                }
                clearBank(w, a, east, this.rng);
                if (c.exit) a.visitLeft = 2.5;
                return;
            }
            a.path = [];
            c.elapsed = c.prev = 0;
            facing(a, c.to);
            return;
        }
        c.prev = c.elapsed;
        c.elapsed += dt;
        const t = c.elapsed, first = t < second;
        const p = first ? c.from : c.stone, q = first ? c.stone : c.to;
        const u = clamp((t - (first ? prepare : second)) / flight, 0, 1);
        a.x = p.x + (q.x - p.x) * u;
        a.y = p.y + (q.y - p.y) * u;
        if (t < settled) return;
        a.crossing = undefined;
        if (c.to.x > c.from.x) this.lastEast = a.species.id;
        if (!w.cfg.rest && (c.exit || a.visitLeft <= 0)) depart(a, w.nav, w.rng);
        else clearBank(w, a, c.to.x > c.from.x, this.rng);
    }
}
