import { facing, move, setState, visitTree, type Resident } from './behaviour.js';
import { habits, profiles, type Action, type Choreography } from './cozy-profiles.js';
import { blossom, findSlot, fireSpot, lake, moonBank, routeTo, shore, siteFor } from './cozy-sites.js';
import type { EffectKind } from './events.js';
import { Random } from './random.js';
import { clamp, distance, type Point, type Travel, type Weather } from './types.js';
import type { World } from './world.js';

export type OccasionId = 'C-E01' | 'C-E02' | 'C-E03' | 'C-E04' | 'C-E05' | 'C-E06';
export type Gift = Point & { id: number; kind: number; left: number; owner?: number; carrying?: boolean; };
export type CozyState = { next: number; random: number; cooldown: Partial<Record<OccasionId, number>>; gifts: Gift[]; };
type Solo = { a: Resident; action: Action; path: Point[]; left: number; goal: Point; stage: number;
    tree?: number; gift?: Gift };
type Participant = { a: Resident; path: Point[]; goal: Point };
export type Scene = { players: Participant[]; style: Choreography; id: string; seconds: number;
    age: number; approaching: number; cue: number; origin: Point; farewell: boolean; gift?: Gift; };
export type AtmosphereEvent = { id: OccasionId; age: number; duration: number; origin: Point; seed: number; };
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
const visible = (a: Resident) => a.x >= 14 && a.x <= 498 && a.y >= 17 && a.y < 284 && a.depth < .56;
const airborne = (a: Resident) => !!a.flight && a.state !== 'perch';

