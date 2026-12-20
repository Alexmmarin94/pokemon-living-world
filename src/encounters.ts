import type { World } from './world.js';
import type { Navigation } from './navigation.js';
import { largeSwimmer } from './cozy-profiles.js';
import { meet, setState, facing, type Resident } from './behaviour.js';
import { clamp, distance, type Point } from './types.js';
const free = new Set(['idle', 'look', 'walk', 'rest', 'swim', 'surface']);
function available(a: Resident) {
    return a.socialLeft <= 0 && a.visitLeft > 15 && a.species.social > 0 && !a.flight &&
        a.berry === undefined && a.depth < .4 && free.has(a.state);
}
export function openLine(nav: Navigation, start: Point & Partial<Pick<Resident, 'species'>>, end: Point, wet: boolean) {
    const mode = wet ? 'water' : 'land';
    const broad = wet && start.species && largeSwimmer(start.species.id);
    // Include both neighbouring cells when cutting diagonally across a corner.
    let prev = start;
    const count = Math.max(1, Math.ceil(distance(start, end) / 3));
    for (let i = 1; i <= count; i++) {
        const x = start.x + (end.x - start.x) * i / count, y = start.y + (end.y - start.y) * i / count;
        const p = { x, y };
        if (!nav.can(nav.index(p), mode) || !nav.can(nav.index({ x, y: prev.y }), mode)
            || !nav.can(nav.index({ x: prev.x, y }), mode) || nav.isWater(p) !== wet || broad && nav.atLamp(p, true))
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
    private lastTopic?: Topic;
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
            if (w.reserved(a) || w.reserved(b)) return false;
            if (!a.path.length)
                facing(a, b);
            if (!b.path.length)
                facing(b, a);
            if (a.path.length || b.path.length)
                return false;
            this.plan = undefined;
            if (startConversation(w, a, b, this.lastTopic)) {
                this.lastTopic = a.topic;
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
        if (!cfg.density || this.lastEnd && t - this.lastEnd < (w.quiet ? 68 : 35) / rate)
            return false;
        const gap = this.lastEnd ? (w.quiet ? 95 : 76) : 32;
        const nearby = cfg.events > 0 && t >= this.probeAfter && (occasion || t - this.lastEnd >= gap / rate);
        if (nearby)
            this.probeAfter = t + 6;
        const group = w.residents;
        for (let i = 0; i < group.length; i++) {
            const a = group[i];
            if (!available(a) || w.reserved(a) || w.cozy.owns(a))
                continue;
            for (let j = i + 1; j < group.length; j++) {
                const b = group[j];
                if (!available(b) || w.reserved(b) || w.cozy.owns(b))
                    continue;
                const d = distance(a, b);
                if (d > (nearby ? 116 : 32))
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
// Three related pictures form an exchange. Both speakers derive the same
// subject without consuming the random numbers used for visits or movement.
const stories = {
    orchard: ['leaf', 'berry', 'heart'],
    picnic: ['berry', 'bite', 'happy'],
    garden: ['sprout', 'flower', 'butterfly'],
    sunshine: ['sun', 'flower', 'happy'],
    forest: ['leaf', 'mushroom', 'spark'],
    shower: ['cloud', 'drop', 'sprout'],
    pond: ['drop', 'wave', 'fish'],
    shore: ['fish', 'wave', 'shell'],
    night: ['moon', 'spark', 'note'],
    lullaby: ['note', 'moon', 'heart'],
    duet: ['note', 'note', 'chord'],
    surprise: ['tracks', 'question', 'happy'],
    race: ['tracks', 'flag', 'happy'],
    present: ['gift', 'berry', 'heart'],
    blossom: ['flower', 'butterfly', 'heart'],
    shade: ['sun', 'tree', 'yawn'],
    harvest: ['tree', 'acorn', 'happy'],
    snowball: ['snow', 'snowman', 'happy'],
    rainbow: ['drop', 'sun', 'rainbow'],
    pearl: ['shell', 'question', 'pearl'],
    chorus: ['wave', 'note', 'chord'],
    wish: ['moon', 'comet', 'spark']
} as const;
export type Topic = keyof typeof stories;
export function isTopic(value: string | null): value is Topic {
    return !!value && Object.hasOwn(stories, value);
}
export type SymbolKind = 'dots' | 'question' | 'surprise' | 'yawn' | typeof stories[Topic][number];
const meadow: Topic[] = ['orchard', 'picnic', 'garden', 'sunshine', 'forest', 'duet', 'surprise', 'race', 'present'];
const lake: Topic[] = ['pond', 'shore', 'pearl', 'chorus', 'garden', 'shower'];
function topicFor(a: Resident, wet = false, env?: World['env'], previous?: Topic): Topic {
    const key = Math.min(a.uid, a.partner!) * 13 + Math.max(a.uid, a.partner!) * 23 + Math.round(a.total * 100);
    let choices = wet ? [...lake] : [...meadow];
    if (env) {
        const { from, to, mix } = env.season.blend;
        const seasonal = ({ spring: 'blossom', summer: 'shade', autumn: 'harvest', winter: 'snowball' } as const)[mix < .5 ? from : to];
        if (!wet) choices.push(seasonal, seasonal, seasonal);
        if (env.current.rain > .35) {
            choices = choices.filter(s => s !== 'sunshine' && s !== 'shade');
            choices.push('shower', 'rainbow', 'rainbow', 'shower');
        }
        if (env.hour >= 20 || env.hour < 5) {
            choices = choices.filter(s => s !== 'sunshine' && s !== 'shade' && s !== 'rainbow');
            choices.push('night', 'lullaby', 'wish', 'night', 'lullaby', 'wish');
        }
    }
    const fresh = choices.filter(s => s !== previous);
    return fresh[key % fresh.length];
}
// Finish the same story even if it starts to rain halfway through.
export function startConversation(w: World, a: Resident, b: Resident, previous?: Topic) {
    if (!meet(a, b, w.fx, w.rng)) return false;
    a.topic = b.topic = topicFor(a, w.nav.isWater(a), w.env, previous);
    return true;
}
export function lineFor(a: Resident, elapsed: number, topic?: Topic): {
    symbol: SymbolKind;
    phase: number;
} | undefined {
    if (a.state !== 'social' || a.partner === undefined)
        return;
    const first = a.uid < a.partner;
    const u = elapsed / a.total;
    const story = stories[topic ?? a.topic ?? topicFor(a, a.depth > 0)];
    if (first && u > .035 && u < .285)
        return { symbol: u < .11 ? 'dots' : story[0], phase: (u - .035) / .25 };
    if (!first && u > .295 && u < .57)
        return { symbol: u >= .41 ? story[1] : a.interaction === 'bow' ? 'question' : 'dots', phase: (u - .295) / .275 };
    if (first && u > .58 && u < .75)
        return { symbol: story[2], phase: (u - .58) / .17 };
    const start = first ? .765 : .79;
    if (u <= start || u >= .98)
        return;
    const symbol = story[2] === 'chord' ? first ? 'note' : 'chord' :
        story[2] === 'yawn' ? 'yawn' : story[2] === 'pearl' || story[2] === 'rainbow' || story[1] === 'comet' ? first ? 'spark' : 'happy' :
        a.interaction === 'play' ? 'heart' :
        a.interaction === 'bow' ? first ? 'happy' : 'heart' : first ? 'note' : 'spark';
    return { symbol, phase: (u - start) / (.98 - start) };
}
