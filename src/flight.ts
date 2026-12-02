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
};
export function planFlight(a: Resident, map: MapData, r: Random, speed: number, land?: boolean): Flight {
    const mythical = a.species.special === 'mythic';
    const horizontal = mythical || r.next() < .81;
    const positive = r.next() < .5;
    // The extra margin also hides tall sprites entering from the bottom.
    let from = horizontal ? { x: -52, y: r.between(75, 268) } : { x: r.between(52, 464), y: -38 };
    let to = horizontal ? { x: 562, y: r.between(75, 268) } : { x: r.between(52, 464), y: 388 };
    if (!positive)
        [from, to] = [to, from];
    let stop: Point | undefined;
    if (mythical)
        stop = { x: r.between(185, 337), y: r.between(113, 200) };
    else if (land ?? r.next() < (a.species.special === 'perch' ? .64 : .28)) {
        const treetops = map.props.filter(p => p.k === 'tree' && p.x >= 32 && p.x <= 470 && p.y > 84 && p.y < 291);
        if (treetops.length) {
            const tree = r.weighted(treetops, t => t.y < 230 ? 6 : 1)!;
            stop = { x: tree.x, y: tree.y };
        }
    }
    const d1 = distance(from, stop ?? to), d2 = stop ? distance(stop, to) : 0;
    const pause = stop ? mythical ? 1.5 : r.between(2.5, 6.5) : 0;
    const velocity = (42 + 3 * a.species.speed) * r.between(.86, 1.2) * clamp(speed, .77, 1.24);
    const transit = mythical ? r.between(8.5, 10.5) : (d1 + d2) / velocity;
    return {
        from, to, stop, first: transit * d1 / (d1 + d2), last: transit * d2 / (d1 + d2), pause,
        height: r.between(26, 39), bend: r.between(-15, 15), mythical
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
// A short curved passage with one optional stop. The plan never changes mid-flight.
export function advanceFlight(a: Resident): boolean {
    const p = a.flight!;
    const stopHeight = p.mythical ? 28 : 24;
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
        a.state = p.mythical ? 'fly' : 'perch';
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
