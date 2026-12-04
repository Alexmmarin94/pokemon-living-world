import { facing, move, setState, visitTree, type Resident } from './behaviour.js';
import { habits, profiles, type Action, type Choreography } from './cozy-profiles.js';
import { blossom, findSlot, fireSpot, hollows, lake, moonBank, routeTo, shore, siteFor } from './cozy-sites.js';
import type { EffectKind } from './events.js';
import { Random } from './random.js';
import { clamp, distance, type Point, type Travel, type Weather } from './types.js';
import { applyBeat, community, fits, keepsake, nextStep, sceneProgram, sid, signatureOptions, type Keepsake, type Program } from './signature-phases.js';
import { groups, identities, leadMoments, moments, signatureId, type GroupId, type MomentId } from './signatures.js';
import type { World } from './world.js';

export type OccasionId = 'C-E01' | 'C-E02' | 'C-E03' | 'C-E04' | 'C-E05' | 'C-E06';
export type Gift = Point & { id: number; kind: number; left: number; owner?: number; carrying?: boolean; };
export type CozyState = { next: number; random: number; cooldown: Partial<Record<OccasionId, number>>; gifts: Gift[]; };
type Solo = { a: Resident; action: Action; path: Point[]; left: number; goal: Point; stage: number;
    tree?: number; gift?: Gift; program?: Program; object?: Keepsake };
type Participant = { a: Resident; path: Point[]; goal: Point; tree?: number; offset?: Point };
export type Scene = { players: Participant[]; style: Choreography; id: string; seconds: number;
    age: number; approaching: number; cue: number; origin: Point; farewell: boolean; gift?: Gift; program?: Program; object?: Keepsake; };
export type AtmosphereEvent = { id: OccasionId; age: number; duration: number; origin: Point; seed: number; fire?: { kindled: number; warmth: number; fade: number; hold: number; guestCheck: number }; };
const nativeSit = [4,25,37,133,155,179,255,390,393,403,427,653,744];
const priorityMoments: Readonly<Partial<Record<string, MomentId>>> = {
    'C-P01': 'P-03', 'C-P02': 'P-02', 'C-P03': 'P-15', 'C-P04': 'P-08', 'C-P05': 'P-07',
    'C-P06': 'P-28', 'C-P07': 'P-11', 'C-P08': 'P-10', 'C-P12': 'P-18', 'C-P14': 'P-09'
};
const sharedHabits: readonly GroupId[] = ['G-01','G-03','G-04','G-05','G-06','G-08','G-09','G-10',
    'G-11','G-12','G-13','G-14','G-15','G-16','G-17','G-18','G-19','G-20','G-21','G-22'];
const waterHabits = new Set<GroupId>(['G-14','G-15','G-16','G-17','G-18','G-19']);
const eventIds: OccasionId[] = ['C-E01', 'C-E02', 'C-E03', 'C-E04', 'C-E05', 'C-E06'];
const fires = [4, 37, 136, 155, 255, 390, 653];
const collectors = [25, 263, 300, 417, 446, 650, 827];
const incompatible = ['arrive', 'depart', 'hide', 'eat', 'approach', 'social', 'leap', 'submerge'];
const timeByStyle: Partial<Record<Choreography, number>> = {
    nap: 37, moon: 32, sun: 24, fire: 24, float: 23, dance: 17, fireflies: 21, lullaby: 19,
    school: 20, rays: 22, lotus: 18, wood: 17, cheer: 13, affection: 23
};
const cues: Record<Choreography, EffectKind> = {
    fire: 'glow', sun: 'admire', nap: 'yawn', gift: 'heart', object: 'question', signals: 'glow',
    dance: 'admire', lullaby: 'note', affection: 'heart', cheer: 'glow', wood: 'leaf', frost: 'snow',
    greet: 'heart', flowers: 'leaf', sentry: 'question', moon: 'admire', ripples: 'ripple',
    float: 'ripple', lotus: 'ripple', chorus: 'note', shore: 'question', rhythm: 'note',
    school: 'ripple', rays: 'ripple', wake: 'ripple', air: 'farewell', fireflies: 'glow'
};
const migratingStyles = ['school', 'rays', 'wake', 'lotus', 'ripples', 'affection', 'greet', 'wood'];
const pauseByAction: Partial<Record<Action, number>> = {
    sleep: 31, roots: 20, sun: 17, hollow: 17, float: 12, moon: 16, dive: 6, wade: 6, glide: 5, dance: 12
};
const effectsByAction: Partial<Record<Action, EffectKind>> = {
    warm: 'glow', signal: 'glow', frost: 'snow', skip: 'admire', dust: 'rustle',
    greet: 'heart', dance: 'admire', moon: 'admire', sing: 'note', flowers: 'leaf',
    twig: 'question', bank: 'ripple', dive: 'ripple', wade: 'ripple', glide: 'ripple'
};
export function cleanCozy(raw: unknown): CozyState | undefined {
    if (!raw || typeof raw !== 'object') return;
    const s = raw as CozyState;
    if (!Number.isFinite(s.next) || !Number.isSafeInteger(s.random)) return;
    const cooldown: CozyState['cooldown'] = {};
    for (const id of eventIds) {
        const n = s.cooldown?.[id];
        if (Number.isFinite(n)) cooldown[id] = clamp(n!, 0, 7200);
    }
    const gifts: Gift[] = [];
    if (Array.isArray(s.gifts)) {
        for (const g of s.gifts.slice(0, 2)) {
            if (g && [g.x, g.y, g.left].every(Number.isFinite) && g.x >= 0 && g.x < 512 &&
                g.y >= 0 && g.y < 300 && g.left > 0 && Number.isInteger(g.kind) && g.kind >= 0 && g.kind < 4)
                gifts.push({ id: gifts.length + 1, x: g.x, y: g.y, kind: g.kind, left: Math.min(180, g.left) });
        }
    }
    return { next: clamp(s.next, 0, 1800), random: s.random >>> 0, cooldown, gifts };
}
const airEffects: Partial<Record<Action, EffectKind>> = {
    airglow: 'glow', airnote: 'note', airheart: 'heart', hover: 'leaf', perch: 'leaf',
    coast: 'leaf', lamplight: 'glow', skim: 'ripple'
};
const visible = (a: Resident) => a.x >= 14 && a.x <= 498 && a.y >= 17 && a.y < 284 && a.depth < .56;
const airborne = (a: Resident) => !!a.flight && a.state !== 'perch';
const flightRemaining = (a: Resident) => a.flight ? a.flight.first + a.flight.pause + a.flight.last - a.age : Infinity;

