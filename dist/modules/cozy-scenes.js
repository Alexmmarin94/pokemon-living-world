import { schoolPass } from './schooling.js';
import { openLine } from './encounters.js';
import { clearWater } from './swimming.js';
import { harvestPairs, offerPlaces } from './orchard-offer.js';
import { clearOpening, lakeReply, lakeReplyLeg } from './water-replies.js';
import { isExactCast } from './original-casts.js';
import { planLeafPass, stepLeafPass } from './leaf-pass.js';
import { landDuet, planSharedWalk, stepSharedWalk, walkSpeed } from './shared-walk.js';
import { dailyHabits, habitBeats, habitSite } from './daily-habits.js';
import { Witnesses, listenerPath, stimulus } from './cozy-witnesses.js';
import { branches, orchardTreeCount } from './orchard.js';
import { shared, groupAnchor, groupStep, lingering } from './shared-routines.js';
import { weatherBeats, windfall, noticeWeather } from './meadow-weather.js';
import { depart, facing, setState, visitTree } from './behaviour.js';
import { advanceRoute } from './passing.js';
import { habits, largeSwimmer, profiles } from './cozy-profiles.js';
import { blossom, findSlot, fireSpot, hollows, lake, moonBank, routeTo, shore, siteFor, wideWater } from './cozy-sites.js';
import { castBeat, directLeg, momentOrigin, orchardWindow, thirdFor } from './moment-direction.js';
import { Random } from './random.js';
import { clamp, distance } from './types.js';
import { applyBeat, community, fits, keepsake, nextStep, sceneProgram, sid, signatureOptions } from './signature-phases.js';
import { groups, identities, leadMoments, moments, signatureId } from './signatures.js';
const nativeSit = [4, 25, 37, 133, 155, 179, 255, 390, 393, 403, 427, 653, 744];
const priorityMoments = {
    'C-P01': 'P-03', 'C-P02': 'P-02', 'C-P03': 'P-15', 'C-P04': 'P-08', 'C-P05': 'P-07',
    'C-P06': 'P-28', 'C-P07': 'P-11', 'C-P08': 'P-10', 'C-P12': 'P-18', 'C-P14': 'P-09'
};
const sharedHabits = ['G-01', 'G-03', 'G-04', 'G-05', 'G-06', 'G-08', 'G-09', 'G-10',
    'G-11', 'G-12', 'G-13', 'G-14', 'G-15', 'G-16', 'G-17', 'G-18', 'G-19', 'G-20', 'G-21', 'G-22'];
