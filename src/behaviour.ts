import type { Snack } from './orchard.js';
import type { Topic } from './encounters.js';
import type { Flight } from './flight.js';
import { largeSwimmer } from './cozy-profiles.js';
import { swimPath, type SwimStroke } from './swimming.js';
import { GRASS_FADE, LAKE_PASSAGE, lakeDeparture, landDeparture, approachStone, type Crossing, type Passage } from './resident-visits.js';
import { distance, type Lane, type Point, type Species, type Travel } from './types.js';
import { type Navigation } from './navigation.js';
import { type Environment, periodWeight } from './environment.js';
import { type Effects } from './events.js';
import { Random } from './random.js';
export type State = 'arrive' | 'idle' | 'look' | 'walk' | 'rest' | 'sleep' | 'eat' | 'social' | 'swim' | 'submerge' | 'surface' | 'leap' | 'fly' | 'perch' | 'shelter' | 'approach' | 'depart' | 'hide';
export type Resident = Point & {
    uid: number;
    identity?: number;
    regular?: boolean;
    home?: Point;
    homeGoal?: Point;
    homeAt?: number;
    effortAt?: number;
    waitFor?: number;
    recognized?: number[];
    species: Species;
    lane: Lane;
    mode: Travel;
    state: State;
    prev: Point;
    path: Point[];
    dir: number;
    timeLeft: number;
    visitLeft: number;
    total: number;
    age: number;
    phase: number;
    gait: number;
    prevGait?: number;
    prevDepth?: number;
    altitude: number;
    depth: number;
    shiny: boolean;
    footprint: number;
    socialLeft: number;
    invited?: boolean;
    partner?: number;
    berry?: number;
    snack?: Snack;
    flight?: Flight;
    prevHeight: number;
    swimDir: 2 | 6;
    swimStroke?: SwimStroke;
    passage?: Passage;
    crossing?: Crossing;
    rainExit?: { at: number; leaving: boolean };
    splash?: { elapsed: number; prev: number };
    splashAt?: number;
    interaction?: 'bow' | 'play' | 'follow';
    topic?: Topic;
    speedFactor: number;
    shelterAlpha?: number;
    returningToLake?: boolean;
    dance?: boolean;
    gesture?: { key: string; started: number; duration: number; hold?: number };
    quietPose?: { start: number; duration: number };
    idleSince?: number;
};
export function setState(a: Resident, state: State, seconds: number) {
    a.quietPose = undefined;
    if (a.state === 'social') a.topic = undefined;
    if (a.species.id === 25 || a.species.id === 265) {
        if (state === 'idle' || state === 'rest' || state === 'look') a.idleSince ??= a.age;
        else a.idleSince = undefined;
    }
    a.state = state;
    a.timeLeft = seconds;
    a.total = seconds;
    if (state !== 'idle' && state !== 'swim') a.swimStroke = undefined;
    if (state !== 'arrive' && state !== 'depart' && state !== 'hide') a.passage = undefined;
}
export function facing(a: Resident, p: Point) {
    const dx = p.x - a.x, dy = p.y - a.y;
    if (Math.abs(dx) > .05)
        a.swimDir = dx > 0 ? 2 : 6;
    if (Math.abs(dx) + Math.abs(dy) > .1)
        a.dir = (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8;
}
export function makeResident(uid: number, s: Species, lane: Lane, p: Point, r: Random, initial: boolean, shiny: boolean): Resident {
    const time = r.between(...s.visit), mode: Travel = lane === 'air' ? 'air' : s.abilities.includes('swim') && s.abilities.includes('walk') ? 'amphibious' : lane;
    const a: Resident = {
        ...p, uid, species: s, lane, mode, state: initial ? 'idle' : 'arrive', prev: { ...p }, path: [], dir: r.pick([0, 1, 7, 2, 6]),
        timeLeft: r.between(3, 10), visitLeft: initial ? time * r.between(.35, .9) : time, total: 6, age: 0, phase: r.between(0, 100), gait: 0,
        swimDir: 6, prevHeight: 0, altitude: lane === 'air' ? r.between(9, 24) : 0, depth: lane === 'water' && !initial ? .95 : 0, shiny, footprint: r.between(3, 7),
        socialLeft: r.between(12, 35), speedFactor: r.between(.85, 1.12)
    };
    a.swimDir = a.dir > 0 && a.dir < 4 ? 2 : 6;
    if (initial && lane === 'water') {
        a.depth = .21;
        a.timeLeft = .75;
    }
    if (!initial) {
        setState(a, 'arrive', r.between(2.4, 5.4));
    }
    return a;
}
export function travel(a: Resident, goal: Point, nav: Navigation, state: State) {
    const path = nav.route(a, goal, a.mode);
    a.path = path;
    if (path.length) {
        setState(a, state, 9999);
        return true;
    }
    return false;
}
export function move(a: Resident, dt: number, speed: number) {
    let budget = dt * speed;
    while (a.path.length && budget > 0) {
        const p = a.path[0], d = distance(a, p);
        facing(a, p);
        if (d <= budget + .000001) {
            a.x = p.x;
            a.y = p.y;
            a.path.shift();
            budget = Math.max(0, budget - d);
            a.gait += d;
        }
        else {
            a.x += (p.x - a.x) * budget / d;
            a.y += (p.y - a.y) * budget / d;
            a.gait += budget;
            budget = 0;
        }
    }
}
export function depart(a: Resident, nav: Navigation, r: Random) {
    if (a.crossing) {
        a.crossing.exit = true;
        return;
    }
    // A replacement invitation can shorten a visit once its walker is all the way inside.
    if (a.state === 'arrive' && a.passage === 'trail') {
        a.visitLeft = Math.min(a.visitLeft, 1);
        return;
    }
    a.partner = undefined;
    a.berry = undefined;
    a.snack = undefined;
    if (a.flight)
        return;
    // At a sloped waterline the feet can be on a dry pixel of a swim-only
    // tile. A wader can still retreat to the water from that tile.
    const water = a.lane === 'water' || a.mode === 'amphibious' && (nav.isWater(a) || !nav.can(nav.index(a), 'land'));
    const lake = water ? lakeDeparture(a, nav) : undefined;
    if (!water && approachStone(a, nav, true)) {
        a.gesture = undefined;
        setState(a, 'walk', 9999);
        return;
    }
    const route = water ? lake && { passage: 'lake' as const, path: lake } : landDeparture(a, nav, r, a.rainExit !== undefined);
    if (route) {
        a.passage = route.passage;
        a.path = route.path;
        a.visitLeft = 0;
        a.homeGoal = undefined;
        a.gesture = undefined;
        if (a.path.length) setState(a, 'depart', 9999);
        else beginFarewell(a);
        return;
    }
    // An isolated habitat keeps its visitor until it has a reachable exit.
    a.path = [];
    a.visitLeft = 24;
    setState(a, 'look', 3);
}

export function beginFarewell(a: Resident) {
    if (a.passage === 'grass') a.dir = 0;
    setState(a, 'hide', a.passage === 'lake' ? LAKE_PASSAGE : GRASS_FADE);
}
export function meet(a: Resident, b: Resident, _fx: Effects, r: Random) {
    if (a.berry !== undefined || b.berry !== undefined || a.uid === b.uid || a.lane === 'air' || b.lane === 'air' || a.socialLeft > 0 || b.socialLeft > 0 || distance(a, b) > 32)
        return false;
    const available = (s: State) => ['idle', 'look', 'walk', 'rest', 'swim', 'surface', 'approach'].includes(s);
    if (!available(a.state) || !available(b.state))
        return false;
    a.path = [];
    b.path = [];
    facing(a, b);
    facing(b, a);
    if (Math.abs(a.x - b.x) <= .05)
        b.swimDir = a.swimDir === 2 ? 6 : 2;
    a.interaction = b.interaction = r.pick(['bow', 'play', 'follow'] as const);
    const dur = r.between(9, 11.5);
    setState(a, 'social', dur);
    setState(b, 'social', dur);
    a.socialLeft = dur + r.between(55, 125);
    b.socialLeft = dur + r.between(55, 125);
    a.partner = b.uid;
    b.partner = a.uid;
    return true;
}
export function visitTree(a: Resident, i: number, nav: Navigation) {
    if (a.mode === 'water' || a.flight || nav.isWater(a))
        return false;
    const tree = nav.map.berries[i];
    if (!tree) return false;
    const [x, y] = tree;
    const offsets = i === 0 ? [[-14, 8], [14, 8], [0, 16], [14, -4], [-14, -4]] :
        [[14, 8], [-14, 8], [0, 16], [14, -4], [-14, -4]];
    let best: Point[] | undefined;
    let length = Infinity;
    for (const [dx, dy] of offsets) {
        const goal = { x: x + dx, y: y + dy };
        if (!nav.can(nav.index(goal), 'land') || nav.isWater(goal)) continue;
        const path = nav.route(a, goal, 'land');
        if (!path.length && distance(a, goal) >= 5) continue;
        const distanceToTree = path.reduce((d, p, k) => d + distance(p, k ? path[k - 1] : a), 0);
        if (distanceToTree < length) { best = path; length = distanceToTree; }
    }
    if (!best) return false;
    a.path = best;
    setState(a, best.length ? 'walk' : 'idle', best.length ? 9999 : .4);
    a.berry = i;
    return true;
}
export function decide(a: Resident, nav: Navigation, e: Environment, fx: Effects, r: Random, others: Resident[]) {
    const s = a.species;
    const isWet = nav.isWater(a);
    a.path = [];
    if (a.visitLeft <= 0) {
        depart(a, nav, r);
        return;
    }
    if (a.partner !== undefined) {
        const friend = others.find(b => b.uid === a.partner);
        a.partner = undefined;
        if (friend?.partner === a.uid && friend.state === 'social' &&
            friend.visitLeft > 2 && a.interaction === 'follow') {
            // Travel together when a short unobstructed lane opens ahead of either visitor.
            const medium = isWet ? 'water' : 'land';
            for (const [leader, follower] of [[a, friend], [friend, a]]) {
                const dx = leader.x - follower.x, dy = leader.y - follower.y;
                const k = 28 / Math.max(1, Math.hypot(dx, dy));
                const tip = { x: leader.x + dx * k, y: leader.y + dy * k };
                if (!nav.can(nav.index(tip), medium))
                    continue;
                const space = (_: Point, p: Point) => nav.wideWater(p);
                const out = nav.route(leader, tip, medium, largeSwimmer(leader.species.id) ? space : undefined);
                const behind = nav.route(follower, leader, medium, largeSwimmer(follower.species.id) ? space : undefined);
                if (!out.length || !behind.length || out.length > 6 || behind.length > 4)
                    continue;
                leader.path = out;
                follower.path = behind;
                friend.partner = undefined;
                setState(leader, isWet ? 'swim' : 'walk', 9999);
                setState(follower, isWet ? 'swim' : 'walk', 9999);
                return;
            }
        }
    }
    a.snack = undefined;
    if (a.berry !== undefined) {
        const i = a.berry;
        a.berry = undefined;
        const [x, y] = nav.map.berries[i];
        if (!isWet && distance(a, { x, y }) < 21) {
            const snack = e.orchard.pick(i, nav.map.berries[i]);
            if (snack) {
                a.snack = snack;
                // The lower branches hang in front of the trunk.
                facing(a, { x, y: y + 5 });
                if (e.orchard.ready(i))
                    a.berry = i;
                setState(a, 'eat', 2.4);
                return;
            }
        }
    }
    if (a.state === 'arrive' && a.lane === 'land' && (a.y < 9 || a.y > 290)) {
        const inside = nav.nearest(a.y < 9 ? { x: 230, y: 59 } : { x: 145, y: 249 }, 'land');
        if (travel(a, inside, nav, 'walk'))
            return;
    }
    if (isWet) {
        if (a.state === 'submerge') {
            fx.add('ripple', a, 2.1, a.species.size / 19);
            setState(a, 'surface', r.between(2, 4));
            return;
        }
        if (a.state !== 'leap' && s.special === 'leap' && r.next() < .038) {
            setState(a, 'leap', 1.8);
            fx.add('ripple', a, 2, 1.1);
            return;
        }
        if (a.mode === 'amphibious' && r.next() < .22) {
            if (travel(a, nav.nearest(a, 'land'), nav, 'swim'))
                return;
        }
        if (a.state !== 'surface' && !s.abilities.includes('wade') && ![270, 131, 226].includes(s.id) && r.next() < .14) {
            setState(a, 'submerge', r.between(4, 9));
            a.path = swimPath(a, nav, r);
            return;
        }
        if (s.special === 'linger' && a.state !== 'surface' && r.next() < .18) {
            setState(a, 'surface', r.between(3, 7));
            return;
        }
        a.path = swimPath(a, nav, r);
        setState(a, a.path.length ? 'swim' : 'surface', a.path.length ? 9999 : 1.5);
        return;
    }
    if (!isWet && a.mode !== 'water') {
        const forager = ['forage', 'graze', 'greet'].includes(s.special);
        if (r.next() < (forager ? .20 : .095)) {
            const candidates = nav.map.berries.map(([x, y], i) => ({ x, y, i }))
                .filter(p => e.orchard.ready(p.i) && distance(a, p) < (forager ? 145 : 112) &&
                a.visitLeft > 11 + distance(a, p) / s.speed && !others.some(b => b.berry === p.i))
                .sort((p, q) => distance(a, p) - distance(a, q));
            for (const p of candidates) {
                if (visitTree(a, p.i, nav))
                    return;
            }
        }
    }
    const restBias = periodWeight(s.period, e.hour) < .5 ? .24 : .08;
    if (r.next() < restBias) {
        setState(a, 'sleep', r.between(16, 45));
        return;
    }
    if (r.next() < .40) {
        setState(a, r.pick(['idle', 'look', 'rest'] as const), r.between(4, 17));
        if (a.state === 'look')
            a.dir = (a.dir + r.pick([1, 7])) % 8;
        return;
    }
    let target = nav.near(a, a.mode, r, s.special === 'glide' ? 90 : 48);
    if (a.mode === 'amphibious' && r.next() < .34) {
        const shoreline = nav.nearest(a, isWet ? 'land' : 'water');
        if (distance(a, shoreline) < 83)
            target = shoreline;
    }
    if (!travel(a, target, nav, isWet ? 'swim' : 'walk'))
        setState(a, 'look', r.between(4, 9));
}