export class CozyScenes {
    readonly rng: Random;
    readonly gifts: Gift[];
    readonly cooldown: CozyState['cooldown'];
    readonly solos = new Map<number, Solo>();
    private readonly nextActor = new Map<number, number>();
    private readonly nextPair = new Map<number, number>();
    private readonly airCue = new Map<number, number>();
    private next: number;
    private microAt = 18;
    private socialAt = 48;
    private readonly recent = new Map<string, number>();
    private readonly castHistory = new Map<string, number>();
    private readonly airPrograms = new Map<number, Program>();
    private scan = 0;
    private uid: number;
    private rainEnded = -Infinity;
    scene?: Scene;
    event?: AtmosphereEvent;
    readonly completed = new Set<string>();
    constructor(seed: number, saved?: CozyState) {
        this.rng = new Random((seed ^ 0xe10c239d) >>> 0);
        this.gifts = saved?.gifts ?? [];
        this.uid = this.gifts.length + 1;
        this.cooldown = saved?.cooldown ?? {};
        this.next = saved?.next ?? this.rng.between(500, 780);
        if (saved) this.rng.state = saved.random;
    }
    get busy() { return !!(this.scene || this.event); }
    get objects() { return [this.scene?.object, ...Array.from(this.solos.values(), job => job.object)].filter(p => p !== undefined); }
    owns(a: Resident) { return this.solos.has(a.uid) || !!this.scene?.players.some(p => p.a === a); }
    snapshot(w: World): CozyState {
        const gifts = this.gifts.map(({ id, kind, x, y, left }) => ({ id, kind, x, y, left }));
        const cooldown: CozyState['cooldown'] = {};
        for (const id of eventIds) {
            if (this.cooldown[id]) cooldown[id] = Math.max(0, this.cooldown[id]! - w.time);
        }
        return { next: this.next, random: this.rng.state, cooldown, gifts };
    }
    private eligible(a: Resident, w: World, pair = false) {
        return visible(a) && !incompatible.includes(a.state) && a.berry === undefined && !this.owns(a) &&
            (a.flight ? flightRemaining(a) > 3 : a.visitLeft > (pair ? 21 : 18)) &&
            (this.nextPair.get(a.uid) ?? 0) <= w.time;
    }
    private marker(w: World, a: Resident, fx: EffectKind) {
        const point = fx === 'ripple' ? a : ['glow', 'leaf', 'snow', 'rustle'].includes(fx) ?
            { x: a.x + (a.dir > 0 && a.dir < 4 ? -1 : 1) * a.species.size * .26, y: a.y - a.altitude - a.species.size * .44 } :
            { x: a.x, y: a.y - a.altitude - a.species.size - 4 };
        if (fx === 'ripple' && !w.nav.isWater(point)) {
            w.fx.add('admire', { x: a.x, y: a.y - a.species.size - 4 }, 1.4);
            return;
        }
        w.fx.add(fx, point, fx === 'glow' ? 2.4 : 1.8, .8, a.shiny ? 1 : 0);
    }
    private endSolo(w: World, job: Solo, completed = false) {
        const { a, action, gift } = job;
        this.solos.delete(a.uid);
        if (gift && gift.owner === a.uid) {
            gift.owner = undefined;
            gift.carrying = false;
        }
        a.shelterAlpha = undefined;
        a.dance = false;
        a.gesture = undefined;
        if (!['depart', 'hide'].includes(a.state)) {
            a.path = [];
            a.berry = undefined;
            setState(a, w.nav.isWater(a) && a.depth > .5 ? 'surface' : 'idle', 1.75);
        }
        this.nextActor.set(a.uid, w.time + this.rng.between(24, 58));
        if (completed) {
            if (job.program) {
                this.completed.add(signatureId(a.species.id));
                this.completed.add(job.program.id);
            }
            const profile = profiles[a.species.id];
            const index = profile?.[0] === action ? 'a' : 'b';
            if (profile?.slice(0, 2).includes(action)) this.completed.add('B' + String(a.species.id).padStart(4, '0') + index);
        }
    }
    releaseSolos(w: World) {
        for (const job of this.solos.values()) this.endSolo(w, job);
    }
    private trees(w: World, a: Point) {
        return w.map.berries.map(([x, y], i) => ({ i, d: distance(a, { x, y }) }))
            .filter(({ i, d }) => d < 135 && w.env.orchard.ready(i) && !w.residents.some(b => b.berry === i))
            .sort((a, b) => a.d - b.d).map(({ i }) => i);
    }
    startSignature(w: World, a: Resident, id?: string) {
        if (a.flight) {
            if (!visible(a) || this.airPrograms.has(a.uid)) return false;
            const key = (leadMoments.get(a.species.id) ?? []).find(k => (!id || id === k) && fits(w, k, a));
            if (id?.startsWith('P-') && !key) return false;
            const profile = profiles[a.species.id];
            const action = profile?.[1];
            const effect = action && airEffects[action];
            const perched = a.state === 'perch' && identities[a.species.id]?.includes('G-13');
            const beats = key ? moments[key].solo : perched ? [{ at: 0, effect: 'note' as const },
                { at: 1.65, effect: 'note' as const }] : effect ? [{ at: 0, effect }] : [];
            if (!beats.length || flightRemaining(a) < 3.5) return false;
            const length = Math.min(flightRemaining(a) - .25, key ? Math.min(9, moments[key].length) : 3.5);
            const program = sid(key ?? identities[a.species.id]?.[0] ?? 'G-11', beats.filter(b => b.at < length), length);
            this.airPrograms.set(a.uid, program);
            return true;
        }
        for (const { action, program } of signatureOptions(w, a)) {
            if (id && program.id !== id) continue;
            if (this.startSolo(w, a, action, program)) return true;
        }
        return false;
    }
    startSolo(w: World, a: Resident, action: Action, program?: Program) {
        if (a.flight || !this.eligible(a, w) || this.solos.size >= 2) return false;
        const wet = w.nav.isWater(a);
        if (action === 'flowers' && !w.map.flowers.some((_, i) => blossom(w, i) === 'open')) return false;
        if ((action === 'dance' && !w.env.fullMoon) || action === 'frost' && w.env.season.blend.from !== 'winter' ||
            action === 'hollow' && a.species.size > 29) return false;
        let mode: Travel = wet ? 'water' : 'land';
        if (action === 'wade' && a.mode === 'amphibious' || action === 'bank' && wet && a.mode === 'amphibious')
            mode = 'amphibious';
        if (['glide', 'shoal', 'float', 'dive'].includes(action) && !wet) {
            if (a.mode !== 'amphibious') return false;
            mode = 'amphibious';
        }
        let anchor = siteFor(w, a, action);
        if (program?.id === 'P-04') {
            anchor = w.map.berries.map(([x, y]) => ({ x: x + 7, y: y + 12 }))
                .sort((p, q) => distance(a, p) - distance(a, q))[0] ?? anchor;
        }
        if (program?.id === 'P-12' || program?.id === 'P-11' || a.species.id === 186 && program?.id === 'P-10')
            anchor = w.nav.nearest(shore, 'land');
        if (program?.id === 'P-20' && mode === 'amphibious')
            anchor = a;
        if (program?.id === 'P-31')
            anchor = { x: 398, y: w.nav.lakeSouthLimit - 4 };
        if (mode === 'amphibious' && ['glide', 'shoal', 'float', 'dive'].includes(action))
            anchor = w.nav.nearest(a.species.id === 270 ? { x: 355, y: 169 } : a, 'water');
        if (action === 'glide' || action === 'drift' || action === 'stroll' || action === 'zigzag' || action === 'circle') {
            anchor = w.nav.near(anchor, mode, this.rng, mode === 'water' ? 36 : 24);
        }
        const occupied = w.residents.filter(b => b !== a && !airborne(b));
        let slot = findSlot(w, a, anchor, mode, occupied, 15);
        if (slot && ['P-12','P-11'].includes(program?.id ?? '') && w.nav.isWater(slot.goal)) return false;
        if (slot && program?.id === 'P-20' && !w.nav.isWater(slot.goal)) return false;
        if (!slot && ['roots', 'sun', 'bank', 'moon', 'sleep'].includes(action))
            slot = findSlot(w, a, a, mode, occupied);
        const job: Solo = { a, action, path: slot?.path ?? [], goal: slot?.goal ?? a, left: program?.length ?? pauseByAction[action] ?? 8, stage: 0, program };
        if (action === 'forage' || action === 'gift') {
            if (wet) return false;
            const drop = action === 'gift' && this.gifts.find(g => !g.owner && !g.carrying && distance(g, a) < 110);
            if (drop) {
                const path = routeTo(w, a, drop, 'land', 17);
                if (!path) return false;
                drop.owner = a.uid;
                job.path = path;
                job.goal = drop;
                job.gift = drop;
                job.stage = program?.id === 'P-01' ? 1 : 3;
            } else {
                if (action === 'gift' && (this.gifts.length >= 2 || [...this.solos.values()].some(p => p.action === 'gift')))
                    return false;
                const i = this.trees(w, a).find(i => visitTree(a, i, w.nav));
                if (i === undefined) return false;
                if (action === 'forage' && !program) {
                    this.nextActor.set(a.uid, w.time + 50);
                    this.completed.add('B' + String(a.species.id).padStart(4, '0') + (profiles[a.species.id]?.[0] === 'forage' ? 'a' : 'b'));
                    return true;
                }
                job.tree = i;
                job.path = a.path;
            }
        } else if (!slot) return false;
        if (action === 'zigzag' || action === 'circle') {
            for (let i = 0; i < 2; i++) {
                const next = w.nav.near(job.goal, mode, this.rng, 18);
                const leg = w.nav.route(job.goal, next, mode);
                if (leg.length <= 4) {
                    job.path.push(...leg);
                    job.goal = leg.at(-1) ?? job.goal;
                }
            }
        }
        a.path = job.path;
        this.solos.set(a.uid, job);
        return true;
    }
    ordinaryBite(w: World, a: Resident) {
        const id = a.species.id;
        if (![25, 653].includes(id) || w.cfg.events <= 0 || w.cfg.density <= 0 || w.specials.busy || this.busy ||
            this.solos.size + this.airPrograms.size > 1 || (this.nextActor.get(a.uid) ?? 0) > w.time) return;
        this.nextActor.set(a.uid, w.time + 60);
        a.gesture = { key: 'Eat', started: a.age, duration: 2.3 };
        if (id === 25 && w.env.current.rain < .25) {
            const side = a.dir > 0 && a.dir < 4 ? 1 : -1;
            w.fx.add('spark', { x: a.x + side * 6, y: a.y - 7 }, 1.4);
        }
    }
    private snack(a: Resident, kind: number) {
        a.snack = { tree: a.berry ?? 0, slot: 0, kind };
        setState(a, 'eat', 2.4);
    }
    private removeGift(gift?: Gift) {
        const i = gift ? this.gifts.indexOf(gift) : -1;
        if (i < 0) return undefined;
        return this.gifts.splice(i, 1)[0].kind;
    }
    private advanceProgram(w: World, program: Program, dt: number,
                           apply: (beat: Program['beats'][number], index: number) => void) {
        program.elapsed += dt;
        while (program.cursor < program.beats.length && program.beats[program.cursor].at <= program.elapsed) {
            const index = program.cursor++;
            apply(program.beats[index], index);
        }
    }
    private soloPose(w: World, job: Solo, dt: number) {
        const { a, action } = job;
        const wet = w.nav.isWater(a);
        if (job.stage === 0 || job.stage === 3) {
            const fx = !job.program && effectsByAction[action];
            if (fx) this.marker(w, a, fx);
            if (job.stage === 3 && this.gifts.includes(job.gift!)) {
                const gift = job.gift!;
                this.gifts.splice(this.gifts.indexOf(gift), 1);
                a.snack = { tree: 0, slot: 0, kind: gift.kind };
                job.left = 2.4;
                setState(a, 'eat', job.left);
                this.marker(w, a, 'heart');
            } else if (action === 'forage') {
                const snack = job.tree === undefined ? undefined : w.env.orchard.pick(job.tree);
                a.berry = undefined;
                if (!snack) return this.endSolo(w, job);
                this.snack(a, snack.kind);
            } else if (action === 'gift' && job.stage !== 3) {
                const snack = job.tree === undefined ? undefined : w.env.orchard.pick(job.tree);
                a.berry = undefined;
                if (!snack) return this.endSolo(w, job);
                const root = siteFor(w, a, 'roots');
                const target = findSlot(w, a, distance(a, root) < 75 ? root : { x: a.x + 18, y: a.y + 22 }, 'land', [], 11);
                job.gift = { id: this.uid++, kind: snack.kind, x: w.nav.nearest(a, 'land').x,
                    y: w.nav.nearest(a, 'land').y, left: 180, owner: a.uid, carrying: true };
                this.gifts.push(job.gift);
                job.path = target?.path ?? [];
                a.path = job.path;
                job.stage = 4;
                return;
            } else if (action === 'dive' && wet) {
                setState(a, 'submerge', job.left);
            } else {
                a.dance = action === 'dance' && a.species.id === 35;
                const sleep = ['sleep', 'sun', 'roots', 'hollow'].includes(action);
                setState(a, wet ? 'surface' : sleep && !job.program ? 'sleep' : 'look', job.left);
                if (action === 'moon' || action === 'bank') facing(a, lake);
            }
            job.stage = 1;
        }
        if (job.stage === 4) {
            if (job.gift) {
                job.gift.x = a.x;
                job.gift.y = a.y;
                job.gift.carrying = false;
                job.gift.owner = job.program?.id === 'P-01' ? a.uid : undefined;
            }
            if (!job.program) this.marker(w, a, 'heart');
            job.left = job.program?.length ?? 3;
            setState(a, 'look', job.left);
            job.stage = 1;
        }
        if (job.program) {
            this.advanceProgram(w, job.program, dt, (beat, index) => {
                if (beat.cue === 'eat') {
                    const kind = this.removeGift(job.gift);
                    if (kind === undefined) return;
                    this.snack(a, kind);
                }
                applyBeat(w, a, beat);
                if (beat.cue === 'object') job.object = keepsake(w, a, index, a.species.id === 501 ? 'pebble' : 'twig', job.object);
                if (beat.cue === 'step') {
                    const used = w.residents.filter(b => b !== a && !airborne(b));
                    const anchor = job.program?.id === 'P-31' ? { x: 398, y: index ? w.nav.lakeSouthLimit - 4 : 216 } : undefined;
                    const next = nextStep(w, a, used, index, anchor);
                    if (next) job.path = next.path;
                }
            });
        }
        if (action === 'hollow') {
            const atHollow = distance(a, siteFor(w, a, 'hollow')) < 12;
            if (atHollow) a.shelterAlpha = 1 - .92 * Math.min(1, (17 - job.left) * .65, job.left * .65);
        }
        job.left -= dt;
        a.timeLeft = job.left;
        if (job.left <= 0) this.endSolo(w, job, true);
    }
    private travel(w: World, a: Resident, path: Point[], dt: number, pace: number) {
        a.path = path;
        if (path.length) {
            setState(a, w.nav.isWater(a) ? 'swim' : 'walk', 10);
            move(a, dt, pace);
        }
        const depth = w.nav.isWater(a) ? a.state === 'submerge' ? a.species.id === 134 ? .72 : .94 : .21 : 0;
        a.depth += clamp(depth - a.depth, -dt * .5, dt * .38);
    }
    control(w: World, a: Resident, dt: number) {
        if (a.flight) return false;
        const solo = this.solos.get(a.uid);
        const player = this.scene?.players.find(p => p.a === a);
        if (!solo && !player) return false;
        a.visitLeft -= dt;
        const path = solo?.path ?? player!.path;
        const pace = clamp(w.cfg.speed, .63, 1.3) * (solo?.action === 'drift' ? .73 : 1);
        this.travel(w, a, path, dt, (a.species.speed + (player ? 4 : 1)) * pace);
        if ((!solo || solo.program) && a.state === 'eat') {
            a.timeLeft -= dt;
            if (a.timeLeft <= 0) setState(a, 'look', 3);
        }
        if (solo) {
            if (solo.gift?.carrying) {
                solo.gift.x = a.x;
                solo.gift.y = a.y;
            }
            if (!path.length) this.soloPose(w, solo, dt);
        }
        return true;
    }
    startMoment(w: World, actors: Resident[], id: MomentId) {
        const a = actors[0];
        const moment = moments[id];
        if (!a || !moment.leads.includes(a.species.id) || !fits(w, id, a)) return false;
        let anchor = ['P-11','P-12','P-20'].includes(id) ? shore : undefined;
        if (id === 'P-01') {
            const tree = this.trees(w, a)[0];
            if (tree === undefined || this.gifts.length >= 2) return false;
            const [x, y] = w.map.berries[tree];
            if (distance(a, { x, y }) > 72) return false;
            anchor = { x: x + 5, y: y + 10 };
        }
        return this.startPair(w, actors, moment.style, id, anchor);
    }
    startPair(w: World, actors: Resident[], style: Choreography, id: string, anchor?: Point) {
        if (this.scene || actors.length < 1 || actors.some(a => !this.eligible(a, w, true))) return false;
        if ((style === 'dance' && !w.env.fullMoon) || (style === 'fireflies' && !(w.env.hour >= 18 || w.env.hour < 6))) return false;
        const key = priorityMoments[id] ?? id;
        const special = community[key as GroupId];
        const beats = special ?? (key === 'G-13' ? [{ at: 0, effect: 'note' as const }, { at: 2, effect: 'note' as const },
            { at: 4, role: 1, face: 'partner' as const }] : undefined);
        const seconds = beats ? (key === 'G-25' ? 32 : key === 'G-13' ? 9 : 20) : timeByStyle[style] ?? 15;
        const program = beats ? sid(id, beats, seconds) : sceneProgram(key, style, seconds);
        const airLimit = Math.min(...actors.map(flightRemaining)) - (actors.every(a => a.flight) ? .75 : 3.5);
        if (program && Number.isFinite(airLimit)) {
            if (airLimit < (program.beats.at(-1)?.at ?? 0) + 1.5) return false;
            program.length = Math.min(program.length, airLimit);
        }
        const aquatic = actors.some(a => w.nav.isWater(a) && !airborne(a));
        const dry = actors.some(a => !w.nav.isWater(a) && !airborne(a));
        const origin = anchor ?? (aquatic && dry ? shore : style === 'moon' || style === 'dance' ? moonBank :
            { x: actors.reduce((n, a) => n + a.x, 0) / actors.length, y: actors.reduce((n, a) => n + a.y, 0) / actors.length });
        const players: Participant[] = [];
        const strangers = w.residents.filter(a => !actors.includes(a) && !airborne(a));
        for (const a of actors) {
            if (a.flight) {
                if (distance(a, origin) > 125) return false;
                const leader = players[0]?.a;
                const sameDirection = leader?.flight && Math.sign(leader.flight.to.x - leader.flight.from.x) ===
                    Math.sign(a.flight!.to.x - a.flight!.from.x);
                const offset = sameDirection ? { x: clamp(leader.x + (leader.dir >= 5 ? 26 : -26) - a.x, -12, 12),
                    y: clamp(leader.y + 13 - a.y, -9, 9) } : undefined;
                players.push({ a, path: [], goal: a, offset });
                continue;
            }
            const wet = w.nav.isWater(a);
            const mode = wet ? 'water' : 'land';
            const buffer = ['rays', 'wake'].includes(style) ? 27 : 15;
            const other = [...strangers, ...actors.filter(b => b !== a && !airborne(b)), ...players.map(p => p.goal)];
            if (style === 'fire') {
                const remaining = nativeSit.includes(a.species.id);
                const offsets = remaining ? [[-12,19],[12,19],[-21,12],[22,9],[0,-23]] : [[-21,8],[21,9],[-12,19],[12,19],[0,-23]];
                const spots = offsets.map(([x, y]) => w.nav.nearest({ x: origin.x + x, y: origin.y + y }, 'land'));
                const goal = spots.find(p => distance(p, origin) >= 16 && distance(p, origin) <= 29 &&
                    ![...strangers, ...players.map(p => p.goal)].some(b => distance(p, b) < 14) &&
                    routeTo(w, a, p, 'land', 13)?.every(q => distance(q, origin) >= 10));
                const path = goal && routeTo(w, a, goal, 'land', 13);
                if (!goal || !path) return false;
                players.push({ a, goal, path });
                continue;
            }
            if (key === 'G-24') {
                const claimed = players.map(p => p.tree);
                const tree = this.trees(w, a).find(i => !claimed.includes(i) &&
                    Math.hypot(w.map.berries[i][0] - origin.x, w.map.berries[i][1] - origin.y) < 60);
                if (tree === undefined) return false;
                const [x, y] = w.map.berries[tree];
                const slot = findSlot(w, a, { x: x + 7, y: y + 9 }, 'land', other, 11, 12);
                if (!slot || distance(slot.goal, { x, y }) > 25) return false;
                players.push({ a, ...slot, tree });
                continue;
            }
            const around = aquatic && dry ? wet ? { x: origin.x + 21, y: origin.y + 4 } : { x: origin.x - 12, y: origin.y + 10 } : origin;
            const slot = findSlot(w, a, around, mode, other, 11, buffer) ??
                (distance(a, origin) < 64 ? findSlot(w, a, a, mode, other, 6, buffer) : undefined);
            if (!slot) return false;
            players.push({ a, ...slot });
        }
        for (const { a, path, tree } of players) {
            if (!a.flight) {
                a.path = path;
                a.partner = undefined;
                a.snack = undefined;
                a.berry = tree;
                setState(a, path.length ? 'walk' : 'look', 12);
            }
        }
        this.scene = { players, style, id, seconds: program?.length ?? seconds, age: 0,
            approaching: 0, cue: -1, origin, farewell: false, program };
        return true;
    }
    private releasePair(w: World, scene: Scene, completed: boolean) {
        for (const { a } of scene.players) {
            a.gesture = undefined;
            a.berry = undefined;
            if (!a.flight && !['hide', 'depart'].includes(a.state)) {
                a.path = [];
                a.dance = false;
                if (completed && scene.farewell && a.visitLeft < 5) a.visitLeft = Math.min(a.visitLeft, 1.5);
                setState(a, w.nav.isWater(a) ? 'surface' : 'idle', 2);
            }
            this.nextPair.set(a.uid, w.time + this.rng.between(90, 180));
        }
        if (scene.gift) scene.gift.owner = undefined;
        if (completed) {
            this.completed.add(scene.id);
            if (scene.program && scene.program.id !== scene.id) this.completed.add(scene.program.id);
        }
        this.scene = undefined;
    }
    private procession(w: World, scene: Scene, far: number) {
        const walkers = scene.players.filter(p => !p.a.flight);
        const sign = scene.cue % 2 ? -1 : 1;
        for (const axis of ['x', 'y'] as const) {
            const routes = walkers.map(p => {
                const wet = w.nav.isWater(p.a);
                const goal = w.nav.nearest({ ...p.a, [axis]: p.a[axis] + far * sign }, wet ? 'water' : 'land');
                return routeTo(w, p.a, goal, wet ? 'water' : 'land', 5);
            });
            if (routes.length && routes.every(path => path?.length)) {
                walkers.forEach((p, i) => { p.path = routes[i]!; });
                return true;
            }
        }
        return false;
    }
    private stepPair(w: World, dt: number) {
        const s = this.scene;
        if (!s) return;
        if (s.players.some(({ a }) => !w.residents.includes(a) || ['hide', 'depart'].includes(a.state))) {
            this.releasePair(w, s, false);
            return;
        }
        if (s.cue === -1) {
            s.approaching += dt;
            if (s.approaching > 18) return this.releasePair(w, s, false);
            if (s.players.some(p => p.path.length)) return;
            s.cue = 0;
            const first = s.players[0].a;
            for (const { a } of s.players) {
                if (a.flight) continue;
                facing(a, s.style === 'moon' ? lake : a === first ? s.players[1]?.a ?? lake : first);
                const sleep = ['nap', 'sun', 'lullaby'].includes(s.style) && (s.style !== 'lullaby' || a.species.id !== 39) ||
                    s.style === 'sentry' && a !== first;
                setState(a, w.nav.isWater(a) ? 'surface' : sleep ? 'sleep' : 'look', s.seconds);
            }
            if (s.style === 'gift' && s.id !== 'G-24') this.sceneGift(w, s);
            if (s.id === 'P-01') {
                const tree = this.trees(w, first).find(i => {
                    const [x, y] = w.map.berries[i];
                    return distance(first, { x, y }) <= 25;
                });
                const snack = tree === undefined || this.gifts.length >= 2 ? undefined : w.env.orchard.pick(tree);
                if (!snack) return this.releasePair(w, s, false);
                const drop = w.nav.nearest({ x: first.x + 5, y: first.y + 3 }, 'land');
                s.gift = { ...drop, id: this.uid++, kind: snack.kind, left: 180, owner: first.uid };
                this.gifts.push(s.gift);
            }
            if (s.style === 'fire' && this.event?.fire) {
                this.event.fire.kindled = 0;
            }
        }
        const turn = Math.floor(s.age / 4) + 1;
        if (s.style === 'fire' && this.event?.fire) {
            this.stepFire(w, s, dt);
            return;
        }
        if (s.program) {
            this.advanceProgram(w, s.program, dt, (beat, index) => {
                const p = s.players[beat.role ?? 0];
                if (!p) return;
                const other = s.players.find(q => q !== p);
                if (beat.cue === 'eat' && p.tree !== undefined) {
                    const snack = w.env.orchard.pick(p.tree);
                    p.a.berry = undefined;
                    if (snack) this.snack(p.a, snack.kind);
                }
                if (beat.cue === 'eat' && s.id === 'P-01') {
                    const kind = this.removeGift(s.gift);
                    if (kind === undefined) return;
                    this.snack(p.a, kind);
                }
                applyBeat(w, p.a, beat, other?.a);
                if (beat.cue === 'object' && !['P-04', 'P-05', 'P-24'].includes(s.program!.id))
                    s.object = keepsake(w, p.a, index, ['G-01','G-28'].includes(s.id) ? 'leaf' :
                        p.a.species.id === 501 ? 'pebble' : 'twig', s.object);
                if (beat.cue === 'ashore' && p.a.mode === 'amphibious' && w.nav.isWater(p.a)) {
                    const used = [...w.residents.filter(a => a !== p.a && !airborne(a)), ...s.players.filter(q => q !== p).map(q => q.goal)];
                    const target = w.nav.nearest({ x: s.origin.x - 16, y: s.origin.y + 5 }, 'land');
                    const next = findSlot(w, p.a, target, 'amphibious', used, 8, 13);
                    if (next && !w.nav.isWater(next.goal)) { p.goal = next.goal; p.path = next.path; }
                }
                if (beat.cue === 'step') {
                    const used = [...w.residents.filter(a => a !== p.a && !airborne(a)), ...s.players.filter(q => q !== p).map(q => q.goal)];
                    const anchor = s.id === 'G-30' && p === s.players[0] ?
                        w.nav.route(p.a, w.nav.portals[p.a.lane].slice().sort((a, b) => distance(p.a, a) - distance(p.a, b))[0],
                            w.nav.isWater(p.a) ? 'water' : 'land').at(1) : s.id === 'G-28' ? s.object : undefined;
                    const step = nextStep(w, p.a, used, index, anchor);
                    if (step) { p.goal = step.goal; p.path = step.path; }
                }
            });
            s.cue = Math.max(1, s.program.cursor);
        } else if (s.cue < turn) {
            s.cue = turn;
            const a = s.players[(turn - 1) % s.players.length].a;
            if (s.style === 'dance') {
                for (const p of s.players) p.a.dance = p.a === a && a.species.id === 35;
            }
            this.marker(w, a, w.nav.isWater(a) && s.style === 'chorus' ? 'ripple' : cues[s.style]);
            if (s.gift && turn === 3 && this.gifts.includes(s.gift)) {
                const recipient = s.players[1]?.a;
                const index = this.gifts.indexOf(s.gift);
                if (recipient && distance(recipient, s.gift) < 14) {
                    const { kind } = this.gifts.splice(index, 1)[0];
                    recipient.snack = { tree: 0, slot: 0, kind };
                    setState(recipient, 'eat', 2.4);
                    this.marker(w, recipient, 'heart');
                }
            }
            if (turn > 1 && migratingStyles.includes(s.style) && !s.players.some(p => p.path.length))
                this.procession(w, s, ['school', 'rays'].includes(s.style) ? 18 : 10);
        }
        if (s.id === 'G-30' && s.age >= 12) s.farewell = true;
        if (!s.program && !s.farewell && s.age >= s.seconds - 6 && (s.players.some(p => p.a.visitLeft < 15) ||
            ['affection', 'air', 'float'].includes(s.style))) {
            s.farewell = true;
            const departing = s.players.find(p => !p.a.flight && p.a.visitLeft < 15);
            if (departing && !s.players.some(p => p.path.length)) {
                const end = w.nav.portals[departing.a.lane].reduce((best, p) =>
                    distance(p, departing.a) < distance(best, departing.a) ? p : best);
                for (const p of s.players) {
                    if (p.a.flight) continue;
                    const sea = w.nav.isWater(p.a);
                    const route = w.nav.route(p.a, end, sea ? 'water' : 'land');
                    p.path = route.slice(0, p === departing ? 2 : 1);
                }
            }
            for (const { a } of s.players) this.marker(w, a, 'farewell');
        }
        s.age += dt;
        if (s.age >= s.seconds) this.releasePair(w, s, true);
    }
    private sceneGift(w: World, s: Scene) {
        const donor = s.players[0].a;
        if (this.gifts.length >= 2 || !collectors.includes(donor.species.id)) return;
        const tree = w.map.berries.findIndex(([x, y], i) => distance(donor, { x, y }) < 21 &&
            w.env.orchard.ready(i) && !w.residents.some(a => a.berry === i));
        if (tree < 0) return;
        const snack = w.env.orchard.pick(tree);
        const recipient = s.players[1];
        if (!snack || !recipient) return;
        const p = w.nav.nearest({ x: (donor.x + recipient.a.x) / 2, y: (donor.y + recipient.a.y) / 2 }, 'land');
        const reachable = routeTo(w, recipient.a, p, 'land', 4);
        const gift = { id: this.uid++, ...p, kind: snack.kind, left: 180, owner: reachable ? recipient.a.uid : undefined };
        this.gifts.push(gift);
        if (reachable) {
            recipient.path = reachable;
            s.gift = gift;
        }
    }
    airMotion(w: World, a: Resident, dt: number) {
        if (!visible(a) || w.cfg.events <= 0 || w.cfg.density <= 0) return;
        const profile = profiles[a.species.id];
        if (profile && a.age >= 2.5 && !this.airCue.has(a.uid)) {
            this.airCue.set(a.uid, w.time);
            this.completed.add('B' + String(a.species.id).padStart(4, '0') + 'a');
        } else if (profile && w.time > (this.airCue.get(a.uid) ?? w.time) + 3.5 && this.airCue.get(a.uid) !== Infinity) {
            this.completed.add('B' + String(a.species.id).padStart(4, '0') + 'b');
            this.airCue.set(a.uid, Infinity);
        }
        const program = this.airPrograms.get(a.uid);
        if (program) {
            this.advanceProgram(w, program, dt, beat => applyBeat(w, a, beat));
            if (program.elapsed >= program.length) {
                this.airPrograms.delete(a.uid);
                this.completed.add(signatureId(a.species.id));
                this.completed.add(program.id);
            }
        }
        const scene = this.scene;
        const offset = scene?.players.find(p => p.a === a)?.offset;
        if (!offset || !scene || scene.cue <= 0 || a.state === 'perch') return;
        const fade = clamp(Math.min(scene.age / 3, (scene.seconds - scene.age) / 3), 0, 1);
        // Apply a bounded offset to the independently evaluated flight plan.
        a.x += offset.x * fade;
        a.y += offset.y * fade;
    }
    tryCommunity(w: World, id: GroupId) {
        const c = w.residents.filter(a => this.eligible(a, w, true) && !a.flight && !a.path.length);
        const land = c.filter(a => !w.nav.isWater(a)), sea = c.filter(a => w.nav.isWater(a));
        const origins = id === 'G-24' ? w.map.berries.filter((_, n) => w.env.orchard.ready(n)).map(([x, y]) => ({ x, y: y + 12 })) :
            id === 'G-25' ? hollows.map(p => ({ x: p.x + 12, y: p.y + 6 })) :
                id === 'G-26' ? [shore] : id === 'G-27' ? [moonBank] : [];
        if (id === 'G-23') return this.tryEvent(w, 'C-E06');
        if (id === 'G-25' && w.env.current.rain < .32 || id === 'G-27' &&
            (w.env.hour >= 6 && w.env.hour < 19 || w.env.current.rain >= .28)) return false;
        for (const origin of origins) {
            const nearby = land.filter(a => distance(a, origin) < (id === 'G-25' ? 69 : 82) &&
                (id !== 'G-25' || a.species.size <= 29));
            for (const a of nearby)
                for (const b of id === 'G-26' ? sea.filter(b => distance(b, origin) < 78).sort((a, b) => Number(b.mode === 'amphibious') - Number(a.mode === 'amphibious')) : nearby)
                    if (a !== b && this.startPair(w, [a, b], groups[id].style, id, origin)) return true;
        }
        if (!['G-28', 'G-29', 'G-30'].includes(id)) return false;
        for (const a of land) {
            if (id === 'G-30' && a.visitLeft > 46) continue;
            for (const b of land) {
                if (a.uid === b.uid || distance(a, b) > 61) continue;
                if (this.startPair(w, [a, b], groups[id].style, id)) return true;
            }
        }
        return false;
    }
    private choosePair(w: World) {
        const candidates = w.residents.filter(a => this.eligible(a, w, true));
        const options: { id: string; cast?: string; score: number; run: () => boolean }[] = [];
        const add = (id: string, weight: number, run: () => boolean, a?: Resident, b?: Resident) => {
            const last = this.recent.get(id) ?? -Infinity;
            const cast = a && b ? [a.species.id, b.species.id].sort((a, b) => a - b).join('/') : undefined;
            const elapsed = cast ? w.time - (this.castHistory.get(cast) ?? -Infinity) : Infinity;
            options.push({ id, cast, score: weight * this.rng.between(.65, 1.30) *
                clamp((w.time - last) / 975, .12, 1) * clamp(elapsed / 1050, .24, 1), run });
        };
        for (const id of Object.keys(community) as GroupId[]) add(id, id === 'G-28' || id === 'G-29' ? .65 : .95, () => this.tryCommunity(w, id));
        add('G-23', 1.14, () => this.tryCommunity(w, 'G-23'));
        for (const a of candidates) {
            const profile = profiles[a.species.id];
            for (const b of candidates) {
                if (a === b || distance(a, b) > (a.flight || b.flight ? 115 : 81)) continue;
                for (const key of leadMoments.get(a.species.id) ?? []) {
                    const m = moments[key];
                    if (m.partners?.includes(b.species.id) && m.scene && fits(w, key, a)) {
                        add(key, 1.34, () => this.startMoment(w, [a, b], key), a, b);
                    }
                }
                if (b.uid > a.uid && distance(a, b) <= 68) {
                    const aHabits = identities[a.species.id], bHabits = identities[b.species.id];
                    const wet = Number(w.nav.isWater(a) && !a.flight) + Number(w.nav.isWater(b) && !b.flight);
                    for (const id of sharedHabits) {
                        if (!aHabits?.includes(id) || !bHabits?.includes(id)) continue;
                        if (waterHabits.has(id) ? wet < 1 : wet > 0) continue;
                        if (id === 'G-10' && !w.map.flowers.some((_, i) => blossom(w, i) === 'open')) continue;
                        if (id === 'G-19' && w.env.hour >= 6 && w.env.hour < 19) continue;
                        if (id === 'G-05' && (w.env.hour < 7 || w.env.hour > 18 || w.env.current.rain > .2)) continue;
                        add(id, .91, () => this.startPair(w, [a, b], groups[id].style, id), a, b);
                    }
                }
                if (profile?.[3].includes(b.species.id) && profile[2] !== 'fire') {
                    const id = 'I' + String(a.species.id).padStart(4, '0');
                    const style = profile[2];
                    const tree = style === 'gift' ? this.trees(w, a)[0] : undefined;
                    if (style === 'gift' && (tree === undefined || this.gifts.length >= 2)) continue;
                    const anchor = tree === undefined ? undefined : { x: w.map.berries[tree][0], y: w.map.berries[tree][1] + 14 };
                    add(id, .82, () => this.startPair(w, [a, b], style, id, anchor), a, b);
                }
                if (b.uid > a.uid && b.species.id === a.species.id && distance(a, b) < 38)
                    add('Companionship', .90, () => this.startPair(w, [a, b], 'affection', 'Companionship'), a, b);
            }
        }
        for (const choice of options.sort((a, b) => b.score - a.score)) {
            if (!choice.run()) continue;
            this.recent.set(choice.id, w.time);
            const cast = this.scene?.players.slice(0, 2).map(p => p.a.species.id).sort((a, b) => a - b).join('/') ?? choice.cast;
            if (cast) {
                this.castHistory.delete(cast);
                this.castHistory.set(cast, w.time);
                if (this.castHistory.size > 32) this.castHistory.delete(this.castHistory.keys().next().value!);
            }
            return true;
        }
        return false;
    }
    private seatByFire(a: Resident, origin: Point, length: number) {
        facing(a, origin);
        if (a.y - origin.y >= 11 && Math.abs(a.x - origin.x) <= 17 && nativeSit.includes(a.species.id)) {
            a.dir = 4;
            setState(a, 'rest', length);
            a.gesture = { key: 'Sit', started: a.age, duration: length };
        } else setState(a, 'sleep', length);
    }
    private stepFire(w: World, s: Scene, dt: number) {
        const e = this.event!, fire = e.fire!;
        const host = s.players[0].a;
        if (w.env.current.rain > .30 || host.visitLeft <= 1 || s.age >= fire.hold) {
            fire.fade = Math.min(fire.fade, w.env.current.rain > .30 ? 2.5 : 6);
            this.completed.add('G-23');
            this.releasePair(w, s, s.age > 5);
            return;
        }
        fire.kindled += dt;
        fire.warmth = clamp(fire.kindled / 4.5, 0, 1);
        for (const p of s.players) {
            if (!p.path.length && !['sleep', 'rest'].includes(p.a.state)) this.seatByFire(p.a, s.origin, s.seconds);
        }
        const leaving = s.players.slice(1).find(p => p.a.visitLeft < 1);
        if (leaving) {
            s.players = s.players.filter(p => p !== leaving);
            leaving.a.path = [];
            leaving.a.gesture = undefined;
            setState(leaving.a, 'idle', 1);
        }
        if (s.players.length < 4 && s.age >= fire.guestCheck && s.age < fire.hold - 12) {
            fire.guestCheck = s.age + 2.5;
            const guests = w.residents.filter(a => a !== host && !a.flight && !a.path.length && this.eligible(a, w, true) &&
                !w.nav.isWater(a) && distance(a, s.origin) < 68);
            for (const a of guests) {
                const used = [...s.players.map(p => p.goal), ...w.residents.filter(b => b !== a && !airborne(b))];
                const anchor = { x: s.origin.x + (a.x < s.origin.x ? -21 : 21), y: s.origin.y + 8 };
                const slot = findSlot(w, a, anchor, 'land', used, 8, 14);
                if (!slot || distance(slot.goal, s.origin) < 16 || distance(slot.goal, s.origin) > 29 ||
                    slot.path.some(p => distance(p, s.origin) < 10)) continue;
                s.players.push({ a, ...slot });
                a.path = slot.path;
                setState(a, slot.path.length ? 'walk' : 'look', 10);
                break;
            }
        }
        s.age += dt;
    }
    tryEvent(w: World, id: OccasionId, demo = false) {
        if (this.event || this.scene || w.specials.busy || (this.cooldown[id] ?? 0) > w.time) return false;
        const e = w.env, night = e.hour >= 19.8 || e.hour < 5.6, dry = e.current.rain < .25;
        const candidates = w.residents.filter(a => this.eligible(a, w, true) && !a.flight);
        let origin = lake, duration = 24;
        if (id === 'C-E01') {
            if (!dry || night || !w.map.flowers.some((_, i) => blossom(w, i) === 'open') || !demo && e.season.blend.from !== 'spring' && this.rng.next() > .15) return false;
            origin = { x: 318, y: 118 };
        } else if (id === 'C-E02') {
            if (!night || !dry || e.wind() > .8) return false;
            duration = 36;
            const fireflies = [314, 313].map(id => w.residents.find(a => a.species.id === id && this.eligible(a, w, true)));
            if (fireflies[0] && fireflies[1]) this.startPair(w, [fireflies[0], fireflies[1]], 'fireflies', 'C-P01');
        } else if (id === 'C-E03') {
            const fish = candidates.filter(a => w.nav.isWater(a) && a.mode === 'water').slice(0, 3);
            if (fish.length < 2 || !this.startPair(w, fish, 'school', id)) return false;
            duration = 22;
        } else if (id === 'C-E04') {
            if (!night || !dry || e.current.cloud > .43) return false;
            const bank = candidates.filter(a => !w.nav.isWater(a) && distance(a, moonBank) < 110).slice(0, 3);
            const dancers = bank.filter(a => a.species.id === 35);
            if (w.env.fullMoon && dancers.length && this.startPair(w, dancers, 'dance', 'C-P06', moonBank))
                duration = 29;
            else {
                if (bank.length < 2 || !this.startPair(w, bank, 'moon', id, moonBank)) return false;
                duration = 36;
            }
        } else if (id === 'C-E05') {
            if (!dry || night || e.hour < 7 || e.hour >= 19.5 || e.current.cloud > .43 ||
                e.wetness < .2 || !demo && w.time - this.rainEnded > 60) return false;
            origin = { x: 370, y: 69 };
            duration = 19;
        } else {
            const land = candidates.filter(a => !w.nav.isWater(a) && distance(a, fireSpot) < 105);
            if (!dry) return false;
            const hosts = land.filter(a => fires.includes(a.species.id) && a.visitLeft > 35);
            const joined = hosts.some(host => {
                const guests = land.filter(a => a !== host && distance(a, fireSpot) < 84)
                    .sort((a, b) => distance(a, fireSpot) - distance(b, fireSpot));
                return guests.some((guest, index) => {
                    const third = guests[index + 1];
                    return !!third && this.startPair(w, [host, guest, third], 'fire', id, fireSpot) ||
                        this.startPair(w, [host, guest], 'fire', id, fireSpot);
                });
            });
            if (!joined) return false;
            if (this.scene) (this.scene as Scene).seconds = 68;
            origin = fireSpot;
            duration = 80;
        }
        this.cooldown[id] = w.time + ({ 'C-E01': 1800, 'C-E02': 3300, 'C-E03': 1500,
            'C-E04': 2200, 'C-E05': 3600, 'C-E06': 3500 })[id];
        this.next = this.rng.between(490, 710) / clamp(w.cfg.events * w.cfg.density, .55, 1.3);
        this.event = { id, age: 0, duration, origin, seed: this.rng.next() };
        if (id === 'C-E06') this.event.fire = {
            kindled: -1, warmth: 0, fade: 6, hold: this.rng.between(36, 61), guestCheck: 4
        };
        return true;
    }
    step(w: World, dt: number, oldWeather: Weather) {
        if (w.cfg.events <= 0 || w.cfg.density <= 0) {
            this.releaseSolos(w);
            if (this.scene) this.releasePair(w, this.scene, false);
            this.event = undefined;
            for (const a of w.residents) a.gesture = undefined;
            this.airPrograms.clear();
            return;
        }
        for (const g of this.gifts) if (!g.carrying) g.left -= dt;
        for (let i = this.gifts.length - 1; i >= 0; i--) {
            if (this.gifts[i].left <= 0) this.gifts.splice(i, 1);
        }
        for (const job of this.solos.values()) {
            if (!w.residents.includes(job.a) || ['depart', 'hide'].includes(job.a.state))
                this.endSolo(w, job);
        }
        this.stepPair(w, dt);
        if (this.event) {
            const e = this.event;
            if (e.fire) {
                if (w.env.current.rain > .30 && e.fire.kindled < 0 && this.scene?.id === e.id)
                    this.releasePair(w, this.scene, false);
                if (this.scene?.id !== e.id) {
                    const damp = w.env.current.rain > .30;
                    e.fire.warmth = Math.max(0, e.fire.warmth - dt / (damp ? 2.5 : e.fire.fade));
                    if (!e.fire.warmth) {
                        if (e.fire.kindled >= 0) this.completed.add(e.id);
                        this.event = undefined;
                    }
                }
            } else if (e.age >= e.duration) {
                this.completed.add(e.id);
                this.event = undefined;
            }
            e.age += dt;
        }
        this.next = Math.max(0, this.next - dt);
        if (['rain', 'drizzle'].includes(oldWeather) && !['rain', 'drizzle'].includes(w.env.weather))
            this.rainEnded = this.rng.next() < .25 ? w.time : -Infinity;
        this.scan -= dt;
        if (this.scan > 0) return;
        this.scan = 1.5;
        for (const map of [this.nextActor, this.nextPair, this.airCue, this.airPrograms])
            for (const uid of map.keys())
                if (!w.residents.some(a => a.uid === uid)) map.delete(uid);
        if (w.specials.busy || w.residents.some(a => a.species.special === 'mythic')) return;
        const social = w.residents.some(a => a.state === 'social' || a.state === 'approach');
        if (!this.busy && !social && this.next <= 0) {
            const ids = [...eventIds];
            const first = this.rng.int(ids.length);
            for (let i = 0; i < ids.length; i++)
                if (this.tryEvent(w, ids[(first + i) % ids.length])) return;
            this.next = this.rng.between(23, 55);
        }
        const tempo = w.cfg.preset === 'ultra-chill' ? 1.38 : w.cfg.preset === 'lively' ? .82 : 1;
        const activity = clamp(Math.sqrt(w.cfg.events * w.cfg.density), .62, 1.24);
        if (!this.busy && !social && this.socialAt <= w.time) {
            const started = this.choosePair(w);
            this.socialAt = w.time + (started ? this.rng.between(135, 235) * tempo / activity : this.rng.between(9, 18));
            if (started) return;
        }
        if (this.microAt <= w.time && this.solos.size + this.airPrograms.size < (this.busy ? 1 : 2)) {
            const pool = w.residents.filter(a => this.eligible(a, w) && (a.flight || !a.path.length) &&
                !this.airPrograms.has(a.uid) && (this.nextActor.get(a.uid) ?? 0) <= w.time);
            const weighted = pool.map(a => ({ a, score: this.rng.between(.65, 1.3) *
                (leadMoments.has(a.species.id) ? 1.24 : 1) *
                clamp((w.time - (this.recent.get(signatureId(a.species.id)) ?? -Infinity)) / 250, .18, 1) }));
            let started = false;
            for (const { a } of weighted.sort((a, b) => b.score - a.score)) {
                if (!this.startSignature(w, a)) continue;
                this.recent.set(signatureId(a.species.id), w.time);
                this.nextActor.set(a.uid, w.time + this.rng.between(70, 125));
                started = true;
                break;
            }
            this.microAt = w.time + (started ? this.rng.between(35, 57) * tempo / activity : this.rng.between(5, 10));
            if (started) return;
        }
        if (this.busy || social) return;
        for (const a of w.residents) {
            if (a.flight || !this.eligible(a, w) || w.time < (this.nextActor.get(a.uid) ?? 0) ||
                a.path.length || this.rng.next() > (w.quiet ? .045 : .022)) continue;
            const profile = profiles[a.species.id], habit = habits[a.species.id];
            const option = habit && this.rng.next() < .33 ? habit : profile ? profile[this.rng.next() < .5 ? 0 : 1] : habit;
            const action = this.gifts.some(g => !g.owner && distance(a, g) < 72) && collectors.includes(a.species.id) ? 'gift' : option;
            if (action && this.startSolo(w, a, action)) break;
        }
    }
}
