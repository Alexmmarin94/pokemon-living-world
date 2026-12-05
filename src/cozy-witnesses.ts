import { facing, move, setState, type Resident } from './behaviour.js';
import { findSlot, routeTo } from './cozy-sites.js';
import { identities, type Beat } from './signatures.js';
import { clamp, distance, type Point } from './types.js';
import type { World } from './world.js';

export type Stimulus = 'stumble' | 'fruit' | 'call' | 'light' | 'ripple' | 'object' | 'rest' | 'step' | 'weather' | 'petal';
export type Stage = 'candidate' | 'route' | 'arrival' | 'signal' | 'response' | 'consequence' | 'finish' | 'abort';
export type Observation = {
    time: number; episode: number; stage: Stage; family: string; source?: Resident; actor?: Resident;
    kind: string; point: Point; reason?: string; exact?: boolean; specific?: boolean;
};
type Signal = { episode: number; family: string; kind: Stimulus; point: Point; source?: Resident; specific?: boolean };
type Response = Signal & { actor: Resident; since: number; until: number; phase: 'notice' | 'approach' | 'wait';
    next: number; destination?: Point; path: Point[]; reacted: boolean; familiar: boolean };
const receptive = new Set(['walk', 'swim', 'look', 'idle', 'surface', 'rest']);
const audible = new Set<Stimulus>(['call','stumble','weather']);
const range: Record<Stimulus, number> = {
    stumble: 83, fruit: 72, call: 117, light: 111, ripple: 83, object: 69, rest: 62, step: 61,
    weather: 109, petal: 78
};

export function stimulus(beat: Beat): Stimulus | undefined {
    if (beat.pose === 'Trip' || beat.pose === 'Tumble') return 'stumble';
    if (beat.cue === 'eat' || beat.pose === 'Eat') return 'fruit';
    if (beat.effect === 'note' || beat.effect === 'sonar') return 'call';
    if (beat.effect === 'glow' || beat.effect === 'spark') return 'light';
    if (beat.effect === 'ripple' || beat.cue === 'dip' || beat.cue === 'surface') return 'ripple';
    if (beat.cue === 'object' || beat.pose === 'RearUp' || beat.pose === 'Special0') return 'object';
    if (beat.cue === 'rest' || beat.cue === 'sleep') return 'rest';
    if (beat.cue === 'step' || beat.cue === 'dance' || beat.pose) return 'step';
}

function projected(a: Resident) {
    return { x: a.x, y: a.y - a.altitude - a.species.size * .42 };
}

function perceives(w: World, a: Resident, s: Signal) {
    const bird = a.flight && (a.state === 'perch' || ['light','call','ripple','petal'].includes(s.kind));
    const leavingCover = s.kind === 'weather' && a.state === 'shelter' && w.env.current.rain < .25;
    if (a === s.source || a.berry !== undefined || !(bird || leavingCover || receptive.has(a.state)) ||
        a.depth > .55 || a.visitLeft < (bird ? 2.8 : 9) || a.shelterAlpha !== undefined && a.shelterAlpha < .5) return false;
    const here = projected(a);
    const there = s.source?.flight ? projected(s.source) : s.point;
    const d = distance(here, there);
    if (d > range[s.kind] || d < 3) return false;
    const sound = audible.has(s.kind);
    const angle = a.dir * Math.PI / 4;
    const facingDot = Math.sin(angle) * (there.x - here.x) + Math.cos(angle) * (there.y - here.y);
    if (!sound && s.kind !== 'light' && d > 45 && facingDot < -.55 * d) return false;
    if (sound && d < 52) return true;
    const steps = Math.ceil(d / 5);
    for (let i = 1; i < steps; i++) {
        const f = i / steps;
        const p = { x: a.x + (there.x - a.x) * f, y: a.y + (s.point.y - a.y) * f };
        const index = w.nav.index(p);
        if (!w.nav.can(index, 'amphibious') && !w.nav.isWater(p)) return false;
    }
    return true;
}

