import { advanceFlight } from './flight.js';
import type { Resident } from './behaviour.js';
import { largeSwimmer } from './cozy-profiles.js';
import { findSlot, hollows, shore, wideWater } from './cozy-sites.js';
import { clearWater } from './swimming.js';
import { type Beat, type MomentId } from './signatures.js';
import { clamp, distance, type Point } from './types.js';
import type { World } from './world.js';

type Slot = { goal: Point; path: Point[] };
export type Direction = { applied?: Point; pace?: number; holdHeading?: Resident['swimDir']; submerged?: boolean; offset?: Point };
type Actor = { a: Resident; goal: Point; path: Point[]; tracks?: Point[] } & Direction;

// These roles require an additional individual already present in the clearing.
const extraRoles: Partial<Record<MomentId, number[]>> = {
    'P-02': [393], 'P-03': [313], 'P-09': [517], 'P-10': [60], 'P-11': [270],
    'P-15': [223, 458], 'P-30': [746]
};
export function thirdFor(w: World, id: MomentId, actors: Resident[], available: (a: Resident) => boolean) {
    if (actors.length !== 2) return;
    const ids = extraRoles[id];
    if (!ids || id === 'P-09' && actors[1].species.id === 517) return;
    return w.residents.filter(a => !actors.includes(a) && ids.includes(a.species.id) && available(a) &&
        distance(a, actors[0]) < (a.flight ? 92 : 69)).sort((a, b) => distance(a, actors[0]) - distance(b, actors[0]))[0];
}

// The sonar and reveal must happen while the flyer still has a view of the orchard.
export function orchardWindow(lead: Resident, flyer: Resident, seconds: number) {
    if (!flyer.flight) return seconds;
    const sample = { ...flyer };
    for (let t = 0; t <= seconds; t += .5) {
        sample.age = flyer.age + t;
        if (advanceFlight(sample) || distance(lead, {x: sample.x, y: sample.y - sample.altitude * .5}) > 99) return t;
    }
    return seconds;
}

export function momentOrigin(w: World, id: MomentId, a: Resident): Point | undefined {
    if (id === 'P-04') {
        return w.map.berries.map(([x, y]) => ({ x: x + 7, y: y + 11 })).sort((p, q) => distance(a, p) - distance(a, q))[0];
    }
    if (id === 'P-24') return hollows.map(p => ({x: p.x + 14, y: p.y + 7})).sort((p, q) => distance(a, p) - distance(a, q))[0];
    if (id === 'P-31') return { x: 398, y: Math.min(196, w.nav.lakeSouthLimit - 14) };
    if (['P-07','P-10','P-11','P-25','P-26','P-27'].includes(id)) return shore;
}

// Native clips exist only for particular species. Unavailable clips resolve to watching
// or yielding space, including on the water where a terrestrial pose would break the cut.
const native: Record<string, number[]> = {
    Withdraw: [7,273], Eat: [25,653], RearUp: [37,161,186,363,840], DeepBreath: [39,333],
    Pose: [54,311,312,393,406,501], TailWhip: [133], Appeal: [172], Emit: [197,272],
    Shake: [255,590,722], Trip: [393], Wake: [393], Special0: [840], Tumble: [831]
};
export function castBeat(w: World, key: string, a: Resident, input: Beat) {
    const b = { ...input }, id = a.species.id, wet = !a.flight && w.nav.isWater(a);
    if (key === 'P-14' && id === 363 && b.pose === 'Tumble') {
        b.pose = 'RearUp'; b.face = 'partner';
    }
    if (key === 'P-06' && !b.role && b.cue === 'sleep' && !w.residents.some(peer => peer !== a && peer.species.id === 161 && distance(a, peer) < 75)) {
        b.cue = 'look'; b.pose = 'RearUp'; b.hold = 5;
    }
    if (key === 'P-06' && b.role === 1 && id !== 161 && b.at >= 12) { b.pose = undefined; b.cue = 'sleep'; }
    if (key === 'P-09' && id === 755 && b.effect === 'note') b.effect = 'glow';
    if (key === 'P-11' && b.role && !wet) { b.effect = undefined; b.cue = 'step'; b.motion = 'side'; }
    if (key === 'P-15' && id === 131 && b.at === 0) b.effect = 'note';
    if (key === 'P-17' && a.state !== 'perch' && b.effect === 'leaf') b.effect = w.nav.isWater(a) ? 'ripple' : undefined;
    if (key === 'P-26' && b.pose === 'Withdraw' && id !== 7) b.effect = 'ripple';
    if (b.pose && (wet || a.flight && a.state !== 'perch' || !native[b.pose]?.includes(id))) {
        b.pose = undefined;
        b.cue ??= 'look'; b.face ??= 'partner';
    }
    if (b.effect === 'sonar' && id !== 714 || b.effect === 'dream' && id !== 517 ||
        b.effect === 'spark' && ![25,172,179,311,312,403].includes(id) ||
        key === 'P-03' && b.effect === 'glow' && id !== 313 ||
        key === 'P-25' && b.effect === 'glow' && ![170,171,456,120].includes(id)) {
        b.effect = undefined; b.face ??= 'partner';
    }
    if (b.cue === 'dance' && id !== 35) { b.cue = 'look'; b.face = 'partner'; }
    return b;
}

