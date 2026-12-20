import { move, setState, type Resident } from './behaviour.js';
import { largeSwimmer } from './cozy-profiles.js';
import { wideWater } from './cozy-sites.js';
import { clamp, distance, type Point, type Species, type Travel } from './types.js';
import type { World } from './world.js';

// Keep a stable footprint through changes of drawing, including a tail sweep
// or a pair of tall ears. A small overlap of the outer pixels is intentional.
function radius(s: Species) {
    return largeSwimmer(s.id) ? 15 : clamp(4 + s.size * .20, 6.5, 10);
}
const depthScale = 1.22;
type Space = Point & { gap: number; actor?: Resident };
function occupied(p: Point, space: Space) {
    const dx = p.x - space.x, dy = (p.y - space.y) * depthScale;
    return dx * dx + dy * dy < space.gap * space.gap;
}

function spaces(w: World, s: Species, self?: Resident, bedtime = false) {
    const result: Space[] = [];
    for (const b of w.residents) {
        if (b === self || b.flight) continue;
        // A sleeping pose spreads out sideways. Leave enough ground visible
        // between a passing pair of feet and the sleeper's head.
        const resting = bedtime || b.state === 'sleep';
        const compact = !resting && b.lane === 'land' && b.passage !== 'trail' &&
            !largeSwimmer(s.id) && !w.nav.isWater(b);
        const gap = Math.max(13, radius(s) + radius(b.species) + (resting ? 7 : compact ? -1 : 0));
        result.push({ x: b.x, y: b.y, gap, actor: b });
        if (b.crossing && b.crossing.elapsed >= 0) result.push({ ...b.crossing.to, gap });
        if (b.passage === 'trail' && b.state === 'arrive' && b.path.length)
            result.push({ ...b.path[0], gap });
    }
    return result;
}

export function clearLandStep(w: World, actor: Resident, bedtime = false) {
    const nearby = spaces(w, actor.species, actor, bedtime);
    return (p: Point, q: Point) => !w.nav.isWater(q) && nearby.every(b => contact(p, q, b) >= 1);
}

// Plan bedtime walks before the neighbors finish lying down.
export function bedtimeStep(w: World, actor: Resident) {
    return clearLandStep(w, actor, true);
}

function habitat(w: World, s: Species, p: Point, mode: Travel) {
    const wet = w.nav.isWater(p);
    if (mode === 'land' && wet || mode === 'water' && !wet) return false;
    if (largeSwimmer(s.id) && !wideWater(w, p)) return false;
    return !s.abilities.includes('wade') || !wet || p.x < 363 || p.x > 435 || p.y < 115 || p.y > 177;
}

// Check the final spawn position, including shallow-water overrides. A swimmer
// that is still underwater needs its space reserved until it reaches the surface.
export function openSpawn(w: World, s: Species, p: Point, lane: 'land' | 'water') {
    const neighbors = spaces(w, s);
    const clear = (q: Point) => neighbors.every(b => !occupied(q, b));
    if (!w.nav.atLamp(p, largeSwimmer(s.id)) && clear(p)) return p;
    for (let ring = 1; ring <= 5; ring++) {
        for (let y = -ring; y <= ring; y++) for (let x = -ring; x <= ring; x++) {
            if (Math.max(Math.abs(x), Math.abs(y)) !== ring) continue;
            const q = { x: p.x + x * w.map.cell, y: p.y + y * w.map.cell };
            if (w.nav.can(w.nav.index(q), lane) && habitat(w, s, q, lane) && clear(q)) return q;
        }
    }
}

// First intersection along a continuous segment, measured as a fraction of
// the segment. An old save or a sleeper changing pose can start inside the
// oval. In that case allow only motion that opens the gap.
function contact(p: Point, q: Point, b: Space) {
    const x = p.x - b.x, y = (p.y - b.y) * depthScale;
    const dx = q.x - p.x, dy = (q.y - p.y) * depthScale;
    const toward = -(x * dx + y * dy);
    if (toward <= 0) return Infinity;
    const remaining = x * x + y * y - b.gap * b.gap;
    if (remaining <= 0) return 0;
    const length2 = dx * dx + dy * dy;
    const discriminant = toward * toward - length2 * remaining;
    if (discriminant <= 0) return Infinity;
    return remaining / (toward + Math.sqrt(discriminant));
}

