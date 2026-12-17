import { depart, setState } from './behaviour.js';
import { Random } from './random.js';
import { puddlePlayer, rainFriendly } from './spawning.js';
import { clamp, distance } from './types.js';
// The renderer and the walkers use the same wet patches. Keep all of
// them beyond the trail fade so stopping here never interrupts an arrival.
export const pools = [
    { x: 177, y: 168, rx: 9, ry: 4 }, { x: 220, y: 92, rx: 8, ry: 3 },
    { x: 126, y: 242, rx: 8, ry: 3 }, { x: 276, y: 204, rx: 8, ry: 4 },
    { x: 436, y: 220, rx: 7, ry: 3 }
];
export const poolSize = (wet) => Math.sqrt(clamp(wet, 0, 1));
export const landings = [.75, 1.5];
export function splashLift(t) {
    return landings.reduce((height, end, i) => {
        const u = clamp((end - t) / .5, 0, 1);
        return height + (i ? 6 : 8) * 4 * u * (1 - u);
    }, 0);
}
export class Rain {
    rng;
    active;
    next = 0;
    leaving = new Set();
    replacements = 0;
    constructor(seed, raining) {
        this.rng = new Random(seed ^ 0x7d0201);
        this.active = raining;
    }
    step(w) {
        const raining = w.env.showers;
        if (!raining) {
            if (this.active) {
                this.replacements = 0;
                this.leaving.clear();
                for (const a of w.residents)
                    a.rainExit = undefined;
            }
            this.active = false;
            return;
        }
        if (!this.active) {
            // Wait for the first visible drops during the gradual cloud transition.
            if (w.env.current.rain < .04)
                return;
            this.active = true;
            this.next = w.time + 9;
            for (const a of w.residents) {
                if (a.lane !== 'land' || rainFriendly(a.species) || a.state === 'hide')
                    continue;
                a.rainExit = { at: w.time, leaving: a.state === 'depart' };
                this.leaving.add(a);
                w.cozy.leaveForRain(w, a);
                if (a.crossing && a.crossing.elapsed < 0) {
                    if (w.nav.eastBank(a))
                        a.crossing.exit = true;
                    else
                        a.crossing = undefined;
                }
                if (!a.crossing && !a.passage && !w.specials.sceneLocked) {
                    a.partner = a.berry = a.snack = a.homeGoal = a.gesture = undefined;
                    a.path = [];
                    setState(a, 'shelter', 3);
                }
            }
        }
        // Avoid sending a new arrival head-on into a group using the same trail.
        for (const a of this.leaving)
            if (!w.residents.includes(a)) {
                this.leaving.delete(a);
                this.replacements++;
            }
        if (w.time < this.next || w.specials.busy || w.env.wetness < .35)
            return;
        // A puddle just off the current route can draw a curious visitor over.
        this.next = w.time + 4;
        const choices = w.residents.filter(a => this.ready(w, a) && !w.cozy.owns(a) &&
            !a.partner && !a.gesture && !a.quietPose && a.berry === undefined && a.visitLeft > 14 &&
            ['idle', 'look', 'walk', 'rest'].includes(a.state));
        if (!choices.length)
            return;
        const a = this.rng.pick(choices);
        const targets = pools.filter(p => distance(a, p) < 102 &&
            !w.residents.some(b => b !== a && !b.flight && distance(b, p) < 21));
        if (!targets.length)
            return;
        const goal = this.rng.pick(targets);
        const path = w.nav.route(a, goal, 'land');
        if (path.length > 15 || !path.length && w.nav.index(a) !== w.nav.index(goal))
            return;
        a.path = [...path, { x: goal.x, y: goal.y }];
        a.homeGoal = undefined;
        setState(a, 'walk', 9999);
        this.next = w.time + this.rng.between(20, 37);
    }
    ready(w, a) {
        return a.mode === 'amphibious' && puddlePlayer(a.species) && !a.passage && !w.reserved(a) &&
            !w.nav.isWater(a) && w.time >= (a.splashAt ?? 0);
    }
    checkSteps(w) {
        if (!this.active || w.specials.sceneLocked || w.env.wetness < .18)
            return;
        const size = poolSize(w.env.wetness);
        for (const a of w.residents) {
            if (a.gait === a.prevGait || !this.ready(w, a) || a.state === 'eat' || a.state === 'sleep')
                continue;
            const pool = pools.find(p => ((a.x - p.x) / (p.rx * size + 1)) ** 2 +
                ((a.y - p.y) / (p.ry * size + 1)) ** 2 <= 1);
            if (!pool)
                continue;
            // Take the last few steps towards the middle when the current
            // path allows it. A glancing pass still gets a splash at the edge.
            const next = a.path[0];
            if (next && distance(a, pool) > 3 && (next.x - a.x) * (pool.x - a.x) +
                (next.y - a.y) * (pool.y - a.y) > 0)
                continue;
            a.splash = { prev: 0, elapsed: 0 };
            a.splashAt = w.time + 12;
        }
    }
    control(w, a, dt) {
        if (a.splash) {
            a.splash.prev = a.splash.elapsed;
            a.splash.elapsed += dt;
            if (a.splash.elapsed >= 2.125)
                a.splash = undefined;
            return true;
        }
        if (!a.rainExit || a.rainExit.leaving || a.state === 'depart' || a.state === 'hide' || a.state === 'arrive' ||
            w.specials.sceneLocked || a.crossing)
            return false;
        if (w.time - a.rainExit.at < 1.75 + a.uid % 5 * .15)
            return true;
        // Leave the entire detour to the normal passing controller. Triggering
        // the departure every tick would erase a step back from a busy exit.
        a.rainExit.leaving = true;
        depart(a, w.nav, w.rng);
        return true;
    }
}
