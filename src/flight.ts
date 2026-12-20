import { dailyHabits } from './daily-habits.js';
import { cozyFlyer } from './cozy-profiles.js';
import { clamp, distance, type Point, type MapData } from './types.js';
import type { Resident } from './behaviour.js';
import type { Random } from './random.js';
export type Flight = {
    from: Point;
    to: Point;
    stop?: Point;
    first: number;
    pause: number;
    last: number;
    height: number;
    bend: number;
    mythical: boolean;
    hover?: boolean;
};
export function planFlight(a: Resident, map: MapData, r: Random, speed: number, land?: boolean, wind = .4, occupied: readonly Point[] = [], focus?: Point): Flight {
    const mythical = a.species.special === 'mythic';
    const cozy = cozyFlyer(a.species.id), id = a.species.id;
    const habit = dailyHabits[id]?.[1];
    const horizontal = mythical || cozy || habit === 'pollinate' || habit === 'echo' || r.next() < .81;
    const positive = r.next() < .5;
    // The extra margin also hides tall sprites entering from the bottom.
    const pad = Math.max(52, a.species.flightMargin ?? 0);
    let from = horizontal ? { x: -pad, y: r.between(75, 268) } : { x: r.between(52, 464), y: -38 };
    let to = horizontal ? { x: 512 + pad, y: r.between(75, 268) } : { x: r.between(52, 464), y: 388 };
    if ([193, 279, 313, 314].includes(id)) {
        from.y = r.between(154, 174);
        to.y = r.between(155, 184);
    }
    if (horizontal && focus && habit === 'echo') {
        from.y = clamp(focus.y - 12, 72, 254);
        to.y = clamp(focus.y + 22, 72, 270);
    }
    if (!positive)
        [from, to] = [to, from];
    let stop: Point | undefined;
    let hover = false;
    if (mythical)
        stop = { x: r.between(185, 337), y: r.between(113, 200) };
    else if (a.species.abilities.includes('perch') && (land ?? r.next() <
        (habit === 'pollinate' || habit === 'echo' ? .32 : a.species.special === 'perch' || cozy ? .82 : .56))) {
        const treetops = map.props.filter(p => p.k === 'tree' && p.x >= 32 && p.x <= 470 && p.y > 84 && p.y < 291 &&
            occupied.every(branch => distance(branch,p) > 12));
        if (treetops.length) {
            const tree = id === 722 ? treetops.reduce((best, q) => distance(q, { x: 245, y: 222 }) < distance(best, { x: 245, y: 222 }) ? q : best) : r.weighted(treetops, t => t.y < 230 ? 6 : 1)!;
            stop = { x: tree.x, y: tree.y };
        }
    }
    if (!stop && focus && land !== false && (habit === 'pollinate' || habit === 'echo' || id === 669 || id === 165)) {
        stop = id === 165 ? { x: focus.x + (positive ? -22 : 22), y: focus.y + 9 } : { x: focus.x, y: focus.y + 21 };
        hover = true;
    }
    if (!stop && land !== false && cozy && [165, 193, 267, 269, 313, 314, 415, 176, 279].includes(id)) {
        hover = true;
        const flower = map.flowers.find(([x, y]) => x > 124 && y > 85) ?? [142, 106];
        stop = id === 267 || id === 415 ? { x: flower[0] + (id === 415 ? 17 : 0), y: flower[1] + 15 }
            : id === 269 ? { x: 302, y: 174 } : id === 176 ? { x: 242, y: 155 }
            : id === 165 ? { x: 176, y: 123 } : { x: 370 + (id === 314 ? 28 : 0), y: 172 };
    }
    const d1 = distance(from, stop ?? to), d2 = stop ? distance(stop, to) : 0;
    const pause = stop ? mythical ? 1.5 : hover ? r.between(2.6, 4.8) : r.between(5, 9.5) : 0;
    const velocity = (42 + 3 * a.species.speed) * r.between(.86, 1.2) * clamp(speed, .77, 1.24);
    const drift = [187, 189].includes(id) ? clamp(.67 + wind * .12, .68, .85) : 1;
    const slow = id === 334 ? .48 : id === 468 ? .78 : drift;
    const transit = mythical ? r.between(8.5, 10.5) : (d1 + d2) / (velocity * slow);
    return {
        from, to, stop, first: transit * d1 / (d1 + d2), last: transit * d2 / (d1 + d2), pause,
        height: [193, 279].includes(id) ? r.between(22, 27) : r.between(26, 39), bend: r.between(-15, 15) * (id === 334 ? 1.7 : 1), mythical, hover
    };
}
// Follow the same bend and keep two distinct silhouettes through the hover.
// The longer approach places the second insect behind the leader offstage.
export function lanternFlight(leader: Flight): Flight {
    const dx = Math.sign(leader.from.x - leader.to.x) * 32;
    return { ...leader, from: {x: leader.from.x + dx, y: leader.from.y + 16},
        stop: leader.stop && {x: leader.stop.x + dx, y: leader.stop.y + 16},
        to: {x: leader.to.x, y: leader.to.y + 16}, last: leader.last + .55 };
}
// A full, high crossing with enough margin for both native palettes.
export function planLegendaryFlight(species: Resident['species'], r: Random, west: boolean): Flight {
    const margin = species.flightMargin ?? 60;
    const left = { x: -margin, y: r.between(145, 172) };
    const right = { x: 512 + margin, y: r.between(156, 195) };
    return {
        from: west ? right : left, to: west ? left : right,
        first: r.between(9.8, 11.6) * (512 + 2 * margin) / 512,
        pause: 0, last: 0, height: r.between(45, 54),
        bend: r.between(-15, 15), mythical: false
    };
}
export function beginFlight(a: Resident, plan: Flight) {
    a.flight = plan;
    a.x = a.prev.x = plan.from.x;
    a.y = a.prev.y = plan.from.y;
    a.altitude = a.prevHeight = plan.height;
    a.age = 0;
    a.state = 'fly';
    a.total = a.visitLeft = a.timeLeft = plan.first + plan.pause + plan.last;
}
const stopAltitude = (p: Flight) => p.hover ? Math.max(17, p.height - 4) : p.mythical ? 28 : 24;