export class Witnesses {
    readonly active = new Map<number, Response>();
    private readonly nextActor = new Map<number, number>();
    private nextSignal = 0;
    private choose(w: World, s: Signal) {
        const prefer = s.kind === 'ripple' ? 'G-17' : s.kind === 'fruit' ? 'G-02' :
            s.kind === 'light' ? 'G-08' : s.kind === 'call' ? 'G-13' : s.kind === 'rest' ? 'G-05' : 'G-01';
        let best: Resident | undefined, score = -Infinity;
        for (const a of w.residents) {
            if (w.cozy.owns(a) || (this.nextActor.get(a.uid) ?? 0) > w.time || !perceives(w, a, s)) continue;
            const familiar = !!s.source && w.neighbors.familiar(a, s.source);
            const affinity = (familiar ? 22 : 0) + (identities[a.species.id]?.includes(prefer) ? 13 : 0);
            const suitability = affinity + a.species.social * 14 - distance(a, s.point);
            if (suitability > score) { best = a; score = suitability; }
        }
        return best;
    }
    offer(w: World, s: Signal) {
        if (w.cfg.events <= 0 || w.cfg.density <= 0 || w.specials.busy || w.time < this.nextSignal || this.active.size >= 2)
            return;
        const actor = this.choose(w, s);
        if (!actor) return;
        const destination = actor.path.at(-1);
        const response: Response = { ...s, actor, destination: destination && { ...destination }, path: [],
            since: w.time, until: w.time + 14, phase: 'notice', next: w.time + .6 + (actor.uid % 6) * .17,
            reacted: false, familiar: !!s.source && w.neighbors.familiar(actor, s.source) };
        this.active.set(actor.uid, response);
        this.nextSignal = w.time + (w.cfg.preset === 'ultra-chill' ? 16 : 9);
        this.trace(w, response, 'candidate');
        return true;
    }
    private trace(w: World, r: Response, stage: Stage, reason?: string) {
        w.cozy.observe?.({ time: w.time, episode: r.episode, stage, family: r.family, source: r.source,
            actor: r.actor, kind: r.kind, specific: r.specific, point: { ...r.point }, reason, exact: false });
    }
    private release(w: World, r: Response, reason?: string) {
        const a = r.actor;
        this.active.delete(a.uid);
        this.nextActor.set(a.uid, w.time + (r.reacted ? 32 : 4));
        if (!a.flight && r.phase !== 'notice' && !['hide', 'depart', 'arrive'].includes(a.state)) {
            a.path = [];
            if (r.destination && a.visitLeft > 2 && !w.specials.busy) {
                const route = routeTo(w, a, r.destination, a.mode, 35);
                if (route) a.path = route;
            }
            setState(a, a.path.length ? w.nav.isWater(a) ? 'swim' : 'walk' : w.nav.isWater(a) ? 'surface' : 'idle', 2);
        }
        this.trace(w, r, reason ? 'abort' : 'finish', reason);
    }
    step(w: World) {
        for (const r of this.active.values()) {
            const a = r.actor;
            if (w.specials.busy || !w.cfg.events || !w.cfg.density || !w.residents.includes(a) ||
                ['depart','hide','social','approach'].includes(a.state) || a.visitLeft <= 1 ||
                r.phase === 'notice' && r.source && !w.residents.includes(r.source)) this.release(w, r, 'interrupted');
            else if (w.time >= r.until) this.release(w, r);
        }
        for (const [id, t] of this.nextActor) if (t <= w.time || !w.residents.some(a => a.uid === id)) this.nextActor.delete(id);
    }
    air(w: World, a: Resident) {
        const r = this.active.get(a.uid);
        if (!a.flight || !r) return false;
        if (r.phase === 'notice') {
            if (w.time < r.next) return false;
            if (!perceives(w,a,r)) { this.release(w,r,'passed'); return false; }
            r.phase = 'wait';
            r.next = w.time;
            r.until = w.time + Math.min(a.visitLeft-.25, 4.5);
        }
        // The flight plan still supplies altitude, forward motion and exit. A
        // short glance on a branch or a shallow arc is the entire interruption.
        const before = a.dir;
        if (a.state === 'perch') facing(a,r.point);
        else {
            const u = clamp((w.time-r.next)/(r.until-r.next),0,1);
            a.y += Math.sign(r.point.y-a.y+a.altitude) * 6 * Math.sin(Math.PI*u);
        }
        if (!r.reacted && (a.dir !== before || a.state === 'fly' && w.time-r.next > .35)) {
            r.reacted = true;
            this.trace(w,r,'response');
            this.trace(w,r,'consequence');
        }
        return true;
    }
    control(w: World, a: Resident, dt: number) {
        const r = this.active.get(a.uid);
        if (!r) return false;
        if (r.phase === 'notice' && w.time < r.next) return false;
        const wet = w.nav.isWater(a), mode = wet ? 'water' : 'land';
        if (r.phase === 'notice') {
            if (!perceives(w, a, r)) { this.release(w, r, 'lost-sight'); return false; }
            const prior = a.state, dir = a.dir, walking = a.path.length > 0;
            a.path = [];
            facing(a, r.point);
            setState(a, wet ? 'surface' : 'look', 2);
            r.reacted = walking || a.dir !== dir || prior !== a.state;
            if (r.reacted) {
                if (r.kind === 'stumble') w.cozy.startled(w, a);
                this.trace(w, r, 'response');
            }
            r.phase = 'approach';
            r.next = w.time + 1.4;
        } else if (r.phase === 'approach' && w.time >= r.next) {
            const d = distance(a, r.point);
            const space = Math.max(19, (a.species.size + (r.source?.species.size ?? 12)) * .51);
            const moveToward = d > space + 6 && (r.familiar || !['light','call'].includes(r.kind));
            if (moveToward) {
                const portion = Math.min(1 - space / d, 29 / d);
                const anchor = { x: a.x + (r.point.x - a.x) * portion, y: a.y + (r.point.y - a.y) * portion };
                const used = w.residents.filter(b => b !== a && !b.flight);
                const next = findSlot(w, a, anchor, mode, used, 5, Math.max(14, a.species.size * .7));
                if (next && distance(next.goal, a) <= 43 && distance(next.goal, r.point) >= space - 4)
                    r.path = next.path;
            }
            const long = r.familiar || ['fruit','rest','weather','petal'].includes(r.kind);
            r.phase = 'wait';
            r.until = w.time + Math.min(a.visitLeft - 1, long ? 31 + (a.uid % 12) : 5 + a.uid % 5);
            if (r.path.length) { this.trace(w, r, 'route'); r.reacted = true; }
            a.path = r.path;
            r.next = w.time;
        }
        if (r.phase === 'wait') {
            if (r.path.length) {
                a.path = r.path;
                setState(a, wet ? 'swim' : 'walk', 5);
                move(a, dt, a.species.speed * w.cfg.speed);
            } else if (w.time >= r.next) {
                facing(a, r.source && w.residents.includes(r.source) && distance(a, r.source) < 70 ? r.source : r.point);
                const rest = r.kind === 'rest' || r.kind === 'weather' || r.familiar;
                setState(a, wet ? 'surface' : rest ? 'rest' : 'look', Math.max(2, r.until - w.time));
                {
                    this.trace(w, r, 'arrival');
                    if (r.reacted) {
                        this.trace(w, r, 'consequence');
                        if (r.source && w.residents.includes(r.source) && distance(a, r.source) < 53)
                            w.neighbors.remember(w, r.source, a);
                    }
                }
                r.next = Infinity;
            }
        }
        a.visitLeft -= dt;
        a.depth += clamp((wet ? .21 : 0) - a.depth, -dt * .5, dt * .38);
        return true;
    }
}