const waterHabits = new Set(['G-14', 'G-15', 'G-16', 'G-17', 'G-18', 'G-19']);
const eventIds = ['C-E01', 'C-E02', 'C-E03', 'C-E04', 'C-E05', 'C-E06'];
export const fires = [4, 37, 136, 155, 255, 390, 653];
const collectors = [25, 263, 300, 417, 446, 650, 827];
const incompatible = ['sleep', 'arrive', 'depart', 'hide', 'eat', 'approach', 'social', 'leap', 'submerge'];
const timeByStyle = {
    nap: 37, moon: 32, sun: 24, fire: 24, float: 23, dance: 17, fireflies: 21, lullaby: 19,
    school: 20, rays: 22, lotus: 18, wood: 17, cheer: 13, affection: 23
};
const cues = {
    fire: 'glow', sun: 'admire', nap: 'yawn', gift: 'heart', object: 'question', signals: 'glow',
    dance: 'admire', lullaby: 'note', affection: 'heart', cheer: 'glow', wood: 'leaf', frost: 'snow',
    greet: 'heart', flowers: 'leaf', sentry: 'question', moon: 'admire', ripples: 'ripple',
    float: 'ripple', lotus: 'ripple', chorus: 'note', shore: 'question', rhythm: 'note',
    school: 'ripple', rays: 'ripple', wake: 'ripple', air: 'farewell', fireflies: 'glow'
};
const migratingStyles = ['school', 'rays', 'wake', 'lotus', 'ripples', 'affection', 'greet', 'wood'];
const pauseByAction = {
    sleep: 31, roots: 20, sun: 17, hollow: 17, float: 12, moon: 16, dive: 6, wade: 6, glide: 5, dance: 12
};
const effectsByAction = {
    warm: 'glow', signal: 'glow', frost: 'snow', skip: 'admire', dust: 'rustle',
    greet: 'heart', dance: 'admire', moon: 'admire', sing: 'note', flowers: 'leaf',
    twig: 'question', bank: 'ripple', dive: 'ripple', wade: 'ripple', glide: 'ripple'
};
export function cleanCozy(raw) {
    if (!raw || typeof raw !== 'object')
        return;
    const s = raw;
    if (!Number.isFinite(s.next) || !Number.isSafeInteger(s.random))
        return;
    const cooldown = {};
    for (const id of eventIds) {
        const n = s.cooldown?.[id];
        if (Number.isFinite(n))
            cooldown[id] = clamp(n, 0, 7200);
    }
    const gifts = [];
    if (Array.isArray(s.gifts)) {
        for (const g of s.gifts.slice(0, 2)) {
            if (g && [g.x, g.y, g.left].every(Number.isFinite) && g.x >= 0 && g.x < 512 &&
                g.y >= 0 && g.y < 300 && g.left > 0 && Number.isInteger(g.kind) && g.kind >= 0 && g.kind < 4)
                gifts.push({ tree: Number.isInteger(g.tree) && g.tree >= 0 && g.tree < orchardTreeCount ? g.tree : undefined,
                    slot: Number.isInteger(g.slot) && g.slot >= 0 && g.slot < branches.length ? g.slot : undefined, id: gifts.length + 1, x: g.x, y: g.y, kind: g.kind, left: Math.min(180, g.left) });
        }
    }
    const traces = Array.isArray(s.traces) ? s.traces.slice(0, 2).flatMap(p => p && ['leaf', 'twig', 'pebble'].includes(p.kind) && [p.x, p.y, p.left].every(Number.isFinite) &&
        p.x >= 0 && p.x < 512 && p.y >= 0 && p.y < 300 && p.left > 0 ?
        [{ kind: p.kind, x: p.x, y: p.y, left: Math.min(p.left, 100) }] : []) : [];
    return { traces, next: clamp(s.next, 0, 1800), random: s.random >>> 0, cooldown, gifts };
}
const airEffects = {
    airglow: 'glow', airnote: 'note', airheart: 'heart', hover: 'leaf', perch: 'leaf',
    coast: 'leaf', lamplight: 'glow', skim: 'ripple'
};
const visible = (a) => a.x >= 14 && a.x <= 498 && a.y >= 17 && a.y < 284 && a.depth < .56;
const airborne = (a) => !!a.flight && a.state !== 'perch';
const flightRemaining = (a) => a.flight ? a.flight.first + a.flight.pause + a.flight.last - a.age : Infinity;
export class CozyScenes {
    petal;
    witnesses = new Witnesses();
    observe;
    episode = 0;
    scares = new Map();
    interrupted;
    witnessed = new WeakSet();
    traces;
    rng;
    gifts;
    cooldown;
    solos = new Map();
    nextActor = new Map();
    nextPair = new Map();
    airCue = new Map();
    next;
    microAt = 18;
    socialAt = 48;
    matchAt = 16;
    lastShared = -Infinity;
    practiced = new Map();
    recent = new Map();
    castHistory = new Map();
    performedTogether = new Map();
    // A new physical visit may be the same familiar species pairing.
    castStories = new Map();
    lastCooperative = -Infinity;
    castAvailable(id, a, b, now) {
        const cast = [a.species.id, b.species.id].sort((x, y) => x - y).join('/');
        const last = this.castStories.get(id + '/' + cast);
        return now - (this.castHistory.get(cast) ?? -Infinity) >= 115 &&
            (!last || now - last.at >= 810 + 660 * last.repeats);
    }
    duet(id, a, b) {
        return id + '/' + Math.min(a.uid, b.uid) + '/' + Math.max(a.uid, b.uid);
    }
    airPrograms = new Map();
    scan = 0;
    hourCalled = -Infinity;
    uid;
    rainEnded = -Infinity;
    scene;
    event;
    completed = new Set();
    constructor(seed, saved) {
        this.rng = new Random((seed ^ 0xe10c239d) >>> 0);
        this.traces = saved?.traces ?? [];
        this.gifts = saved?.gifts ?? [];
        this.uid = this.gifts.length + 1;
        this.cooldown = saved?.cooldown ?? {};
        this.next = saved?.next ?? this.rng.between(500, 780);
        if (saved)
            this.rng.state = saved.random;
    }
    get busy() { return !!(this.scene || this.event); }
    get objects() { return [this.scene?.object, ...Array.from(this.solos.values(), job => job.object)].filter(p => p !== undefined); }
    owns(a) { return this.witnesses.active.has(a.uid) || this.airPrograms.has(a.uid) || this.solos.has(a.uid) || !!this.scene?.players.some(p => p.a === a); }
    snapshot(w) {
        const gifts = this.gifts.map(({ id, kind, x, y, left, tree, slot }) => ({ id, kind, x, y, left, tree, slot }));
        const cooldown = {};
        for (const id of eventIds) {
            if (this.cooldown[id])
                cooldown[id] = Math.max(0, this.cooldown[id] - w.time);
        }
        return { traces: this.traces.map(({ kind, x, y, left }) => ({ kind, x, y, left })), next: this.next, random: this.rng.state, cooldown, gifts };
    }
    notice(w, point, kind, family, source, episode = ++this.episode, specific = false) {
        if (!w.cfg.events || !w.cfg.density || w.specials.busy)
            return;
        const signal = { episode, family, source, kind, specific, point: { x: point.x, y: point.y } };
        this.observe?.({ ...signal, time: w.time, stage: 'signal' });
        return this.witnesses.offer(w, signal);
    }
    startled(w, a) { this.scares.set(a.uid, w.time + 45); }
    recentScare(a) { return this.scares.has(a.uid); }
    leaveTrace(w, object) {
        if (!object || !w.nav.can(w.nav.index(object), 'land') || w.nav.isWater(object))
            return;
        if (this.traces.length >= 2)
            this.traces.shift();
        this.traces.push({ ...object, previous: undefined, lift: 0, left: this.rng.between(52, 94) });
    }
    signalBeat(w, a, program, beat, performed = false) {
        const kind = stimulus(beat);
        if (!kind || this.witnessed.has(program))
            return;
        // The same group beat only becomes species-specific when the actor
        // actually uses its native animation in the visible habitat.
        const specific = !!beat.pose && a.gesture?.key === beat.pose && !w.nav.isWater(a) && !a.path.length ||
            performed && program.id === identities[a.species.id]?.[0] && !!dailyHabits[a.species.id];
        if (this.notice(w, a, kind, program.id, a, ++this.episode, specific))
            this.witnessed.add(program);
    }
    yieldToVisitor(w, sky = false) {
        if (this.scene) {
            this.interrupted = { scene: this.scene, until: w.time + 80 };
            this.releasePair(w, this.scene, false);
        }
        this.witnesses.step(w);
        if (!sky)
            this.releaseSolos(w);
        this.airPrograms.clear();
        if (this.event && !this.event.fire)
            this.event = undefined;
    }
    recover(w) {
        const job = this.interrupted;
        if (!job || w.specials.busy || this.scene)
            return;
        this.interrupted = undefined;
        const s = job.scene;
        if (job.until <= w.time || s.players.some(p => !w.residents.includes(p.a) || p.a.visitLeft < 9))
            return;
        const guest = s.players[1]?.a;
        if (s.gift && guest && this.gifts.includes(s.gift) && !s.gift.owner && this.eligible(guest, w) &&
            routeTo(w, guest, s.gift, 'land', 14)) {
            const path = routeTo(w, guest, s.gift, 'land', 14);
            s.gift.owner = guest.uid;
            guest.path = path;
            this.solos.set(guest.uid, { a: guest, action: 'gift', goal: s.gift, path, gift: s.gift, left: 2.4, stage: 3 });
            return;
        }
        if (!guest || !s.players.every(p => !p.a.flight && this.eligible(p.a, w)))
            return;
        const focus = s.players[0].a;
        if (distance(focus, guest) > 85)
            return;
        if (['G-29', 'G-30'].includes(s.id)) {
            const p = s.players[0];
            if (p.resume)
                p.a.path = routeTo(w, p.a, p.resume, p.a.mode, 24) ?? [];
        }
        else if (lingering(s.id, s.style)) {
            // A paid fruit stays spent. The invitation afterwards is to rest
            // near the same companion, once the path is safe again.
            this.notice(w, focus, 'rest', 'After ' + s.id, focus);
        }
    }
    eligible(a, w, pair = false) {
        return visible(a) && !w.reserved(a) && !incompatible.includes(a.state) && a.berry === undefined && !this.owns(a) &&
            (a.flight ? flightRemaining(a) > 3 : a.visitLeft > (pair ? 21 : 18)) &&
            (!pair || (this.nextPair.get(a.uid) ?? 0) <= w.time);
    }
    marker(w, a, fx) {
        const point = fx === 'ripple' ? a : ['glow', 'leaf', 'snow', 'rustle'].includes(fx) ?
            { x: a.x + (a.dir > 0 && a.dir < 4 ? -1 : 1) * a.species.size * .26, y: a.y - a.altitude - a.species.size * .44 } :
            { x: a.x, y: a.y - a.altitude - a.species.size - 4 };
        if (fx === 'ripple' && !w.nav.isWater(point)) {
            w.fx.add('admire', { x: a.x, y: a.y - a.species.size - 4 }, 1.4);
            return;
        }
        w.fx.add(fx, point, fx === 'glow' ? 2.4 : 1.8, .8, a.shiny ? 1 : 0);
    }
    endSolo(w, job, completed = false) {
        const { a, action, gift } = job;
        this.solos.delete(a.uid);
        this.leaveTrace(w, job.object);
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
            if (['gift', 'forage', 'twig', 'skip', 'dance', 'glide'].includes(job.action))
                a.effortAt = w.time;
            if (job.program) {
                this.completed.add(signatureId(a.species.id));
                this.completed.add(job.program.id);
                this.practiced.set(a.species.id + '/' + job.program.id, w.time);
            }
            const profile = profiles[a.species.id];
            const index = profile?.[0] === action ? 'a' : 'b';
            if (profile?.slice(0, 2).includes(action))
                this.completed.add('B' + String(a.species.id).padStart(4, '0') + index);
        }
    }
    leaveForRain(w, a) {
        const solo = this.solos.get(a.uid);
        if (solo)
            this.endSolo(w, solo);
        if (this.scene?.players.some(p => p.a === a))
            this.releasePair(w, this.scene, false);
        const partner = w.residents.find(b => b.uid === a.partner && b.partner === a.uid);
        if (partner && partner.state === 'social') {
            partner.partner = undefined;
            setState(partner, 'look', 1.5);
        }
    }
    releaseSolos(w) {
        for (const job of this.solos.values())
            this.endSolo(w, job);
    }
    trees(w, a) {
        return w.map.berries.map(([x, y], i) => ({ i, d: distance(a, { x, y }) }))
            .filter(({ i, d }) => d < 135 && w.env.orchard.ready(i) && !w.residents.some(b => b.berry === i))
            .sort((a, b) => a.d - b.d).map(({ i }) => i);
    }
    startSignature(w, a, id) {
        if (a.flight) {
            if (!visible(a) || this.owns(a))
                return false;
            const key = (leadMoments.get(a.species.id) ?? []).find(k => (!id || id === k) && fits(w, k, a));
            if (id?.startsWith('P-') && !key)
                return false;
            const profile = profiles[a.species.id];
            const action = profile?.[1];
            const effect = action && airEffects[action];
            const perched = a.state === 'perch' && identities[a.species.id]?.includes('G-13');
            const beats = key ? moments[key].solo : dailyHabits[a.species.id] ? habitBeats(w, a) : perched ? [{ at: 0, effect: 'note' },
                { at: 1.65, effect: 'note' }] : effect ? [{ at: 0, effect }] : [];
            if (!beats.length || flightRemaining(a) < 3.5)
                return false;
            const length = Math.min(flightRemaining(a) - .25, key ? Math.min(12, moments[key].length) : 7);
            const program = sid(key ?? identities[a.species.id]?.[0] ?? 'G-11', beats.filter(b => b.at < length), length);
            if (key === 'P-22') {
                if (this.hourCalled === w.env.lastHourChange)
                    return false;
                this.hourCalled = w.env.lastHourChange;
            }
            this.airPrograms.set(a.uid, program);
            return true;
        }
        const options = signatureOptions(w, a).map(option => {
            const when = this.practiced.get(a.species.id + '/' + option.program.id) ?? -Infinity;
            const score = (option.program.id.startsWith('P-') ? 2 : 1) * this.rng.between(.75, 1.25) *
                clamp((w.time - when) / 550, .12, 1);
            return { ...option, score };
        }).sort((l, r) => r.score - l.score);
        for (const { action, program } of options) {
            if (id && program.id !== id)
                continue;
            if (this.startSolo(w, a, action, program))
                return true;
        }
        return false;
    }
    startSolo(w, a, action, program) {
        if (a.flight || !this.eligible(a, w) || this.solos.size >= 2)
            return false;
        const wet = w.nav.isWater(a);
        if (action === 'flowers' && !w.map.flowers.some((_, i) => blossom(w, i) === 'open'))
            return false;
        if ((action === 'dance' && !w.env.fullMoon) || action === 'frost' && w.env.season.blend.from !== 'winter' ||
            action === 'hollow' && a.species.size > 29)
            return false;
        let mode = wet ? 'water' : 'land';
        if (action === 'wade' && a.mode === 'amphibious' || action === 'bank' && wet && a.mode === 'amphibious')
            mode = 'amphibious';
        if (['glide', 'shoal', 'float', 'dive'].includes(action) && !wet) {
            if (a.mode !== 'amphibious')
                return false;
            mode = 'amphibious';
        }
        const firstHabit = !!program && program.id === identities[a.species.id]?.[0];
        let anchor = momentOrigin(w, program?.id, a) ?? (firstHabit ? habitSite(w, a) : siteFor(w, a, action));
        if (firstHabit && !wet && distance(a, anchor) > 85)
            anchor = a;
        if (firstHabit && a.species.id === 517)
            anchor = w.residents.find(b => b !== a && b.state === 'sleep' && distance(a, b) < 75) ?? anchor;
        if (program?.id === 'P-04') {
            anchor = w.map.berries.map(([x, y]) => ({ x: x + 7, y: y + 12 }))
                .sort((p, q) => distance(a, p) - distance(a, q))[0] ?? anchor;
        }
        if (program?.id === 'P-12' || program?.id === 'P-11' || a.species.id === 186 && program?.id === 'P-10')
            anchor = w.nav.nearest(shore, 'land');
        if (program?.id === 'P-20' && mode === 'amphibious')
            anchor = a;
        if (mode === 'amphibious' && ['glide', 'shoal', 'float', 'dive'].includes(action))
            anchor = w.nav.nearest(a.species.id === 270 ? { x: 355, y: 169 } : a, 'water');
        if (!program?.id.startsWith('P-') && ['glide', 'drift', 'stroll', 'zigzag', 'circle'].includes(action)) {
            anchor = w.nav.near(anchor, mode, this.rng, mode === 'water' ? 36 : 24);
        }
        const occupied = w.residents.filter(b => b !== a && !airborne(b));
        let slot = findSlot(w, a, anchor, mode, occupied, 15);
        if (slot && ['P-12', 'P-11'].includes(program?.id ?? '') && w.nav.isWater(slot.goal))
            return false;
        if (slot && program?.id === 'P-20' && !w.nav.isWater(slot.goal))
            return false;
        if (!slot && ['roots', 'sun', 'bank', 'moon', 'sleep'].includes(action))
            slot = findSlot(w, a, a, mode, occupied);
        const job = { a, action, path: slot?.path ?? [], goal: slot?.goal ?? a, left: program?.length ?? pauseByAction[action] ?? 8, stage: 0, program };
        if (program?.id === 'P-52') {
            // Only water real, visible flowers within reach of the chosen spot.
            job.bloom = w.map.flowers.flatMap(([x, y], i) => {
                const d = distance(job.goal, { x, y });
                return d >= 16 && d <= 48 && blossom(w, i) === 'open' &&
                    openLine(w.nav, job.goal, { x, y }, false) ? [{ x, y }] : [];
            }).sort((p, q) => distance(p, job.goal) - distance(q, job.goal))[0];
            if (!job.bloom)
                return false;
        }
        if (action === 'forage' || action === 'gift') {
            if (wet)
                return false;
            const drop = action === 'gift' && this.gifts.find(g => !g.owner && !g.carrying && distance(g, a) < 110);
            if (drop) {
                const path = routeTo(w, a, drop, 'land', 17);
                if (!path)
                    return false;
                drop.owner = a.uid;
                job.path = path;
                job.goal = drop;
                job.gift = drop;
                job.stage = program?.id === 'P-01' ? 1 : 3;
            }
            else {
                if (action === 'gift' && (this.gifts.length >= 2 || [...this.solos.values()].some(p => p.action === 'gift')))
                    return false;
                const i = this.trees(w, a).find(i => visitTree(a, i, w.nav));
                if (i === undefined)
                    return false;
                if (action === 'forage' && !program) {
                    this.nextActor.set(a.uid, w.time + 50);
                    this.completed.add('B' + String(a.species.id).padStart(4, '0') + (profiles[a.species.id]?.[0] === 'forage' ? 'a' : 'b'));
                    return true;
                }
                job.tree = i;
                job.path = a.path;
            }
        }
        else if (!slot)
            return false;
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
    ordinaryBite(w, a) {
        a.effortAt = w.time;
        const id = a.species.id;
        if (a.snack)
            this.notice(w, a, 'fruit', 'Orchard bite', a);
        if (![25, 653].includes(id) || w.cfg.events <= 0 || w.cfg.density <= 0 || w.specials.busy || this.busy ||
            this.solos.size + this.airPrograms.size > 1 || (this.nextActor.get(a.uid) ?? 0) > w.time)
            return;
        this.nextActor.set(a.uid, w.time + 60);
        a.gesture = { key: 'Eat', started: a.age, duration: 2.3 };
        if (id === 25 && w.env.current.rain < .25) {
            const side = a.dir > 0 && a.dir < 4 ? 1 : -1;
            w.fx.add('spark', { x: a.x + side * 6, y: a.y - 7 }, 1.4);
        }
    }
    snack(a, snack) {
        a.snack = snack;
        setState(a, 'eat', 2.4);
    }
    removeGift(gift) {
        const i = gift ? this.gifts.indexOf(gift) : -1;
        if (i < 0)
            return undefined;
        const g = this.gifts.splice(i, 1)[0];
        return { tree: g.tree ?? 0, slot: g.slot ?? 0, kind: g.kind, origin: { x: g.x, y: g.y } };
    }
    advanceProgram(w, program, dt, apply) {
        program.elapsed += dt;
        while (program.cursor < program.beats.length && program.beats[program.cursor].at <= program.elapsed) {
            const index = program.cursor++;
            apply(program.beats[index], index);
        }
    }
    soloPose(w, job, dt) {
        const { a, action } = job;
        const wet = w.nav.isWater(a);
        if (job.stage === 0 || job.stage === 3) {
            const fx = !job.program && effectsByAction[action];
            if (fx)
                this.marker(w, a, fx);
            if (job.stage === 3 && this.gifts.includes(job.gift)) {
                const gift = job.gift;
                a.snack = this.removeGift(gift);
                job.left = 2.4;
                setState(a, 'eat', job.left);
                this.marker(w, a, 'heart');
            }
            else if (action === 'forage') {
                const snack = job.tree === undefined ? undefined : w.env.orchard.pick(job.tree, w.map.berries[job.tree]);
                a.berry = undefined;
                if (!snack)
                    return this.endSolo(w, job);
                this.snack(a, snack);
            }
            else if (action === 'gift' && job.stage !== 3) {
                const snack = job.tree === undefined ? undefined : w.env.orchard.pick(job.tree, w.map.berries[job.tree]);
                a.berry = undefined;
                if (!snack)
                    return this.endSolo(w, job);
                const friend = w.neighbors.deliveryPlace(w, a);
                const root = friend ?? siteFor(w, a, 'roots');
                const used = w.residents.filter(b => b !== a && !airborne(b));
                const target = findSlot(w, a, root, 'land', used, friend ? 30 : 11) ??
                    findSlot(w, a, { x: a.x + 18, y: a.y + 22 }, 'land', used, 11);
                job.gift = { id: this.uid++, ...snack, lifted: w.time, x: w.nav.nearest(a, 'land').x,
                    y: w.nav.nearest(a, 'land').y, left: 180, owner: a.uid, carrying: true };
                this.gifts.push(job.gift);
                job.path = target?.path ?? [];
                a.path = job.path;
                job.stage = 4;
                return;
            }
            else if (action === 'dive' && wet) {
                setState(a, 'submerge', job.left);
            }
            else {
                a.dance = action === 'dance' && a.species.id === 35;
                const sleep = ['sleep', 'sun', 'roots', 'hollow'].includes(action);
                setState(a, wet ? 'surface' : sleep && !job.program ? 'sleep' : 'look', job.left);
                if (action === 'moon' || action === 'bank')
                    facing(a, lake);
            }
            job.stage = 1;
        }
        if (job.stage === 4) {
            if (job.gift) {
                const dx = a.dir > 0 && a.dir < 4 ? 1 : -1;
                const patch = w.nav.nearest({ x: a.x + dx * 11, y: a.y + 3 }, 'land');
                job.gift.x = patch.x;
                job.gift.y = patch.y;
                facing(a, patch);
                job.gift.carrying = false;
                job.gift.owner = job.program?.id === 'P-01' ? a.uid : undefined;
            }
            if (!job.program)
                this.marker(w, a, 'heart');
            job.left = job.program?.length ?? 3;
            setState(a, 'look', job.left);
            job.stage = 1;
        }
        if (job.program) {
            this.advanceProgram(w, job.program, dt, (input, index) => {
                const beat = castBeat(w, job.program.id, a, input);
                if (job.program.id === 'P-20' && beat.cue === 'dip')
                    job.submerged = true;
                if (beat.cue === 'surface')
                    job.submerged = false;
                if (beat.cue === 'eat') {
                    const kind = this.removeGift(job.gift);
                    if (kind === undefined)
                        return;
                    this.snack(a, kind);
                }
                applyBeat(w, a, beat, job.bloom);
                const previous = job.object;
                if (beat.cue === 'object') {
                    const site = dailyHabits[a.species.id]?.[0];
                    job.object = keepsake(w, a, index, site === 'leaf' ? 'leaf' :
                        site === 'stone' || job.program.id === 'P-19' ? 'pebble' : 'twig', job.object);
                }
                if (beat.cue === 'step') {
                    const used = w.residents.filter(b => b !== a && !airborne(b));
                    const neighbor = ['near', 'trail', 'rally'].includes(beat.motion ?? '') ? used.filter(b => distance(a, b) < 70 && (a.species.id !== 517 || b.state === 'sleep')).sort((p, q) => distance(a, p) - distance(a, q))[0] : undefined;
                    const peer = neighbor && { a: neighbor, path: [], goal: neighbor };
                    const next = beat.motion ? directLeg(w, job, beat, used, job.goal, peer, job.object, job.program.id) : nextStep(w, a, used, index);
                    if (next?.path.length) {
                        job.path = next.path;
                        job.signalLeg = { from: { x: a.x, y: a.y }, beat };
                    }
                }
                else {
                    const localEffect = beat.effect === 'ripple' ? w.nav.isWater(a) : ['note', 'sonar', 'spark', 'glow'].includes(beat.effect ?? '');
                    const movedObject = job.object && (!previous || distance(previous, job.object) > 1);
                    this.signalBeat(w, a, job.program, beat, !!movedObject || localEffect);
                }
            });
        }
        if (action === 'hollow') {
            const atHollow = distance(a, siteFor(w, a, 'hollow')) < 12;
            if (atHollow)
                a.shelterAlpha = 1 - .92 * Math.min(1, (17 - job.left) * .65, job.left * .65);
        }
        job.left -= dt;
        // A bite has its own 2.4-second timeline, even in a longer foraging routine.
        if (a.state !== 'eat')
            a.timeLeft = job.left;
        if (job.left <= 0)
            this.endSolo(w, job, true);
    }
    travel(w, a, path, dt, pace, direction) {
        a.path = path;
        if (path.length) {
            setState(a, w.nav.isWater(a) ? direction.submerged ? 'submerge' : 'swim' : 'walk', 10);
            let speed = pace * (direction.pace ?? 1);
            if (this.scene?.walk && this.scene.players.some(p => p.a === a))
                speed = walkSpeed(this.scene.walk, this.scene.players, a);
            const swimmers = this.scene?.players;
            if (swimmers && ['P-08', 'P-13', 'P-15', 'P-20', 'P-30', 'P-31', 'P-38', 'P-41', 'P-44', 'P-48', 'P-50', 'P-51'].includes(this.scene.id) && this.scene.cue >= 0 && w.nav.isWater(a) && swimmers.some(p => p.a === a)) {
                const end = path[0], segment = distance(a, end);
                const f = Math.min(1, dt * speed / Math.max(.001, segment));
                const next = { x: a.x + (end.x - a.x) * f, y: a.y + (end.y - a.y) * f };
                const blocked = swimmers.some(({ a: b }) => {
                    if (a === b || b.flight || !w.nav.isWater(b))
                        return false;
                    const gap = Math.min(21, (a.species.size + b.species.size) * .35 + 2);
                    return distance(next, b) < gap && distance(next, b) < distance(a, b);
                });
                if (blocked)
                    speed = 0;
            }
            if (speed)
                advanceRoute(w, a, dt, speed);
            if (!path.length && !direction.submerged)
                setState(a, w.nav.isWater(a) ? 'surface' : 'look', 4);
            if (direction.holdHeading) {
                a.dir = direction.holdHeading;
                a.swimDir = direction.holdHeading;
            }
        }
        const depth = w.nav.isWater(a) ? a.state === 'submerge' ? a.species.id === 134 ? .72 : .94 : .21 : 0;
        a.depth += clamp(depth - a.depth, -dt * .5, dt * .38);
    }
    control(w, a, dt) {
        if (a.flight)
            return false;
        if (this.witnesses.control(w, a, dt))
            return true;
        const solo = this.solos.get(a.uid);
        const player = this.scene?.players.find(p => p.a === a);
        if (!solo && !player)
            return false;
        a.visitLeft -= dt;
        const path = solo?.path ?? player.path;
        const pace = clamp(w.cfg.speed, .63, 1.3) * (solo?.action === 'drift' ? .73 : 1);
        // Record the soles and fins on simulation ticks. Blocked movement
        // leaves no prints and an interrupted scene takes its trail with it.
        if (player?.tracks && path.length) {
            const last = player.tracks.at(-1), step = this.scene.id === 'P-37' ? 6 : 2;
            if (!last || distance(a, last) >= step) {
                player.tracks.push({ x: a.x, y: a.y, at: this.scene.age });
                if (player.tracks.length > 24)
                    player.tracks.shift();
            }
        }
        this.travel(w, a, path, dt, (a.species.speed + (player ? 4 : 1)) * pace, solo ?? player);
        if (solo?.signalLeg && solo.program && distance(a, solo.signalLeg.from) >= 3) {
            this.signalBeat(w, a, solo.program, solo.signalLeg.beat, true);
            solo.signalLeg = undefined;
        }
        if (a.state === 'eat') {
            a.timeLeft -= dt;
            if (a.timeLeft <= 0)
                setState(a, 'look', 3);
        }
        const held = this.scene?.gift;
        if (held?.carrying && held.owner === a.uid) {
            held.x = a.x;
            held.y = a.y;
        }
        if (solo) {
            if (solo.gift?.carrying) {
                solo.gift.x = a.x;
                solo.gift.y = a.y;
            }
            if (!path.length)
                this.soloPose(w, solo, dt);
        }
        return true;
    }
    startMoment(w, actors, id) {
        const a = actors[0];
        const moment = moments[id];
        if (!a || !moment.leads.includes(a.species.id) || !fits(w, id, a))
            return false;
        if (moment.reach) {
            const b = actors[1];
            if (!b || b === a || b.flight || !moment.partners?.includes(b.species.id) ||
                distance(a, b) > moment.reach || !openLine(w.nav, a, b, moment.context === 'water'))
                return false;
        }
        if (moment.context === 'water' && actors.some(b => b.flight || !w.nav.isWater(b)))
            return false;
        if (id === 'P-35' && (!actors[1] || w.nav.isWater(actors[1]) || distance(a, actors[1]) > 75 ||
            a.flight && a.age > a.flight.first + a.flight.pause))
            return false;
        let anchor = momentOrigin(w, id, a);
        if (id === 'P-23' && !actors.slice(1).some(b => this.recentScare(b)))
            return false;
        if (id === 'P-04' && anchor && distance(a, anchor) > 85)
            return false;
        if (id === 'P-03' && actors[0].species.id === 313 && actors[1]?.species.id === 314)
            actors = [actors[1], actors[0], ...actors.slice(2)];
        const extra = thirdFor(w, id, actors, b => this.eligible(b, w, true));
        if (extra && this.startPair(w, [...actors, extra], moment.style, id, anchor))
            return true;
        if (id === 'P-01') {
            const gift = this.gifts.find(g => !g.owner && !g.carrying && distance(g, a) <= 68 && !w.nav.isWater(g));
            if (gift && this.startPair(w, actors, moment.style, id, gift)) {
                gift.owner = a.uid;
                this.scene.gift = gift;
                return true;
            }
            const tree = this.trees(w, a)[0];
            if (tree === undefined || this.gifts.length >= 2)
                return false;
            const [x, y] = w.map.berries[tree];
            if (distance(a, { x, y }) > 72)
                return false;
            anchor = { x: x + 5, y: y + 10 };
        }
        return this.startPair(w, actors, moment.style, id, anchor);
    }
    startPair(w, actors, style, id, anchor) {
        if (this.scene || actors.length < 1 || actors.some(a => !this.eligible(a, w, true)))
            return false;
        if ((style === 'dance' && !w.env.fullMoon) || (style === 'fireflies' && !(w.env.hour >= 18 || w.env.hour < 6)))
            return false;
        const key = priorityMoments[id] ?? id;
        if (actors[1] && !this.castAvailable(key, actors[0], actors[1], w.time))
            return false;
        if (key === 'P-22' && this.hourCalled === w.env.lastHourChange)
            return false;
        const special = weatherBeats[key] ?? community[key] ?? shared[key];
        const school = key === 'G-15' ? schoolPass(w, actors) : undefined;
        if (key === 'G-15' && !school)
            return false;
        const beats = school?.beats ?? special;
        const seconds = beats ? (key === 'G-25' ? 32 : key === 'G-13' ? 9 : Math.max(17, (beats.at(-1)?.at ?? 0) + 3)) : timeByStyle[style] ?? 15;
        const program = beats ? sid(id, beats, school?.length ?? seconds) : sceneProgram(key, style, seconds);
        const airLimit = Math.min(...actors.map(flightRemaining)) - .5;
        if (program && Number.isFinite(airLimit)) {
            if (airLimit < 3)
                return false;
            const contact = key === 'P-04' && actors[1]?.flight ? orchardWindow(actors[0], actors[1], Math.min(20, airLimit)) : airLimit;
            if (contact < 2.5)
                return false;
            if ((key.startsWith('P-') || key.startsWith('G-')) && contact < (program.beats.at(-1)?.at ?? 0) + 1.5) {
                // A passing flyer has time for one call and reply. Keep the two perceptibly apart.
                const ratio = Math.min(1, (contact - .8) / Math.max(1, program.beats.at(-1)?.at ?? 1));
                program.beats = program.beats.map(b => ({ ...b, at: b.at * ratio,
                    span: b.span === undefined ? undefined : b.span * ratio }));
            }
            else if (airLimit < (program.beats.at(-1)?.at ?? 0) + 1.5)
                return false;
            program.length = Math.min(program.length, airLimit);
        }
        const aquatic = actors.some(a => w.nav.isWater(a) && !airborne(a));
        const dry = actors.some(a => !w.nav.isWater(a) && !airborne(a));
        const origin = anchor ?? groupAnchor(w, key, actors) ?? (aquatic && dry ? shore : style === 'moon' || style === 'dance' ? moonBank :
            { x: actors.reduce((n, a) => n + a.x, 0) / actors.length, y: actors.reduce((n, a) => n + a.y, 0) / actors.length });
        const players = [];
        const named = key.startsWith('P-');
        const actInPlace = named || ['G-01', 'G-03', 'G-04', 'G-08', 'G-09', 'G-12', 'G-13', 'G-14', 'G-15', 'G-16', 'G-17', 'G-19', 'G-20', 'G-21', 'G-22', 'G-28', 'G-29', 'G-30'].includes(key);
        const strangers = w.residents.filter(a => !actors.includes(a) && !airborne(a));
        for (const a of actors) {
            if (a.flight) {
                if (distance(a, origin) > 125)
                    return false;
                const leader = players[0]?.a;
                const sameDirection = leader?.flight && Math.sign(leader.flight.to.x - leader.flight.from.x) ===
                    Math.sign(a.flight.to.x - a.flight.from.x);
                const offset = sameDirection ? { x: clamp(leader.x + (leader.dir >= 5 ? 26 : -26) - a.x, -12, 12),
                    y: clamp(leader.y + 13 - a.y, -9, 9) } : undefined;
                players.push({ a, path: [], goal: a, offset });
                continue;
            }
            const wet = w.nav.isWater(a);
            const mode = wet ? 'water' : 'land';
            const buffer = ['rays', 'wake'].includes(style) ? 27 : 15;
            const other = [...strangers, ...actors.filter(b => b !== a && !airborne(b)), ...players.map(p => p.goal)];
            if (id === 'C-E06') {
                const slot = this.fireSeat(w, a, origin, strangers, players);
                if (!slot)
                    return false;
                players.push({ a, ...slot });
                continue;
            }
            if (key === 'G-24') {
                const claimed = players.map(p => p.tree);
                const near = this.trees(w, a).filter(i => Math.hypot(w.map.berries[i][0] - origin.x, w.map.berries[i][1] - origin.y) < 60);
                const tree = near.find(i => !claimed.includes(i)) ?? near.find(i => branches.length - w.env.orchard.crops[i].picked > claimed.filter(k => k === i).length);
                // One visitor can wait alongside while the first takes the last fruit.
                if (tree === undefined && !players.length)
                    return false;
                const [x, y] = w.map.berries[tree ?? players[0].tree];
                const side = claimed.includes(tree) || tree === undefined ? -1 : 1;
                // Two lower branches can be reached from opposite sides of the
                // same crown. A guest without a fruit leaves that place free.
                const offsets = [[7 * side, 9], [14 * side, 6], [-13 * side, 7], [0, 15]];
                let slot;
                for (const [dx, dy] of offsets) {
                    const trial = findSlot(w, a, { x: x + dx, y: y + dy }, 'land', other, 11, 12);
                    if (trial && distance(trial.goal, { x, y }) <= (tree === undefined ? 37 : 24)) {
                        slot = trial;
                        break;
                    }
                }
                if (!slot)
                    return false;
                players.push({ a, ...slot, tree });
                continue;
            }
            if (lakeReply(key)) {
                const neighbors = [...strangers, ...actors.filter(b => b !== a && !airborne(b)), ...players.map(q => q.goal)];
                const ownSide = key === 'G-18' ? w.nav.nearest(origin, wet ? 'water' : 'land') : undefined;
                const opening = clearOpening(w, a, neighbors, ownSide);
                if (!opening)
                    return false;
                players.push({ a, ...opening });
                continue;
            }
            if ((actInPlace || actors.some(b => b.flight) && key.startsWith('G-')) && (players.length > 0 || !anchor) && (!largeSwimmer(a.species.id) || wideWater(w, a))) {
                // Witnesses first notice the initiator from their own side of the clearing.
                players.push({ a, path: [], goal: { x: a.x, y: a.y } });
                continue;
            }
            const around = aquatic && dry ? wet ? { x: origin.x + 21, y: origin.y + 4 } : { x: origin.x - 12, y: origin.y + 10 } : origin;
            const slot = findSlot(w, a, around, mode, other, 11, buffer) ??
                (distance(a, origin) < 64 ? findSlot(w, a, a, mode, other, 6, buffer) : undefined);
            if (!slot)
                return false;
            players.push({ a, ...slot });
        }
        const walk = landDuet(key) ? planSharedWalk(w, actors, key) : undefined;
        if (landDuet(key) && !walk)
            return false;
        const leaf = key === 'G-28' ? planLeafPass(w, actors, this.traces) : undefined;
        if (key === 'G-28' && !leaf)
            return false;
        if (leaf?.existing) {
            const index = this.traces.findIndex(t => t === leaf.existing);
            if (index !== -1)
                this.traces.splice(index, 1);
        }
        if (key === 'P-37')
            players[0].tracks = [];
        if (key === 'P-44')
            for (const p of players)
                p.tracks = [];
        for (const p of players)
            p.resume = p.a.path.at(-1) ?? { x: p.a.x, y: p.a.y };
        for (const { a, path, tree } of players) {
            if (!a.flight) {
                a.path = path;
                a.partner = undefined;
                a.snack = undefined;
                a.berry = tree;
                setState(a, path.length ? 'walk' : 'look', 12);
            }
        }
        if (key === 'P-22')
            this.hourCalled = w.env.lastHourChange;
        this.scene = { walk, leaf, object: leaf?.object, episode: ++this.episode, players, style, id, seconds: walk?.deadline ?? program?.length ?? seconds, age: 0,
            approaching: 0, cue: -1, origin, farewell: false, program };
        this.lastShared = w.time;
        this.tracePair(w, this.scene, 'candidate');
        if (players.some(p => p.path.length))
            this.tracePair(w, this.scene, 'route');
        return true;
    }
    tracePair(w, s, stage, actor, reason) {
        this.observe?.({ time: w.time, episode: s.episode, stage, family: s.program?.id ?? s.id, source: s.players[0].a,
            actor, kind: s.signal ?? s.style, point: { x: s.origin.x, y: s.origin.y }, reason,
            exact: !!actor && !!s.program && isExactCast(s.program.id, s.players[0].a.species.id, actor.species.id) });
    }
    releasePair(w, scene, completed) {
        let consequence = false;
        if (completed && scene.responded?.size && scene.players[1]) {
            const key = this.duet(scene.program?.id ?? scene.id, scene.players[0].a, scene.players[1].a);
            this.performedTogether.delete(key);
            this.performedTogether.set(key, w.time);
            if (this.performedTogether.size > 32)
                this.performedTogether.delete(this.performedTogether.keys().next().value);
            const [a, b] = scene.players;
            const family = scene.program?.id ?? scene.id;
            const cast = [a.a.species.id, b.a.species.id].sort((x, y) => x - y).join('/');
            this.castHistory.delete(cast);
            this.castHistory.set(cast, w.time);
            if (this.castHistory.size > 48)
                this.castHistory.delete(this.castHistory.keys().next().value);
            const story = family + '/' + cast, last = this.castStories.get(story);
            this.castStories.delete(story);
            this.castStories.set(story, { at: w.time, repeats: last && w.time - last.at < 3600 ? Math.min(3, last.repeats + 1) : 1 });
            if (this.castStories.size > 64)
                this.castStories.delete(this.castStories.keys().next().value);
        }
        this.leaveTrace(w, scene.object);
        for (const { a, resume } of scene.players) {
            a.gesture = undefined;
            a.berry = undefined;
            if (!a.flight && !['hide', 'depart'].includes(a.state)) {
                a.path = [];
                a.dance = false;
                if (completed && scene.id === 'G-30' && a === scene.players[0].a && a.visitLeft < 46) {
                    depart(a, w.nav, w.rng);
                    consequence = true;
                    continue;
                }
                const wet = w.nav.isWater(a);
                if (completed && lingering(scene.id, scene.style) && a.visitLeft > 8) {
                    const duration = Math.min(a.visitLeft - 1, 34 + a.uid % 21);
                    setState(a, wet ? 'surface' : a.state === 'sleep' ? 'sleep' : 'rest', duration);
                    a.socialLeft = Math.max(a.socialLeft, duration);
                    this.nextActor.set(a.uid, w.time + duration);
                    consequence = true;
                }
                else {
                    if (resume && a.visitLeft > 4)
                        a.path = routeTo(w, a, resume, a.mode, 34) ?? [];
                    setState(a, a.path.length ? wet ? 'swim' : 'walk' : wet ? 'surface' : 'idle', 2);
                    if (completed && a.path.length)
                        consequence = true;
                }
            }
            this.nextActor.set(a.uid, Math.max(this.nextActor.get(a.uid) ?? 0, w.time + (completed ? 18 : 4)));
            this.nextPair.set(a.uid, w.time + (completed ? this.rng.between(48, 96) : this.rng.between(6, 14)));
        }
        if (completed && (consequence || scene.object || scene.gift))
            this.tracePair(w, scene, 'consequence');
        this.tracePair(w, scene, completed ? 'finish' : 'abort', undefined, completed ? undefined : 'interrupted');
        if (scene.gift) {
            scene.gift.owner = undefined;
            scene.gift.carrying = false;
        }
        if (completed) {
            this.completed.add(scene.id);
            if (scene.program && scene.program.id !== scene.id)
                this.completed.add(scene.program.id);
        }
        this.scene = undefined;
    }
    procession(w, scene, far) {
        const walkers = scene.players.filter(p => !p.a.flight);
        const sign = scene.cue % 2 ? -1 : 1;
        for (const axis of ['x', 'y']) {
            const routes = walkers.map(p => {
                const wet = w.nav.isWater(p.a);
                const goal = w.nav.nearest({ ...p.a, [axis]: p.a[axis] + far * sign }, wet ? 'water' : 'land');
                return routeTo(w, p.a, goal, wet ? 'water' : 'land', 5);
            });
            if (routes.length && routes.every(path => path?.length)) {
                walkers.forEach((p, i) => { p.path = routes[i]; });
                return true;
            }
        }
        return false;
    }
    stepPair(w, dt) {
        const s = this.scene;
        if (!s)
            return;
        if (s.players.some(({ a }) => !w.residents.includes(a) || ['hide', 'depart'].includes(a.state))) {
            this.releasePair(w, s, false);
            return;
        }
        if (s.cue === -1) {
            s.approaching += dt;
            if (s.approaching > 18)
                return this.releasePair(w, s, false);
            if (s.id === 'C-E06' ? s.players[0].path.length : s.players.some(p => p.path.length))
                return;
            this.tracePair(w, s, 'arrival');
            s.cue = 0;
            const first = s.players[0].a;
            for (const { a } of s.players) {
                if (a.flight || a.path.length)
                    continue;
                if (a !== first && s.program)
                    continue;
                facing(a, s.style === 'moon' ? lake : a === first ? s.players[1]?.a ?? lake : first);
                const sleep = !s.program?.id.startsWith('P-') && (['nap', 'sun', 'lullaby'].includes(s.style) && (s.style !== 'lullaby' || a.species.id !== 39) ||
                    s.style === 'sentry' && a !== first);
                setState(a, w.nav.isWater(a) ? 'surface' : sleep ? 'sleep' : 'look', s.seconds);
            }
            if (['G-02', 'G-24', 'P-01'].includes(s.id)) {
                if (!this.offerFruit(w, s))
                    return this.releasePair(w, s, false);
            }
            else if (s.style === 'gift')
                this.sceneGift(w, s);
            if (s.style === 'fire' && this.event?.fire) {
                this.event.fire.kindled = 0;
            }
        }
        if (s.leaf) {
            s.cue = 1;
            s.age += dt;
            const stage = stepLeafPass(w, s.leaf, s.players, s.age, dt);
            if (stage === 'signal') {
                s.signal = 'object';
                this.tracePair(w, s, 'signal', s.players[0].a);
            }
            else if (stage === 'response') {
                const b = s.players[1].a;
                (s.responded ??= new Set()).add(b.uid);
                this.tracePair(w, s, 'response', b);
                w.neighbors.remember(w, s.players[0].a, b);
            }
            else if (stage === 'finish' || stage === 'abort') {
                this.releasePair(w, s, stage === 'finish');
            }
            return;
        }
        if (s.walk) {
            s.cue = 1 + s.walk.leg;
            s.age += dt;
            const stage = stepSharedWalk(s.walk, s.players, s.age);
            if (stage === 'finish' || stage === 'abort')
                this.releasePair(w, s, stage === 'finish');
            else if (stage === 'signal') {
                const actor = s.players[s.walk.lead].a;
                s.signal = 'step';
                this.tracePair(w, s, 'signal', actor);
            }
            else if (stage === 'response') {
                const actor = s.players[1 - s.walk.lead].a;
                (s.responded ??= new Set()).add(actor.uid);
                this.tracePair(w, s, 'response', actor);
                w.neighbors.remember(w, s.players[s.walk.lead].a, actor);
            }
            else if (stage === 'consequence')
                this.tracePair(w, s, 'consequence');
            return;
        }
        if (s.offer && this.presentFruit(w, s, dt))
            return;
        const turn = Math.floor(s.age / 4) + 1;
        if (s.style === 'fire' && this.event?.fire) {
            this.stepFire(w, s, dt);
            return;
        }
        if (s.program) {
            this.advanceProgram(w, s.program, dt, (input, index) => {
                const p = s.players[input.role ?? 0] ?? (s.program.id === 'P-11' && input.role === 2 ? s.players[1] : undefined);
                if (!p)
                    return;
                const other = s.players.find(q => q !== p);
                const before = { dir: p.a.dir, swimDir: p.a.swimDir, state: p.a.state, gesture: p.a.gesture,
                    path: p.path, dance: p.a.dance, offset: p.offset, fruit: p.a.snack };
                let beat = castBeat(w, s.program.id, p.a, input);
                // Fix the dig site between the actual footprints once the approach ends.
                if (s.id === 'P-47' && !beat.role && beat.cue === 'look' && other)
                    s.origin = { x: (p.a.x + other.a.x) / 2, y: (p.a.y + other.a.y) / 2 };
                if (s.id === 'G-13' && beat.role && !p.a.flight && beat.effect === 'note')
                    beat = { ...beat, cue: 'look', effect: undefined, face: 'partner' };
                if (beat.effect === 'dream') {
                    const sleeper = s.players.find(q => q !== p && q.a.state === 'sleep')?.a;
                    if (sleeper && distance(sleeper, p.a) < 70)
                        w.fx.add('dream', { x: sleeper.x, y: sleeper.y - sleeper.species.size }, 2.4, .75);
                    return;
                }
                if (s.program.id === 'P-20' && beat.cue === 'dip')
                    p.submerged = true;
                if (beat.cue === 'surface')
                    p.submerged = false;
                if (beat.cue === 'eat' && s.offer) {
                    if (s.offer.eater !== p.a.uid)
                        return;
                    const gift = s.gift;
                    if (!gift || gift.owner !== p.a.uid || distance(gift, p.a) > 23)
                        return;
                    const picked = this.removeGift(gift);
                    if (!picked)
                        return;
                    facing(p.a, gift);
                    this.snack(p.a, picked);
                }
                else if (beat.cue === 'eat' && p.tree !== undefined) {
                    const snack = w.env.orchard.pick(p.tree, w.map.berries[p.tree]);
                    p.a.berry = undefined;
                    if (snack)
                        this.snack(p.a, snack);
                }
                applyBeat(w, p.a, beat, other?.a);
                if (s.id === 'G-13' && p !== s.players[0] && input.effect === 'note' && !p.a.flight && other) {
                    const path = listenerPath(w, p.a, other.a, other.a);
                    if (path) {
                        p.path = path;
                        p.goal = path.at(-1);
                    }
                }
                if (s.id === 'G-20' && beat.role && s.object)
                    facing(p.a, s.object);
                if (s.id === 'G-25' && s.age >= 15 && p === s.players[0] && w.env.current.rain < .25) {
                    const open = nextStep(w, p.a, w.residents.filter(a => a !== p.a), index, p.resume);
                    if (open)
                        p.path = open.path;
                }
                if (beat.pose === 'Pose' && p.a.species.id === 393 || beat.cue === 'eat')
                    p.a.effortAt = w.time;
                if (beat.cue === 'object' && !['P-04', 'P-05', 'P-24'].includes(s.program.id))
                    s.object = keepsake(w, p.a, index, ['G-01', 'G-28'].includes(s.id) ? 'leaf' :
                        p.a.species.id === 501 || s.id === 'P-19' ? 'pebble' : 'twig', s.object);
                if (beat.cue === 'ashore' && p.a.mode === 'amphibious' && w.nav.isWater(p.a)) {
                    const used = [...w.residents.filter(a => a !== p.a && !airborne(a)), ...s.players.filter(q => q !== p).map(q => q.goal)];
                    const target = w.nav.nearest({ x: s.origin.x - 16, y: s.origin.y + 5 }, 'land');
                    const next = findSlot(w, p.a, target, 'amphibious', used, 8, 13);
                    if (next && !w.nav.isWater(next.goal)) {
                        p.goal = next.goal;
                        p.path = next.path;
                    }
                }
                if (beat.destination && s.id === 'G-15') {
                    // A passing detour can leave a swimmer behind the planned bend.
                    // Check the next leg from its actual position before cutting across.
                    p.goal = beat.destination;
                    p.path = clearWater(w.nav, p.a, p.goal) ? [p.goal] : routeTo(w, p.a, p.goal, 'water', 12) ?? [];
                    p.pace = beat.pace;
                }
                else if (beat.cue === 'step') {
                    const used = [...w.residents.filter(a => a !== p.a && !airborne(a)), ...s.players.filter(q => q !== p).map(q => q.goal)];
                    const anchor = s.id === 'G-30' && p === s.players[0] ?
                        w.nav.route(p.a, w.nav.portals[p.a.lane].slice().sort((a, b) => distance(p.a, a) - distance(p.a, b))[0], w.nav.isWater(p.a) ? 'water' : 'land').at(1) : s.id === 'G-28' ? s.object : undefined;
                    const lake = lakeReply(s.program.id);
                    const step = lake ? lakeReplyLeg(w, s.program.id, p.a, beat, other?.a, used) :
                        beat.motion ? directLeg(w, p, beat, used, s.origin, other, s.object, s.program.id) :
                            nextStep(w, p.a, used, index, groupStep(w, s, p, beat) ?? anchor);
                    if (lake && step)
                        p.pace = beat.pace ?? 1;
                    if (step) {
                        p.goal = step.goal;
                        p.path = step.path;
                    }
                }
                if (p === s.players[0] && !s.signal) {
                    const kind = stimulus(beat) ?? (beat.face ? 'step' : undefined);
                    if (kind) {
                        s.signal = kind;
                        this.notice(w, p.a, kind, s.program.id, p.a, s.episode);
                    }
                }
                else if (p !== s.players[0] && s.signal && !s.responded?.has(p.a.uid)) {
                    const turned = !p.a.flight && w.nav.isWater(p.a) ? before.swimDir !== p.a.swimDir : before.dir !== p.a.dir;
                    const acted = turned || before.state !== p.a.state || before.gesture !== p.a.gesture ||
                        before.path !== p.path || before.dance !== p.a.dance || before.fruit !== p.a.snack ||
                        before.offset?.x !== p.offset?.x || before.offset?.y !== p.offset?.y;
                    if (acted) {
                        (s.responded ??= new Set()).add(p.a.uid);
                        this.tracePair(w, s, 'response', p.a);
                        w.neighbors.remember(w, s.players[0].a, p.a);
                    }
                }
            });
            s.cue = Math.max(1, s.program.cursor);
        }
        else if (s.cue < turn) {
            s.cue = turn;
            const a = s.players[(turn - 1) % s.players.length].a;
            if (s.style === 'dance') {
                for (const p of s.players)
                    p.a.dance = p.a === a && a.species.id === 35;
            }
            this.marker(w, a, w.nav.isWater(a) && s.style === 'chorus' ? 'ripple' : cues[s.style]);
            if (s.gift && turn === 3 && this.gifts.includes(s.gift)) {
                const recipient = s.players[1]?.a;
                if (recipient && distance(recipient, s.gift) < 14) {
                    recipient.snack = this.removeGift(s.gift);
                    setState(recipient, 'eat', 2.4);
                    this.marker(w, recipient, 'heart');
                }
            }
            if (turn > 1 && migratingStyles.includes(s.style) && !s.players.some(p => p.path.length))
                this.procession(w, s, ['school', 'rays'].includes(s.style) ? 18 : 10);
        }
        if (s.id === 'G-30' && s.age >= 12)
            s.farewell = true;
        if (!s.program && !s.farewell && s.age >= s.seconds - 6 && (s.players.some(p => p.a.visitLeft < 15) ||
            ['affection', 'air', 'float'].includes(s.style))) {
            s.farewell = true;
            const departing = s.players.find(p => !p.a.flight && p.a.visitLeft < 15);
            if (departing && !s.players.some(p => p.path.length)) {
                const end = w.nav.portals[departing.a.lane].reduce((best, p) => distance(p, departing.a) < distance(best, departing.a) ? p : best);
                for (const p of s.players) {
                    if (p.a.flight)
                        continue;
                    const sea = w.nav.isWater(p.a);
                    const route = w.nav.route(p.a, end, sea ? 'water' : 'land');
                    p.path = route.slice(0, p === departing ? 2 : 1);
                }
            }
            for (const { a } of s.players)
                this.marker(w, a, 'farewell');
        }
        s.age += dt;
        if (s.age >= s.seconds)
            this.releasePair(w, s, true);
    }
    offerFruit(w, s) {
        const [giver, guest] = s.players;
        if (!giver || !guest)
            return false;
        const donor = giver.a, visitor = guest.a, loose = s.gift;
        const tree = giver.tree ?? this.trees(w, donor).find(i => {
            const [x, y] = w.map.berries[i];
            return distance(donor, { x, y }) <= 26;
        });
        if (!loose && (tree === undefined || this.gifts.length >= 2))
            return false;
        const places = offerPlaces(w, donor, visitor, loose ?? donor, !!loose);
        if (!places)
            return false;
        if (!loose && tree !== undefined) {
            const snack = w.env.orchard.pick(tree, w.map.berries[tree]);
            if (!snack)
                return false;
            s.gift = { id: this.uid++, ...snack, x: donor.x, y: donor.y, left: 180, owner: donor.uid, carrying: true, lifted: w.time };
            this.gifts.push(s.gift);
        }
        let eater = s.id === 'P-01' ? donor : visitor;
        if (s.id === 'G-24' && guest.tree !== undefined) {
            // The second diner is still at its own reserved branch. If it can
            // eat there, the donor keeps the fruit it carries to the clearing.
            const own = w.env.orchard.pick(guest.tree, w.map.berries[guest.tree]);
            if (own) {
                this.snack(visitor, own);
                if (own.origin)
                    facing(visitor, own.origin);
                eater = donor;
            }
        }
        giver.tree = guest.tree = undefined;
        donor.berry = visitor.berry = undefined;
        giver.path = places.carry;
        donor.path = giver.path;
        if (visitor.state !== 'eat')
            facing(visitor, donor);
        s.offer = { place: places.fruit, approach: places.approach, step: 'carry', hold: 0, eater: eater.uid };
        return true;
    }
    presentFruit(w, s, dt) {
        const o = s.offer, gift = s.gift, [giver, guest] = s.players;
        if (o.step === 'carry') {
            if (giver.path.length || guest.a.state === 'eat')
                return true;
            Object.assign(gift, o.place, { carrying: false, owner: o.eater });
            facing(giver.a, gift);
            facing(guest.a, gift);
            o.step = 'display';
        }
        if (o.step === 'display') {
            o.hold += dt;
            if (o.hold < 3.25)
                return true;
            guest.path = o.approach;
            guest.a.path = guest.path;
            o.step = 'approach';
        }
        if (guest.path.length)
            return true;
        if (s.age === 0) {
            facing(giver.a, gift);
            facing(guest.a, gift);
        }
        return false;
    }
    sceneGift(w, s) {
        const donor = s.players[0].a;
        if (this.gifts.length >= 2 || !collectors.includes(donor.species.id))
            return;
        const tree = w.map.berries.findIndex(([x, y], i) => distance(donor, { x, y }) < 21 &&
            w.env.orchard.ready(i) && !w.residents.some(a => a.berry === i));
        if (tree < 0)
            return;
        const snack = w.env.orchard.pick(tree, w.map.berries[tree]);
        const recipient = s.players[1];
        if (!snack || !recipient)
            return;
        const p = w.nav.nearest({ x: (donor.x + recipient.a.x) / 2, y: (donor.y + recipient.a.y) / 2 }, 'land');
        const reachable = routeTo(w, recipient.a, p, 'land', 4);
        const gift = { id: this.uid++, ...p, ...snack, left: 180, owner: reachable ? recipient.a.uid : undefined };
        this.gifts.push(gift);
        s.gift = gift;
        if (reachable) {
            recipient.path = reachable;
        }
    }
    airMotion(w, a, dt) {
        if (!visible(a) || w.cfg.events <= 0 || w.cfg.density <= 0)
            return;
        if (this.witnesses.air(w, a))
            return;
        const profile = profiles[a.species.id];
        if (profile && a.age >= 2.5 && !this.airCue.has(a.uid)) {
            this.airCue.set(a.uid, w.time);
            this.completed.add('B' + String(a.species.id).padStart(4, '0') + 'a');
        }
        else if (profile && w.time > (this.airCue.get(a.uid) ?? w.time) + 3.5 && this.airCue.get(a.uid) !== Infinity) {
            this.completed.add('B' + String(a.species.id).padStart(4, '0') + 'b');
            this.airCue.set(a.uid, Infinity);
        }
        const program = this.airPrograms.get(a.uid);
        if (program) {
            this.advanceProgram(w, program, dt, input => {
                const beat = castBeat(w, program.id, a, input);
                applyBeat(w, a, beat);
                if (beat.motion) {
                    const previous = { a, goal: a, path: [], offset: program.offset };
                    directLeg(w, previous, beat, [], habitSite(w, a));
                    program.offset = previous.offset;
                }
                this.signalBeat(w, a, program, beat, ['sonar', 'note', 'glow', 'spark'].includes(beat.effect ?? ''));
            });
            if (program.elapsed >= program.length) {
                this.airPrograms.delete(a.uid);
                this.completed.add(signatureId(a.species.id));
                this.completed.add(program.id);
            }
        }
        const scene = this.scene;
        const heard = this.witnesses.listener(a, w.time);
        if (heard) {
            if (a.state === 'perch')
                facing(a, heard.actor);
            else {
                // Reach toward the listener without leaving the underlying
                // edge-to-edge flight. The arc meets that plan at both ends.
                const u = clamp((w.time - heard.since) / 3.2, 0, 1);
                const side = Math.sign(heard.actor.y - heard.point.y + a.altitude);
                a.y += 8 * side * Math.sin(Math.PI * u);
            }
        }
        const direction = scene?.players.find(p => p.a === a) ?? program;
        if (!direction?.offset || a.state === 'perch')
            return;
        const elapsed = program?.elapsed ?? scene?.age ?? 0;
        const remaining = program ? program.length - elapsed : (scene?.seconds ?? 0) - elapsed;
        const fade = clamp(Math.min(elapsed / 1.6, remaining / 1.6), 0, 1);
        const applied = direction.applied ??= { x: 0, y: 0 };
        applied.x += clamp(direction.offset.x * fade - applied.x, -dt * 4, dt * 4);
        applied.y += clamp(direction.offset.y * fade - applied.y, -dt * 4, dt * 4);
        a.x += applied.x;
        a.y += applied.y;
    }
    tryCommunity(w, id) {
        const c = w.residents.filter(a => this.eligible(a, w, true) && !a.flight && (id === 'G-29' || a.path.length <= 6));
        const land = c.filter(a => !w.nav.isWater(a)), sea = c.filter(a => w.nav.isWater(a));
        if (id === 'G-24') {
            for (const { pair: [first, second], origin } of harvestPairs(w, land)) {
                if (this.startPair(w, [first, second], groups[id].style, id, origin) ||
                    this.startPair(w, [second, first], groups[id].style, id, origin))
                    return true;
            }
            return false;
        }
        const origins = id === 'G-25' ? hollows.map(p => ({ x: p.x + 12, y: p.y + 6 })) :
            id === 'G-26' ? [shore] : id === 'G-27' ? [moonBank] : [];
        if (id === 'G-23')
            return this.tryEvent(w, 'C-E06');
        if (id === 'G-25' && w.env.current.rain < .32 || id === 'G-27' &&
            (w.env.hour >= 6 && w.env.hour < 19 || w.env.current.rain >= .28))
            return false;
        for (const origin of origins) {
            const nearby = land.filter(a => distance(a, origin) < (id === 'G-25' ? 69 : 82) &&
                (id !== 'G-25' || a.species.size <= 29));
            for (const a of nearby)
                for (const b of id === 'G-26' ? sea.filter(b => distance(b, origin) < 78).sort((a, b) => Number(b.mode === 'amphibious') - Number(a.mode === 'amphibious')) : nearby)
                    if (a !== b && this.startPair(w, [a, b], groups[id].style, id, origin))
                        return true;
        }
        if (!['G-28', 'G-29', 'G-30'].includes(id))
            return false;
        for (const a of land) {
            if (id === 'G-30' && a.visitLeft > 46 || id === 'G-29' && !a.path.length)
                continue;
            for (const b of land) {
                if (a.uid === b.uid || distance(a, b) > 61)
                    continue;
                if (this.startPair(w, [a, b], groups[id].style, id))
                    return true;
            }
        }
        return false;
    }
    choosePair(w, onlyMatches = false) {
        const candidates = w.residents.filter(a => this.eligible(a, w, true));
        const options = [];
        const add = (id, weight, run, a, b) => {
            const sameStory = a && b ? this.performedTogether.get(this.duet(id, a, b)) : undefined;
            if (sameStory !== undefined && w.time - sameStory < 780)
                return;
            const last = this.recent.get(id) ?? -Infinity;
            const cast = a && b ? [a.species.id, b.species.id].sort((a, b) => a - b).join('/') : undefined;
            const elapsed = cast ? w.time - (this.castHistory.get(cast) ?? -Infinity) : Infinity;
            if (a && b && !this.castAvailable(id, a, b, w.time))
                return;
            options.push({ id, cast, score: weight * this.rng.between(.65, 1.30) *
                    clamp((w.time - last) / (['G-04', 'G-15', 'G-28', 'G-29', 'G-24'].includes(id) ? 300 : 975), .15, 1) * clamp(elapsed / 1050, .24, 1), run });
        };
        if (onlyMatches && w.time - this.lastCooperative > 105 && w.time - (this.recent.get('G-24') ?? -Infinity) > 180)
            add('G-24', 1.85, () => this.tryCommunity(w, 'G-24'));
        if (!onlyMatches)
            for (const id of Object.keys(community))
                if (id !== 'G-29')
                    add(id, id === 'G-28' ? .65 : .95, () => this.tryCommunity(w, id));
        if (!onlyMatches)
            add('G-23', w.env.hour >= 16 || w.env.hour < 7 ? 1.35 : .65, () => this.tryCommunity(w, 'G-23'));
        for (const a of candidates) {
            const profile = profiles[a.species.id];
            for (const b of candidates) {
                if (a === b || distance(a, b) > (a.flight || b.flight ? 115 : 94))
                    continue;
                // A shared walk needs an actual moving leader; a school needs open water;
                // play needs a willing neighbor of comparable size. Use those overlaps
                // while both are available, even between general gathering scans.
                const gap = distance(a, b);
                const leadGroups = identities[a.species.id], peerGroups = identities[b.species.id];
                const wet = !a.flight && w.nav.isWater(a);
                const cooperativeGap = w.cfg.preset === 'ultra-chill' ? 86 : w.cfg.preset === 'lively' ? 44 : 53;
                if (!a.flight && !b.flight && wet === w.nav.isWater(b) && gap <= 66 &&
                    w.time - this.lastCooperative >= cooperativeGap && b.species.social >= .36) {
                    const wait = w.time - (Number.isFinite(this.lastCooperative) ? this.lastCooperative : -110);
                    // When a route is genuinely available, let a stroll, game or school
                    // take a turn alongside the local call-and-answer scenes.
                    const score = 1.1 + 2.9 * clamp(wait / 185, 0, 1);
                    const invite = (id, weight) => {
                        if (w.time - (this.recent.get(id) ?? -Infinity) < cooperativeGap * 1.6)
                            return;
                        add(id, weight, () => this.startPair(w, [a, b], groups[id].style, id), a, b);
                    };
                    if (wet && leadGroups?.includes('G-15') &&
                        (peerGroups?.includes('G-15') || b.mode === 'water' && b.species.social >= .46 || b.state === 'swim'))
                        invite('G-15', score);
                    if (!wet && leadGroups?.includes('G-04') &&
                        (peerGroups?.includes('G-04') || b.species.social >= .53 && b.species.size <= a.species.size * 1.65 &&
                            a.species.size <= b.species.size * 1.65))
                        invite('G-04', score);
                    if (!wet && a.path.length && distance(a, a.path.at(-1)) >= 24 &&
                        gap <= 58 && b.species.social >= .42)
                        invite('G-29', score * .98);
                    if (!wet && gap <= 54 && (leadGroups?.includes('G-01') || dailyHabits[a.species.id]?.[0] === 'leaf'))
                        invite('G-28', score * .9);
                }
                for (const key of leadMoments.get(a.species.id) ?? []) {
                    const m = moments[key];
                    // A long lake visit can provide several different partners
                    // without a change of cast on land. Leave room for other stories.
                    if (m.reach && gap > m.reach)
                        continue;
                    const cooldown = key === 'P-38' ? 1200 : key === 'P-34' ? 960 : m.reach ? 600 : onlyMatches ? 440 : 0;
                    if (w.time - (this.recent.get(key) ?? -Infinity) < cooldown)
                        continue;
                    if (m.partners?.includes(b.species.id) && m.scene && fits(w, key, a)) {
                        add(key, 3.45, () => this.startMoment(w, [a, b], key), a, b);
                    }
                }
                if (onlyMatches || gap > 81 && !a.flight && !b.flight)
                    continue;
                if (collectors.includes(a.species.id) && !a.flight && !b.flight && !w.nav.isWater(a) && !w.nav.isWater(b)) {
                    const tree = this.trees(w, a)[0], fruit = w.map.berries[tree];
                    if (fruit && distance(a, { x: fruit[0], y: fruit[1] }) < 56 && this.gifts.length < 2)
                        add('G-02', 1.03, () => this.startPair(w, [a, b], 'gift', 'G-02', { x: fruit[0] + 5, y: fruit[1] + 11 }), a, b);
                }
                if (fires.includes(a.species.id) && !a.flight && !b.flight && !w.nav.isWater(a) && !w.nav.isWater(b) &&
                    (w.env.hour >= 17 || w.env.hour < 7 || w.env.season.blend.from === 'winter') && distance(a, b) < 61)
                    add('G-07', 1.04, () => this.startPair(w, [a, b], 'fire', 'G-07'), a, b);
                if (b.uid > a.uid && gap <= 68) {
                    const aHabits = identities[a.species.id], bHabits = identities[b.species.id];
                    const wet = Number(w.nav.isWater(a) && !a.flight) + Number(w.nav.isWater(b) && !b.flight);
                    for (const id of sharedHabits) {
                        if (id === 'G-04' || id === 'G-15')
                            continue;
                        if (!aHabits?.includes(id) || !bHabits?.includes(id))
                            continue;
                        if (waterHabits.has(id) ? wet < 1 : wet > 0)
                            continue;
                        if (id === 'G-06' && Math.max(w.env.current.rain, w.env.wetness) < .29 ||
                            id === 'G-12' && Math.max(w.env.gustAt(a.x), w.env.gustAt(b.x)) < .16 ||
                            id === 'G-21' && !this.recentScare(a) && !this.recentScare(b) ||
                            id === 'G-18' && wet !== 1 || id === 'G-13' && a.state !== 'perch' && b.state !== 'perch')
                            continue;
                        if (id === 'G-10' && !w.map.flowers.some(([x, y], i) => blossom(w, i) === 'open' && distance(a, { x, y }) < 60))
                            continue;
                        if (id === 'G-19' && w.env.hour >= 6 && w.env.hour < 19)
                            continue;
                        if (id === 'G-05' && (w.env.hour < 7 || w.env.hour > 18 || w.env.current.rain > .2))
                            continue;
                        const cast = id === 'G-13' && b.state === 'perch' ? [b, a] : [a, b];
                        add(id, .91, () => this.startPair(w, cast, groups[id].style, id), a, b);
                    }
                }
                if (profile?.[3].includes(b.species.id) && profile[2] !== 'fire') {
                    const id = 'I' + String(a.species.id).padStart(4, '0');
                    const style = profile[2];
                    const tree = style === 'gift' ? this.trees(w, a)[0] : undefined;
                    if (style === 'gift' && (tree === undefined || this.gifts.length >= 2))
                        continue;
                    const anchor = tree === undefined ? undefined : { x: w.map.berries[tree][0], y: w.map.berries[tree][1] + 14 };
                    add(id, .82, () => this.startPair(w, [a, b], style, id, anchor), a, b);
                }
                if (b.uid > a.uid && b.species.id === a.species.id && distance(a, b) < 38)
                    add('Companionship', .90, () => this.startPair(w, [a, b], 'affection', 'Companionship'), a, b);
            }
        }
        for (const choice of options.sort((a, b) => b.score - a.score)) {
            if (!choice.run())
                continue;
            this.recent.set(choice.id, w.time);
            if (['G-04', 'G-15', 'G-28', 'G-29', 'G-24'].includes(choice.id))
                this.lastCooperative = w.time;
            this.lastShared = w.time;
            return true;
        }
        return false;
    }
    fireSeat(w, a, origin, others, seated) {
        // South-facing sightline into the ring. A north-facing Sit south of
        // the fire must clear the flame even with the resident's full height.
        const back = Math.max(26, a.species.size + 7);
        const south = [[-9, back], [13, back]];
        const sides = [[-26, 7], [27, 10], [-24, -8], [25, -9], [0, -19]];
        const offsets = nativeSit.includes(a.species.id) ? [...south, ...sides] : [...sides, ...south];
        for (const [dx, dy] of offsets) {
            const goal = w.nav.nearest({ x: origin.x + dx, y: origin.y + dy }, 'land');
            const nearCore = goal.y >= origin.y && goal.y - origin.y <= a.species.size + 1 &&
                Math.abs(goal.x - origin.x) < a.species.size * .5 + 7;
            if (nearCore || distance(goal, origin) > 42 || distance(goal, origin) < 15)
                continue;
            const room = (other) => Math.max(18, (a.species.size + other.species.size) * .46 + 4);
            if (others.some(b => distance(goal, b) < room(b)) ||
                seated.some(p => distance(goal, p.goal) < room(p.a)))
                continue;
            const path = routeTo(w, a, goal, 'land', 14);
            if (path && path.every(p => distance(p, origin) >= 10))
                return { goal, path };
        }
    }
    seatByFire(a, origin, length) {
        facing(a, origin);
        if (a.y - origin.y >= 11 && Math.abs(a.x - origin.x) <= 17 && nativeSit.includes(a.species.id)) {
            a.dir = 4;
            setState(a, 'rest', length);
            a.gesture = { key: 'Sit', started: a.age, duration: length };
        }
        else
            setState(a, 'sleep', length);
    }
    stepFire(w, s, dt) {
        const e = this.event, fire = e.fire;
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
            if (!p.path.length && !['sleep', 'rest'].includes(p.a.state))
                this.seatByFire(p.a, s.origin, s.seconds);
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
                const outsiders = w.residents.filter(b => b !== a && !airborne(b) && !s.players.some(p => p.a === b));
                const slot = this.fireSeat(w, a, s.origin, outsiders, s.players);
                if (!slot)
                    continue;
                s.players.push({ a, ...slot });
                a.path = slot.path;
                setState(a, slot.path.length ? 'walk' : 'look', 10);
                break;
            }
        }
        s.age += dt;
    }
    tryEvent(w, id, demo = false) {
        if (this.event || this.scene || w.specials.busy || (this.cooldown[id] ?? 0) > w.time)
            return false;
        const e = w.env, night = e.hour >= 19.8 || e.hour < 5.6, dry = e.current.rain < .25;
        const candidates = w.residents.filter(a => this.eligible(a, w, true) && !a.flight);
        let origin = lake, duration = 24;
        if (id === 'C-E01') {
            if (!dry || night || !w.map.flowers.some((_, i) => blossom(w, i) === 'open') || !demo && e.season.blend.from !== 'spring' && this.rng.next() > .15)
                return false;
            origin = { x: 318, y: 118 };
        }
        else if (id === 'C-E02') {
            if (!night || !dry || e.wind() > .8)
                return false;
            duration = 36;
            const fireflies = [314, 313].map(id => w.residents.find(a => a.species.id === id && this.eligible(a, w, true)));
            if (fireflies[0] && fireflies[1])
                this.startPair(w, [fireflies[0], fireflies[1]], 'fireflies', 'C-P01');
        }
        else if (id === 'C-E03') {
            const fish = candidates.filter(a => w.nav.isWater(a) && a.mode === 'water').slice(0, 3);
            if (fish.length < 2 || !this.startPair(w, fish, 'school', id))
                return false;
            duration = 22;
        }
        else if (id === 'C-E04') {
            if (!night || !dry || e.current.cloud > .43)
                return false;
            const bank = candidates.filter(a => !w.nav.isWater(a) && distance(a, moonBank) < 110).slice(0, 3);
            const dancers = bank.filter(a => a.species.id === 35);
            if (w.env.fullMoon && dancers.length && this.startPair(w, dancers, 'dance', 'C-P06', moonBank))
                duration = 29;
            else {
                if (bank.length < 2 || !this.startPair(w, bank, 'moon', id, moonBank))
                    return false;
                duration = 36;
            }
        }
        else if (id === 'C-E05') {
            if (!dry || night || e.hour < 7 || e.hour >= 19.5 || e.current.cloud > .43 ||
                e.wetness < .2 || !demo && w.time - this.rainEnded > 60)
                return false;
            origin = { x: 370, y: 69 };
            duration = 19;
        }
        else {
            const land = candidates.filter(a => !w.nav.isWater(a) && distance(a, fireSpot) < 105);
            if (!dry)
                return false;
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
            if (!joined)
                return false;
            if (this.scene)
                this.scene.seconds = 68;
            origin = fireSpot;
            duration = 80;
        }
        this.cooldown[id] = w.time + ({ 'C-E01': 1800, 'C-E02': 3300, 'C-E03': 1500,
            'C-E04': 2200, 'C-E05': 3600, 'C-E06': 3500 })[id];
        this.next = this.rng.between(490, 710) / clamp(w.cfg.events * w.cfg.density, .55, 1.3);
        this.event = { id, age: 0, duration, origin, seed: this.rng.next() };
        if (id === 'C-E06')
            this.event.fire = {
                kindled: -1, warmth: 0, fade: 6, hold: this.rng.between(36, 61), guestCheck: 4
            };
        return true;
    }
    step(w, dt, oldWeather) {
        this.witnesses.step(w);
        for (const [id, t] of this.scares)
            if (t <= w.time)
                this.scares.delete(id);
        for (let i = this.traces.length - 1; i >= 0; i--) {
            const t = this.traces[i];
            t.left -= dt;
            if (t.left <= 0 || t.kind === 'leaf' && w.env.gustAt(t.x) > .60)
                this.traces.splice(i, 1);
        }
        if (w.cfg.rest || w.cfg.events <= 0 || w.cfg.density <= 0) {
            this.petal = undefined;
            this.interrupted = undefined;
            this.releaseSolos(w);
            if (this.scene)
                this.releasePair(w, this.scene, false);
            this.event = undefined;
            for (const a of w.residents)
                a.gesture = undefined;
            this.airPrograms.clear();
            return;
        }
        for (const g of this.gifts)
            if (!g.carrying)
                g.left -= dt;
        for (let i = this.gifts.length - 1; i >= 0; i--) {
            if (this.gifts[i].left <= 0)
                this.gifts.splice(i, 1);
        }
        for (const job of this.solos.values()) {
            if (!w.residents.includes(job.a) || ['depart', 'hide'].includes(job.a.state))
                this.endSolo(w, job);
        }
        this.recover(w);
        if (!this.scene?.players.some(p => w.holding(p.a) || p.a.splash))
            this.stepPair(w, dt);
        windfall(w, dt);
        if (this.petal && w.time - this.petal.landed >= 46)
            this.petal = undefined;
        if (this.event && !w.specials.busy)
            noticeWeather(w, this.event, dt);
        if (this.event) {
            const e = this.event;
            if (e.fire) {
                if (w.env.current.rain > .30 && e.fire.kindled < 0 && this.scene?.id === e.id)
                    this.releasePair(w, this.scene, false);
                if (this.scene?.id !== e.id) {
                    const damp = w.env.current.rain > .30;
                    e.fire.warmth = Math.max(0, e.fire.warmth - dt / (damp ? 2.5 : e.fire.fade));
                    if (!e.fire.warmth) {
                        if (e.fire.kindled >= 0)
                            this.completed.add(e.id);
                        this.event = undefined;
                    }
                }
            }
            else if (e.age >= e.duration) {
                this.completed.add(e.id);
                this.event = undefined;
            }
            e.age += dt;
        }
        this.next = Math.max(0, this.next - dt);
        if (['rain', 'drizzle'].includes(oldWeather) && !['rain', 'drizzle'].includes(w.env.weather))
            this.rainEnded = this.rng.next() < .25 ? w.time : -Infinity;
        this.scan -= dt;
        if (this.scan > 0)
            return;
        this.scan = 1.5;
        for (const map of [this.nextActor, this.nextPair, this.airCue, this.airPrograms])
            for (const uid of map.keys())
                if (!w.residents.some(a => a.uid === uid))
                    map.delete(uid);
        if (w.specials.busy || w.residents.some(a => a.species.special === 'mythic'))
            return;
        const social = w.residents.some(a => a.state === 'social' || a.state === 'approach');
        // The two insects may share the screen for only a few seconds. Check
        // during that crossing before either one takes a solo turn.
        if (!social && !this.busy && w.time - this.lastShared > 24 && w.env.current.rain < .25) {
            const lead = w.residents.find(a => a.species.id === 314 && visible(a));
            const tail = lead && w.residents.find(a => a.species.id === 313 && distance(a, lead) < 78);
            if (lead && tail && w.time - (this.recent.get('P-03') ?? -Infinity) >= 480 &&
                this.startMoment(w, [lead, tail], 'P-03')) {
                this.recent.set('P-03', w.time);
                this.socialAt = Math.max(this.socialAt, w.time + 45);
                return;
            }
            const ladybug = w.residents.find(a => a.species.id === 165 && a.flight?.stop &&
                a.age >= a.flight.first - 1.5 && a.age <= a.flight.first + .5);
            const bud = ladybug && w.residents.find(a => moments['P-35'].partners.includes(a.species.id) && distance(a, ladybug) <= 55);
            if (ladybug && bud && w.time - (this.recent.get('P-35') ?? -Infinity) >= 600 &&
                this.startMoment(w, [ladybug, bud], 'P-35')) {
                this.recent.set('P-35', w.time);
                this.socialAt = Math.max(this.socialAt, w.time + 45);
                return;
            }
        }
        if (!this.busy && !social && this.next <= 0) {
            const ids = [...eventIds];
            const first = this.rng.int(ids.length);
            for (let i = 0; i < ids.length; i++)
                if (this.tryEvent(w, ids[(first + i) % ids.length]))
                    return;
            this.next = this.rng.between(23, 55);
        }
        const tempo = w.cfg.preset === 'ultra-chill' ? 1.38 : w.cfg.preset === 'lively' ? .82 : 1;
        const activity = clamp(Math.sqrt(w.cfg.events * w.cfg.density), .62, 1.24);
        // A short real overlap can end before the next general gathering. Give
        // locally present specialists one opportunity while preserving breathing space.
        if (!this.busy && !social && w.time < this.socialAt && w.time >= this.matchAt && w.time - this.lastShared > 40 * tempo / activity) {
            this.matchAt = w.time + this.rng.between(4, 8);
            if (this.choosePair(w, true)) {
                this.socialAt = Math.max(this.socialAt, w.time + 36 * tempo / activity);
                return;
            }
        }
        if (!this.busy && !social && this.socialAt <= w.time) {
            const started = this.choosePair(w);
            this.socialAt = w.time + (started ? this.rng.between(107, 159) * tempo / activity : this.rng.between(9, 18));
            if (started)
                return;
        }
        for (const t of this.traces) {
            if (!t.noticed && t.left < 40 && !this.busy && this.notice(w, t, 'object', 'Discovered ' + t.kind))
                t.noticed = true;
        }
        if (this.microAt <= w.time && this.solos.size + this.airPrograms.size < (this.busy ? 1 : 2)) {
            const pool = w.residents.filter(a => this.eligible(a, w) && (a.flight || a.path.length <= 3) &&
                !this.airPrograms.has(a.uid) && (this.nextActor.get(a.uid) ?? 0) <= w.time);
            const close = (a) => w.residents.some(b => b !== a && !this.owns(b) &&
                !incompatible.includes(b.state) && b.depth < .5 && distance(a, b) < 82);
            const weighted = pool.map(a => ({ a, score: this.rng.between(.65, 1.3) *
                    (close(a) ? 2.2 : 1) *
                    (leadMoments.has(a.species.id) ? 1.24 : 1) *
                    clamp((w.time - (this.recent.get(signatureId(a.species.id)) ?? -Infinity)) / 250, .18, 1) }));
            let started = false;
            for (const { a } of weighted.sort((a, b) => b.score - a.score)) {
                if (!this.startSignature(w, a))
                    continue;
                this.recent.set(signatureId(a.species.id), w.time);
                this.nextActor.set(a.uid, w.time + this.rng.between(70, 125));
                started = true;
                break;
            }
            // Less populated sessions already have fewer viable neighbors. A nearby
            // witness should not also wait twice as long for the host to take a turn.
            const quietPace = w.cfg.preset === 'ultra-chill' && weighted.some(({ a }) => close(a)) ? 1 : tempo / activity;
            this.microAt = w.time + (started ? this.rng.between(30, 48) * quietPace : this.rng.between(5, 10));
            if (started)
                return;
        }
        if (this.busy || social)
            return;
        for (const a of w.residents) {
            if (a.flight || !this.eligible(a, w) || w.time < (this.nextActor.get(a.uid) ?? 0) ||
                a.path.length || this.rng.next() > (w.quiet ? .045 : .022))
                continue;
            const profile = profiles[a.species.id], habit = habits[a.species.id];
            const option = habit && this.rng.next() < .33 ? habit : profile ? profile[this.rng.next() < .5 ? 0 : 1] : habit;
            const action = this.gifts.some(g => !g.owner && distance(a, g) < 72) && collectors.includes(a.species.id) ? 'gift' : option;
            if (action && this.startSolo(w, a, action))
                break;
        }
    }
}
