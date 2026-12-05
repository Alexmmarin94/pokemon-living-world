import type { World } from './world.js';
import type { Navigation } from './navigation.js';
import { meet, setState, facing, type Resident } from './behaviour.js';
import { clamp, distance, type Point } from './types.js';
const free = new Set(['idle', 'look', 'walk', 'rest', 'swim', 'surface']);
function available(a: Resident) {
    return a.socialLeft <= 0 && a.visitLeft > 15 && a.species.social > 0 && !a.flight &&
        a.berry === undefined && a.depth < .4 && free.has(a.state);
}
export function openLine(nav: Navigation, start: Point, end: Point, wet: boolean) {
    const mode = wet ? 'water' : 'land';
    // Include both neighbouring cells when cutting diagonally across a corner.
    let prev = start;
    const count = Math.max(1, Math.ceil(distance(start, end) / 3));
    for (let i = 1; i <= count; i++) {
        const x = start.x + (end.x - start.x) * i / count, y = start.y + (end.y - start.y) * i / count;
        const p = { x, y };
        if (!nav.can(nav.index(p), mode) || !nav.can(nav.index({ x, y: prev.y }), mode)
            || !nav.can(nav.index({ x: prev.x, y }), mode) || nav.isWater(p) !== wet)
            return false;
        prev = p;
    }
    return true;
}
// Find a short walk to two facing positions with enough room for both silhouettes.
export function meetingSpots(a: Resident, b: Resident, w: World): [
    Point,
    Point
] | undefined {
    const nav = w.nav, wet = nav.isWater(a);
    if (wet !== nav.isWater(b) || !openLine(nav, a, b, wet))
        return;
    const half = clamp(Math.ceil((a.species.size + b.species.size) * .30), 13, 16) * (a.x <= b.x ? 1 : -1);
    const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2;
    const visible = (p: Point) => {
        if (p.y < 63 || p.y > 283 || p.x < 22 || p.x > 488)
            return false;
        for (const t of w.map.props) {
            if (t.y < p.y)
                continue;
            if (t.y > p.y + 32)
                break;
            if ((t.k === 'tree' || t.k === 'berry' || t.k === 'cedar') &&
                Math.abs(p.x - t.x) < (t.k === 'tree' ? 19 : t.k === 'berry' ? 15 : 11))
                return false;
        }
        return !w.residents.some(o => o !== a && o !== b && !o.flight && distance(o, p) < 14);
    };
    for (const [dx, dy] of [[0, 0], [0, 8], [0, -8], [7, 0], [-7, 0], [0, 15], [0, -15]]) {
        const p = { x: Math.round(midX + dx - half), y: Math.round(midY + dy) };
        const q = { x: p.x + 2 * half, y: p.y };
        if (openLine(nav, p, q, wet) && openLine(nav, a, p, wet) && openLine(nav, b, q, wet) && visible(p) && visible(q))
            return [p, q];
    }
}
export class Encounters {
    private plan?: {
        a: Resident;
        b: Resident;
        expires: number;
    };
    private lastEnd = 0;
    private probeAfter = 0;
    update(w: World, occasion = false) {
        const t = w.time, cfg = w.cfg, r = w.rng;
        if (this.plan) {
            const { a, b, expires } = this.plan;
            if (t >= expires || [a, b].some(p => p.state !== 'approach' || p.visitLeft < 11.6 || !w.residents.includes(p))) {
                for (const p of [a, b])
                    if (p.state === 'approach') {
                        p.path = [];
                        setState(p, 'look', 2);
                    }
                this.plan = undefined;
                return false;
            }
            if (!a.path.length)
                facing(a, b);
            if (!b.path.length)
                facing(b, a);
            if (a.path.length || b.path.length)
                return false;
            this.plan = undefined;
            if (meet(a, b, w.fx, r)) {
                w.meetings++;
                this.lastEnd = t + a.total;
                return true;
            }
            return false;
        }
        if (w.specials.busy || w.cozy.busy || w.cozy.witnesses.preparingReply(t)) return false;
        const rate = clamp(cfg.density, .48, 1.35);
        // Reserve a quiet interval after every conversation. A long lull can
        // invite two nearby visitors to approach, but never teleports them.
        if (!cfg.density || this.lastEnd && t - this.lastEnd < (w.quiet ? 68 : 40) / rate)
            return false;
        const gap = this.lastEnd ? 95 : 32;
        const nearby = cfg.events > 0 && t >= this.probeAfter && (occasion || t - this.lastEnd >= gap / rate);
        if (nearby)
            this.probeAfter = t + 6;
        const group = w.residents;
        for (let i = 0; i < group.length; i++) {
            const a = group[i];
            if (!available(a) || w.cozy.owns(a))
                continue;
            for (let j = i + 1; j < group.length; j++) {
                const b = group[j];
                if (!available(b) || w.cozy.owns(b))
                    continue;
                const d = distance(a, b);
                if (d > (nearby ? 112 : 30))
                    continue;
                const goals = meetingSpots(a, b, w);
                if (!goals)
                    continue;
                const time = Math.max(...[a, b].map((p, n) => distance(p, goals[n]) / (p.species.speed * p.speedFactor * cfg.speed)));
                if (time > 18 || time + 12.5 > Math.min(a.visitLeft, b.visitLeft))
                    continue;
                const likelihood = (a.species.social + b.species.social) * .5;
                if (r.next() > likelihood * (nearby ? 1.2 : 1)) {
                    if (d <= 30)
                        a.socialLeft = b.socialLeft = 15;
                    continue;
                }
                [a, b].forEach((p, n) => {
                    setState(p, 'approach', 25);
                    p.path = [goals[n]];
                });
                this.plan = { a, b, expires: t + 24 };
                return true;
            }
        }
        return false;
    }
}
// Use one shared timeline so both speakers can give a synchronized closing reply.
export type SymbolKind = 'dots' | 'question' | 'heart' | 'happy' | 'note' | 'spark';
export function lineFor(a: Resident, elapsed: number): {
    symbol: SymbolKind;
    phase: number;
} | undefined {
    if (a.state !== 'social' || a.partner === undefined)
        return;
    const first = a.uid < a.partner;
    const u = elapsed / a.total;
    if (first && u > .035 && u < .285)
        return { symbol: 'dots', phase: (u - .035) / .25 };
    if (!first && u > .295 && u < .54)
        return { symbol: a.interaction === 'bow' ? 'question' : 'dots', phase: (u - .295) / .245 };
    const start = first ? .565 : .69;
    if (u <= start || u >= .98)
        return;
    const symbol = a.interaction === 'play' ? 'heart' :
        a.interaction === 'bow' ? first ? 'happy' : 'heart' : first ? 'note' : 'spark';
    return { symbol, phase: (u - start) / (.98 - start) };
}