export class CozyScenes {
    readonly rng: Random;
    readonly gifts: Gift[];
    readonly cooldown: CozyState['cooldown'];
    readonly solos = new Map<number, Solo>();
    private readonly nextActor = new Map<number, number>();
    private readonly nextPair = new Map<number, number>();
    private readonly airCue = new Map<number, number>();
    private next: number;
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
            (a.flight ? airborne(a) && a.visitLeft - a.age > 3 : a.visitLeft > (pair ? 21 : 18)) &&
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
        if (!['depart', 'hide'].includes(a.state)) {
            a.path = [];
            a.berry = undefined;
            setState(a, w.nav.isWater(a) && a.depth > .5 ? 'surface' : 'idle', 1.75);
        }
        this.nextActor.set(a.uid, w.time + this.rng.between(24, 58));
        if (completed) {
            const profile = profiles[a.species.id];
            const index = profile?.[0] === action ? 'a' : 'b';
            if (profile?.slice(0, 2).includes(action)) this.completed.add('B' + String(a.species.id).padStart(4, '0') + index);
        }
    }
    releaseSolos(w: World) {
        for (const job of this.solos.values()) this.endSolo(w, job);
    }
    startSolo(w: World, a: Resident, action: Action) {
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
        if (mode === 'amphibious' && ['glide', 'shoal', 'float', 'dive'].includes(action))
            anchor = w.nav.nearest(a.species.id === 270 ? { x: 355, y: 169 } : a, 'water');
        if (action === 'glide' || action === 'drift' || action === 'stroll' || action === 'zigzag' || action === 'circle') {
            anchor = w.nav.near(anchor, mode, this.rng, mode === 'water' ? 36 : 24);
        }
        const occupied = w.residents.filter(b => b !== a && !airborne(b));
        let slot = findSlot(w, a, anchor, mode, occupied, 15);
        if (!slot && ['roots', 'sun', 'bank', 'moon', 'sleep'].includes(action))
            slot = findSlot(w, a, a, mode, occupied);
        const job: Solo = { a, action, path: slot?.path ?? [], goal: slot?.goal ?? a, left: pauseByAction[action] ?? 8, stage: 0 };
        if (action === 'forage') {
            if (wet) return false;
            const tree = w.map.berries.findIndex(([x, y], i) => distance(a, { x, y }) < 135 &&
                w.env.orchard.ready(i) && !w.residents.some(b => b.berry === i));
            if (tree < 0 || !visitTree(a, tree, w.nav)) return false;
            this.nextActor.set(a.uid, w.time + 50);
            this.completed.add('B' + String(a.species.id).padStart(4, '0') + (profiles[a.species.id]?.[0] === 'forage' ? 'a' : 'b'));
            return true;
        }
        if (action === 'gift') {
            const drop = this.gifts.find(g => !g.owner && !g.carrying && distance(g, a) < 110);
            if (drop) {
                const path = routeTo(w, a, drop, 'land', 17);
                if (!path) return false;
                drop.owner = a.uid;
                job.path = path;
                job.goal = drop;
                job.gift = drop;
                job.stage = 3;
            } else {
                if (wet || this.gifts.length >= 2 || [...this.solos.values()].some(p => p.action === 'gift')) return false;
                const i = w.map.berries.findIndex(([x, y], n) => distance(a, { x, y }) < 135 &&
                    w.env.orchard.ready(n) && !w.residents.some(b => b.berry === n));
                if (i < 0 || !visitTree(a, i, w.nav)) return false;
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
    private soloPose(w: World, job: Solo, dt: number) {
        const { a, action } = job;
        const wet = w.nav.isWater(a);
        if (job.stage === 0 || job.stage === 3) {
            const fx = effectsByAction[action];
            if (fx) this.marker(w, a, fx);
            if (job.stage === 3 && this.gifts.includes(job.gift!)) {
                const gift = job.gift!;
                this.gifts.splice(this.gifts.indexOf(gift), 1);
                a.snack = { tree: 0, slot: 0, kind: gift.kind };
                job.left = 2.4;
                setState(a, 'eat', job.left);
                this.marker(w, a, 'heart');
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
                setState(a, wet ? 'surface' : sleep ? 'sleep' : 'look', job.left);
                if (action === 'moon' || action === 'bank') facing(a, lake);
            }
            job.stage = 1;
        }
        if (job.stage === 4) {
            if (job.gift) {
                job.gift.x = a.x;
                job.gift.y = a.y;
                job.gift.carrying = false;
                job.gift.owner = undefined;
            }
            this.marker(w, a, 'heart');
            job.left = 3;
            setState(a, 'look', 3);
            job.stage = 1;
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
        const depth = w.nav.isWater(a) ? a.state === 'submerge' ? .94 : .21 : 0;
        a.depth += clamp(depth - a.depth, -dt * .5, dt * .38);
    }
    control(w: World, a: Resident, dt: number) {
        if (a.flight) return false;
        const solo = this.solos.get(a.uid);
        const player = this.scene?.players.find(p => p.a === a);
        if (!solo && !player) return false;
        a.visitLeft -= dt;
        const path = solo?.path ?? player!.path;
        const pace = solo?.action === 'drift' ? .73 : 1;
        this.travel(w, a, path, dt, (a.species.speed + (player ? 4 : 1)) * pace);
        if (!solo && a.state === 'eat') {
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
    startPair(w: World, actors: Resident[], style: Choreography, id: string, anchor?: Point) {
        if (this.scene || actors.length < 1 || actors.some(a => !this.eligible(a, w, true))) return false;
        if ((style === 'dance' && !w.env.fullMoon) || (style === 'fireflies' && !(w.env.hour >= 18 || w.env.hour < 6))) return false;
        const aquatic = actors.some(a => w.nav.isWater(a) && !airborne(a));
        const dry = actors.some(a => !w.nav.isWater(a) && !airborne(a));
        const origin = anchor ?? (aquatic && dry ? shore : style === 'moon' || style === 'dance' ? moonBank :
            { x: actors.reduce((n, a) => n + a.x, 0) / actors.length, y: actors.reduce((n, a) => n + a.y, 0) / actors.length });
        const players: Participant[] = [];
        const strangers = w.residents.filter(a => !actors.includes(a) && !airborne(a));
        for (const a of actors) {
            if (airborne(a)) {
                if (distance(a, origin) > 125) return false;
                players.push({ a, path: [], goal: a });
                continue;
            }
            const wet = w.nav.isWater(a);
            const mode = wet ? 'water' : 'land';
            const buffer = ['rays', 'wake'].includes(style) ? 27 : 15;
            const other = [...strangers, ...actors.filter(b => b !== a && !airborne(b)), ...players.map(p => p.goal)];
            const around = aquatic && dry ? wet ? { x: origin.x + 21, y: origin.y + 4 } : { x: origin.x - 12, y: origin.y + 10 } : origin;
            const slot = findSlot(w, a, around, mode, other, 11, buffer) ??
                (distance(a, origin) < 64 ? findSlot(w, a, a, mode, other, 6, buffer) : undefined);
            if (!slot) return false;
            players.push({ a, ...slot });
        }
        for (const { a, path } of players) {
            if (!a.flight) {
                a.path = path;
                a.partner = undefined;
                a.snack = undefined;
                setState(a, path.length ? 'walk' : 'look', 12);
            }
        }
        this.scene = { players, style, id, seconds: timeByStyle[style] ?? 15, age: 0,
            approaching: 0, cue: -1, origin, farewell: false };
        return true;
    }
    private releasePair(w: World, scene: Scene, completed: boolean) {
        for (const { a } of scene.players) {
            if (!a.flight && !['hide', 'depart'].includes(a.state)) {
                a.path = [];
                a.dance = false;
                if (completed && scene.farewell && a.visitLeft < 5) a.visitLeft = Math.min(a.visitLeft, 1.5);
                setState(a, w.nav.isWater(a) ? 'surface' : 'idle', 2);
            }
            this.nextPair.set(a.uid, w.time + this.rng.between(90, 180));
        }
        if (scene.gift) scene.gift.owner = undefined;
        if (completed) this.completed.add(scene.id);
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
            this.releasePair(w, s, s.age > 3);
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
            if (s.style === 'gift') this.sceneGift(w, s);
        }
        const turn = Math.floor(s.age / 4) + 1;
        if (s.cue < turn) {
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
        if (!s.farewell && s.age >= s.seconds - 6 && (s.players.some(p => p.a.visitLeft < 15) ||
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
    airMotion(w: World, a: Resident) {
        if (!visible(a)) return;
        const profile = profiles[a.species.id];
        const action = profile?.[1];
        const fx: Partial<Record<Action, EffectKind>> = { airglow: 'glow', airnote: 'note', airheart: 'heart',
            hover: 'leaf', perch: 'question', coast: 'leaf', lamplight: 'glow', skim: 'ripple' };
        if (profile && a.age >= 2.5 && !this.airCue.has(a.uid)) {
            this.airCue.set(a.uid, w.time);
            this.completed.add('B' + String(a.species.id).padStart(4, '0') + 'a');
        } else if (profile && action && w.time > (this.airCue.get(a.uid) ?? w.time) + 3.5 && this.airCue.get(a.uid) !== Infinity) {
            if (fx[action]) this.marker(w, a, fx[action]!);
            this.completed.add('B' + String(a.species.id).padStart(4, '0') + 'b');
            this.airCue.set(a.uid, Infinity);
        }
        const scene = this.scene;
        if (!scene || !scene.players.some(p => p.a === a) || scene.cue <= 0 || !a.flight || a.state === 'perch') return;
        const leader = scene.players.find(p => p.a.flight)?.a;
        if (!leader || leader === a || !visible(leader) || distance(leader, a) > 91) return;
        const fade = Math.min(1, scene.age / 2.5, (scene.seconds - scene.age) / 2.5);
        const offset = leader.dir >= 5 ? 26 : -26;
        a.x += clamp((leader.x + offset - a.x) * .38, -18, 18) * fade;
        a.y += clamp((leader.y + 15 - a.y) * .42, -13, 13) * fade;
    }
    private choosePair(w: World) {
        const candidates = w.residents.filter(a => this.eligible(a, w, true));
        for (const a of candidates) {
            const profile = profiles[a.species.id];
            const id = 'I' + String(a.species.id).padStart(4, '0');
            if (profile) {
                for (const b of candidates) {
                    if (a === b || !profile[3].includes(b.species.id) || distance(a, b) > (a.flight || b.flight ? 115 : 86)) continue;
                    const src = profile[2] === 'gift' ? { x: w.map.berries[1][0], y: w.map.berries[1][1] + 14 } : undefined;
                    if (profile[2] === 'gift' && (!w.env.orchard.growth.includes(1) || this.gifts.length >= 2)) continue;
                    if (this.startPair(w, [a, b], profile[2], id, src)) return true;
                }
            }
            const b = candidates.find(b => b.uid !== a.uid && b.species.id === a.species.id && distance(a, b) < 38);
            if (b && this.startPair(w, [a, b], 'affection', 'Companionship')) return true;
        }
        return false;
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
            const hot = candidates.find(a => fires.includes(a.species.id) && distance(a, fireSpot) < 105);
            if (!hot || !dry) return false;
            const guests = candidates.filter(a => a !== hot && !w.nav.isWater(a) && distance(a, fireSpot) < 85).slice(0, 2);
            if (!this.startPair(w, [hot, ...guests], 'fire', id, fireSpot)) return false;
            if (this.scene) (this.scene as Scene).seconds = 46;
            origin = fireSpot;
            duration = 51;
        }
        this.cooldown[id] = w.time + ({ 'C-E01': 1800, 'C-E02': 3300, 'C-E03': 1500,
            'C-E04': 2200, 'C-E05': 3600, 'C-E06': 3500 })[id];
        this.next = this.rng.between(490, 710) / clamp(w.cfg.events * w.cfg.density, .55, 1.3);
        this.event = { id, age: 0, duration, origin, seed: this.rng.next() };
        return true;
    }
    step(w: World, dt: number, oldWeather: Weather) {
        if (w.cfg.events <= 0 || w.cfg.density <= 0) {
            this.releaseSolos(w);
            if (this.scene) this.releasePair(w, this.scene, false);
            this.event = undefined;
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
            if (e.id === 'C-E06' && w.env.current.rain > .30) {
                if (this.scene?.id === e.id) this.releasePair(w, this.scene, false);
                e.age = Math.max(e.age, e.duration - 2);
            }
            e.age += dt;
            if (e.age >= e.duration) {
                this.completed.add(e.id);
                this.event = undefined;
            }
        }
        this.next = Math.max(0, this.next - dt);
        if (['rain', 'drizzle'].includes(oldWeather) && !['rain', 'drizzle'].includes(w.env.weather))
            this.rainEnded = this.rng.next() < .25 ? w.time : -Infinity;
        this.scan -= dt;
        if (this.scan > 0) return;
        this.scan = 1.5;
        for (const map of [this.nextActor, this.nextPair, this.airCue])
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
        if (!this.busy && !social && this.rng.next() < .17 && this.choosePair(w)) return;
        if (this.busy || social) return;
        for (const a of w.residents) {
            if (a.flight || !this.eligible(a, w) || w.time < (this.nextActor.get(a.uid) ?? 0) ||
                a.path.length || this.rng.next() > (w.quiet ? .2 : .1)) continue;
            const profile = profiles[a.species.id], habit = habits[a.species.id];
            const option = habit && this.rng.next() < .33 ? habit : profile ? profile[this.rng.next() < .5 ? 0 : 1] : habit;
            const action = this.gifts.some(g => !g.owner && distance(a, g) < 72) && collectors.includes(a.species.id) ? 'gift' : option;
            if (action && this.startSolo(w, a, action)) break;
        }
    }
}