function obstruction(a: Resident, spaces: Space[], horizon: number) {
    let from: Point = a, walked = 0;
    for (let i = 0; i < a.path.length && walked < horizon; i++) {
        const p = a.path[i], length = distance(from, p);
        let fraction = Infinity, peer: Resident | undefined;
        for (const b of spaces) {
            const t = contact(from, p, b);
            if (t < fraction) { fraction = t; peer = b.actor; }
        }
        if (fraction < 1 && walked + fraction * length <= horizon)
            return { index: i, room: Math.max(0, walked + fraction * length - .05), peer };
        walked += length;
        from = p;
    }
}

// A departure may use the other opening when the way onto its trail is
// occupied. Once a crossing has begun, its reserved strip stays in motion.
function rerouteExit(w: World, a: Resident, nearby: Space[]) {
    const wet = a.passage === 'lake';
    const ends = [...w.nav.trailEnds].sort((b, c) => distance(a, b.landing) - distance(a, c.landing));
    const atOpening = ends.length && distance(a, ends[0].landing) < 32;
    const clear = (p: Point, q: Point) => nearby.every(b => contact(p, q, b) >= 1);
    if (wet) {
        const path = w.nav.route(a, {x: 388, y: 148}, 'amphibious', clear);
        const shore = path.findIndex(p => w.nav.isWater(p));
        if (shore >= 0) {
            a.path = path.slice(0, shore + 1);
            return;
        }
    } else for (const end of ends) {
        // Near an opening, make room locally instead of crossing the whole map.
        // A whole group can be leaving at the first drops. Let the back
        // of the queue take the opposite trail when the closer one jams.
        if (atOpening && end !== ends[0] && !a.rainExit) break;
        if (nearby.some(b => occupied(end.landing, b))) continue;
        const path = w.nav.route(a, end.landing, 'land', clear);
        if (!path.length) continue;
        a.passage = 'trail';
        a.path = [...path, end.outside];
        return;
    }
    // Two crowds can seal both openings if everyone waits on the landing.
    // Back away to the closest free spot and give the next walker a turn.
    if (!wet && atOpening) {
        const room = (p: Point) => ends.every(end => distance(p, end.landing) >= 32);
        const path = w.nav.route(a, room, 'land', (p, q) => distance(a, q) <= 48 && clear(p, q));
        if (path.length) {
            a.path = path;
            const length = path.reduce((d, p, i) => d + distance(path[i - 1] ?? a, p), 0);
            a.visitLeft = 2 + length / (a.species.speed * a.speedFactor * w.cfg.speed);
            setState(a, 'walk', a.visitLeft);
            return;
        }
    }
    // A neighbor may have to move first. Wait inside the meadow and retry.
    a.path = [];
    a.visitLeft = 2;
    setState(a, 'look', 2);
}

function bypass(w: World, a: Resident, nearby: Space[], index: number) {
    const nav = w.nav, exiting = a.passage === 'trail' && a.state === 'depart';
    const last = a.path.length - (exiting ? 2 : 1);
    // Keep scene-owned arrays and the rest of the original itinerary intact.
    while (index <= last && nearby.some(b => occupied(a.path[index], b))) index++;
    if (index > last) return false;
    // Rejoin a couple of tiles beyond a tight corner. Rejoining at the
    // first clear pixel can send the next step straight back into the crowd.
    const wet = nav.isWater(a);
    if (!wet && !w.specials.sceneLocked) {
        const first = a.path[index];
        while (index < last && distance(first, a.path[index + 1]) <= 16 &&
            !nav.isWater(a.path[index + 1]) && !nearby.some(b => occupied(a.path[index + 1], b))) index++;
    }
    const goal = a.path[index];
    const mode = a.crossing ? 'land' : a.mode === 'amphibious' && nav.isWater(goal) === wet ?
        (wet ? 'water' : 'land') : a.mode;
    const limit = distance(a, goal) + 35;
    const safe = (p: Point) => habitat(w, a.species, p, mode) &&
        (!w.specials.sceneLocked || w.specials.arrival?.retreats.has(a.uid) || !w.specials.blocks(p, w));
    const clear = (from: Point, to: Point) => nearby.every(b => contact(from, to, b) >= 1);
    const path = nav.route(a, goal, mode, (p, q) => distance(a, q) <= limit && safe(q) && clear(p, q));
    if (!path.length || path.length * w.map.cell > limit + 20) return false;
    const tail = path.at(-1)!;
    if (distance(tail, goal) > .01) {
        if (!clear(tail, goal)) return false;
        path.push(goal);
    }
    // Round off unnecessary grid turns, testing both sides of each corner.
    const direct = (p: Point, q: Point) => {
        if (!clear(p, q)) return false;
        const steps = Math.ceil(distance(p, q) / 2);
        let prev = p;
        for (let i = 1; i <= steps; i++) {
            const x = p.x + (q.x - p.x) * i / steps, y = p.y + (q.y - p.y) * i / steps;
            if (!nav.can(nav.index({ x, y }), mode) || !nav.can(nav.index({ x, y: prev.y }), mode) ||
                !nav.can(nav.index({ x: prev.x, y }), mode) || !safe({ x, y })) return false;
            prev = { x, y };
        }
        return true;
    };
    const turns: Point[] = [];
    for (let i = 0; i < path.length; i++) {
        while (i + 1 < path.length && direct(turns.at(-1) ?? a, path[i + 1])) i++;
        turns.push(path[i]);
    }
    a.path.splice(0, index + 1, ...turns);
    return true;
}