// Work in screen space, after altitude and formation offsets. Bend around
// the bulb along the normal to the flight, keeping the original clock and
// the same side of the light on both sides of a nearby hover.
export function skirtLamp(a: Resident, lamp?: Point) {
    const p = a.flight;
    if (!lamp || !p || a.state === 'perch') return;
    const half = Math.max(17, a.species.size / 2);
    const x = a.x - lamp.x, y = a.y - a.altitude - half - lamp.y;
    const width = Math.max(22, a.species.flightMargin ?? 0) + 5;
    const height = half + 7;
    const radius = Math.hypot(width, height);
    if (Math.hypot(x, y) >= radius + 64) return;
    const from = { x: p.from.x, y: p.from.y - p.height };
    const to = { x: p.to.x, y: p.to.y - p.height };
    const stop = p.stop && { x: p.stop.x, y: p.stop.y - stopAltitude(p) };
    const nearby = stop && Math.hypot(stop.x - lamp.x, stop.y - half - lamp.y) < radius + 64;
    const start = stop && !nearby && a.age >= p.first ? stop : from;
    const end = stop && !nearby && a.age < p.first ? stop : to;
    const length = Math.max(1, distance(start, end));
    const nx = (start.y - end.y) / length, ny = (end.x - start.x) / length;
    const anchor = nearby ? stop! : start;
    const side = (anchor.x - lamp.x) * nx + (anchor.y - half - lamp.y) * ny < 0 ? -1 : 1;
    const clearance = width * Math.abs(nx) + height * Math.abs(ny);
    const push = clearance - side * (x * nx + y * ny);
    if (push <= 0) return;
    const u = clamp(1 - (Math.hypot(x, y) - radius) / 64, 0, 1);
    const shift = side * push * u * u * (3 - 2 * u);
    a.x += shift * nx;
    a.y += shift * ny;
}

// A short curved passage with one optional stop. The plan never changes mid-flight.
export function advanceFlight(a: Resident): boolean {
    const p = a.flight!;
    const stopHeight = stopAltitude(p);
    a.prevHeight = a.altitude;
    if (a.age >= p.first + p.pause + p.last) {
        a.x = p.to.x;
        a.y = p.to.y;
        return true;
    }
    if (p.stop && a.age >= p.first && a.age < p.first + p.pause) {
        a.x = p.stop.x;
        a.y = p.stop.y;
        a.altitude = stopHeight;
        a.dir = a.age - p.first < 1.4 ? 0 : (p.to.x > p.from.x ? 1 : 7);
        a.state = p.mythical || p.hover ? 'fly' : 'perch';
        return false;
    }
    a.state = 'fly';
    const leaving = !!p.stop && a.age >= p.first;
    const start = leaving ? p.stop! : p.from, end = leaving ? p.to : p.stop ?? p.to;
    const u = leaving ? (a.age - p.first - p.pause) / p.last : a.age / p.first;
    const f = p.stop ? leaving ? u * u * (2 - u) : u + u * u * (1 - u) : u;
    const dx = end.x - start.x, dy = end.y - start.y, span = Math.max(1, distance(start, end));
    const arc = Math.sin(f * Math.PI) * p.bend;
    a.x = start.x + dx * f + arc * dy / span;
    a.y = start.y + dy * f - arc * dx / span;
    const level = p.stop ? (leaving ? 1 - f : f) : 0;
    a.altitude = p.height + (stopHeight - p.height) * level + 4 * Math.sin(f * Math.PI);
    a.dir = (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8;
    return false;
}