export function directLeg(w: World, p: Actor, b: Beat, used: Point[], origin: Point, other?: Actor, object?: Point, key?: string): Slot | undefined {
    const m = b.motion;
    if (!m) return;
    const a = p.a, wet = w.nav.isWater(a), sign = a.x < origin.x ? -1 : 1;
    const neighbor = other?.a ?? origin, left = a.x <= neighbor.x ? -1 : 1;
    // Leave room between the faces for the leaf, dig site or shared snack.
    const spacing = key === 'P-47' || key === 'P-49' ? 33 : key === 'P-43' ? 24 : 12;
    const space = Math.max(spacing, (a.species.size + (other?.a.species.size ?? 12)) * .48 + 3);
    const behind = other?.a.swimDir === 6 ? 1 : -1;
    const heading = origin.x > 389 ? -1 : 1;
    const roleSide = b.role === 2 ? -1 : 1;
    if (a.flight) {
        const ahead = a.flight.to.x < a.flight.from.x ? -1 : 1;
        p.offset = m === 'spread' ? {x: 4 * ahead, y: 8 * sign} : m === 'near' || m === 'trail' ?
            {x: clamp(neighbor.x - a.x - ahead * space, -13, 13), y: clamp(neighbor.y - a.y + 8, -8, 8)} :
            {x: ahead * 8, y: m === 'turn' ? 8 : -8};
        return;
    }
    let goal: Point;
    switch (m) {
        case 'prints':
            if (!other?.tracks?.length) return;
            goal = other.tracks[0];
            break;
        case 'near': case 'rally': goal = {x: neighbor.x + left * space, y: neighbor.y + (m === 'rally' ? 6 : 1)}; break;
        case 'back': goal = {x: a.x + left * 14, y: a.y + 7}; break;
        case 'side': goal = {x: a.x + left * 8, y: a.y + (a.y > origin.y ? -14 : 14)}; break;
        case 'shore': goal = wet ? {x: 352, y: 172} : shore; break;
        case 'shelter': {
            const h = hollows.slice().sort((x, y) => distance(a, x) - distance(a, y))[0];
            goal = {x: h.x + (b.role ? 23 : 8), y: h.y + (b.role ? 13 : 7)}; break;
        }
        case 'current': goal = {x: 371, y: Math.min(origin.y - 7, w.nav.lakeSouthLimit - 26)}; break;
        case 'eddy': goal = {x: 399, y: Math.min(origin.y + 7, w.nav.lakeSouthLimit - 12)}; break;
        case 'cross': goal = wet ? {x: origin.x + heading * 32, y: origin.y - 12} : {x: a.x + 20, y: a.y + 8}; break;
        case 'turn':
            goal = {x: origin.x - heading * 19 + (b.role ? heading * space : 0), y: origin.y + (b.role ? -4 : 15)};
            break;
        case 'trail': goal = {x: neighbor.x + behind * space, y: neighbor.y + (b.role === 2 ? -11 : 9)}; break;
        case 'spread': goal = {x: a.x + (b.role ? -heading * roleSide : heading) * 18,
            y: a.y + (b.role ? 11 : -11)}; break;
        case 'touch': if (!object) return; goal = object; break;
        case 'veer': goal = {x: a.x + 12 * sign, y: a.y - 9}; break;
    }
    if (key === 'P-15') {
        // Keep the ray's corridor open through its turn; escorts follow the heading it
        // has just taken in adjacent lanes, never cutting across its body to reach its tail.
        if (m === 'cross') goal = {x: origin.x + heading * 30, y: origin.y - (b.at < 8 ? 23 : 8)};
        if (m === 'turn') goal = {x: origin.x - heading * 22, y: origin.y - 15};
        if (m === 'trail' && other) {
            const heading = Math.sign(other.goal.x - other.a.x) || (other.a.swimDir === 2 ? 1 : -1);
            goal = {x: other.goal.x - heading * space * .74, y: Math.min(196, other.goal.y + (b.role === 2 ? 42 : 22))};
        }
    }
    const gap = wet && other ? Math.max(12, Math.min(25, space * .75)) : 10;
    const slot = findSlot(w, a, goal, wet ? 'water' : 'land', used, 15, gap);
    if (!slot) return;
    if (wet) {
        const safe = largeSwimmer(a.species.id) ? (q: Point) => wideWater(w, q) : undefined;
        // A direct segment in open water preserves the silhouette through each turn.
        if (clearWater(w.nav, a, slot.goal, safe)) slot.path = [slot.goal];
        else if (slot.path.some((q, i) => !clearWater(w.nav, i ? slot.path[i - 1] : a, q, safe))) return;
    }
    if (m === 'touch' && distance(slot.goal, goal) > 10) return;
    p.pace = b.pace ?? 1;
    p.holdHeading = m === 'eddy' && a.species.id === 129 ? a.swimDir : undefined;
    return slot;
}