// One of two moving residents yields while the other walks past. Keep the
// choice for this route only so neither mirrors the other's change of side.
const waits = new WeakMap<Resident, { path: Point[]; peer: number; until: number }>();
function yielding(w: World, a: Resident, b: Resident, speed: number) {
    if (a.uid < b.uid || !b.path.length || w.specials.arrival?.retreats.has(a.uid)) return false;
    const wait = waits.get(a);
    if (wait?.path === a.path && wait.peer === b.uid) return w.time < wait.until;
    const pause = w.nav.isWater(a) ? clamp(24 / speed, 1.5, 6) : clamp(4 / speed, .4, .9);
    waits.set(a, { path: a.path, peer: b.uid, until: w.time + pause });
    return true;
}

// The final strip has no passing room. Follow the pace of everyone ahead
// instead of catching up or stopping halfway through the fade.
export function trailSpeed(w: World, a: Resident) {
    let pace = a.species.speed * a.speedFactor;
    if (a.state === 'depart' && a.path.length === 1) {
        const end = a.path[0];
        for (const b of w.residents) {
            if (b.passage === 'trail' && b.state === 'depart' && b.path.length === 1 &&
                b.path[0].y === end.y && distance(b, end) < distance(a, end))
                pace = Math.min(pace, b.species.speed * b.speedFactor);
        }
    }
    return Math.max(pace * w.cfg.speed * 1.25, 8 * Math.min(1, w.cfg.speed / .7));
}

// Look ahead before the next step so the moving resident can curve around
// a sleeper. Never push the other resident or spend more than the step budget.
export function advanceRoute(w: World, a: Resident, dt: number, speed: number) {
    const budget = dt * speed;
    if (a.passage === 'trail' && (a.state === 'arrive' || a.path.length === 1) ||
        !w.residents.some(b => a !== b && !b.flight && (b.crossing || b.passage === 'trail' ||
            Math.abs(b.x - a.x) < 44 + budget && Math.abs(b.y - a.y) < 44 + budget))) {
        move(a, dt, speed);
        return;
    }
    const nearby = spaces(w, a.species, a);
    let hit = obstruction(a, nearby, budget + 13);
    if (hit?.peer && yielding(w, a, hit.peer, speed)) return;
    if (hit) {
        const peer = hit.peer;
        // The second walker sees the first walker's next few steps as well
        // as its feet. That keeps both detours from curving to the same side.
        if (peer?.path.length && a.uid > peer.uid && !w.nav.isWater(a) && !w.specials.sceneLocked) {
            const aim = peer.path[0], k = Math.min(1, 12 / Math.max(1, distance(peer, aim)));
            nearby.push({ x: peer.x + k * (aim.x - peer.x), y: peer.y + k * (aim.y - peer.y),
                gap: radius(a.species) + radius(peer.species) - 1 });
        }
        if (bypass(w, a, nearby, hit.index)) hit = obstruction(a, nearby, budget);
    }
    if (!hit || hit.room > budget) {
        move(a, dt, speed);
        return;
    }
    if (hit.room > .001) move(a, 1, hit.room);
    // Stop just short of an occupied destination. Never finish an exit,
    // a retreat or a lake crossing until its real destination is reached.
    if (w.specials.arrival?.retreats.has(a.uid)) return;
    if (a.state === 'depart') rerouteExit(w, a, nearby);
    else a.path.length = 0;
}
