import { facing, makeResident, setState, type Resident } from './behaviour.js';
import { openLine } from './encounters.js';
import { advanceFlight, skirtLamp, type Flight } from './flight.js';
import { findSlot, hollows, meadow, moonBank, shore } from './cozy-sites.js';
import { habits, largeSwimmer } from './cozy-profiles.js';
import { Random } from './random.js';
import { openSpawn } from './passing.js';
import { GRASS_FADE, LAKE_PASSAGE, grassArrivalAt, trailLeg, type Passage } from './resident-visits.js';
import { caps } from './settings.js';
import { distance, type Lane, type Point, type Species, type Travel } from './types.js';
import type { World } from './world.js';

type Bond = { peer: number; ownVisit: number; peerVisit: number; until: number; place: Point };
type Neighbor = { id: number; species: number; shiny: boolean; visits: number; last: number; bonds: Bond[] };
type Visit = Point & { uid: number; identity: number; species: number; lane: Lane; shiny: boolean; age: number;
    left: number; dir: number; depth: number; homeAt: number; regular: boolean; invited: boolean; home?: Point; recognized?: number[];
    flight?: Flight; arrival?: { passage: Passage; left: number } };
export type NeighborhoodState = { seed: number; random: number; serial: number; visitSerial: number;
    elapsed: number; records: Neighbor[]; active: Visit[] };
type Notice = 'visit' | 'restore' | 'bond' | 'home' | 'opportunity' | 'recognition';
export type NeighborNotice = { kind: Notice; actor: Resident; other?: Resident; point: Point; time: number };
const MAX_RECORDS = 28, MAX_VISITS = 20, MAX_BONDS = 3;
const BOND_TIME = 10800;
const idOK = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) > 0;
const clockOK = (n: unknown): n is number => Number.isFinite(n) && Number(n) >= 0;
const coordinate = (n: number) => Number.isFinite(n) && n >= -256 && n <= 768;
const pointOK = (p?: Point): p is Point => !!p && coordinate(p.x) && coordinate(p.y);
const coords = (p: Point): Point => ({ x: p.x, y: p.y });

function validFlight(f?: Flight) {
    return !!f && pointOK(f.from) && pointOK(f.to) && (!f.stop || pointOK(f.stop)) &&
        [f.first, f.last, f.pause, f.height].every(n => clockOK(n) && n <= 180) &&
        f.first > 0 && coordinate(f.bend) && !f.mythical;
}

export function cleanNeighborhood(raw: unknown): NeighborhoodState | undefined {
    if (!raw || typeof raw !== 'object') return;
    const s = raw as NeighborhoodState;
    if (!Number.isInteger(s.seed) || !Number.isInteger(s.random) || !idOK(s.serial) ||
        !idOK(s.visitSerial) || !clockOK(s.elapsed) || !Array.isArray(s.records) || !Array.isArray(s.active)) return;
    const records: Neighbor[] = [];
    for (const n of s.records.slice(0, MAX_RECORDS)) {
        if (!n || !idOK(n.id) || !idOK(n.species) || !idOK(n.visits) || typeof n.shiny !== 'boolean' ||
            !clockOK(n.last) || n.last > s.elapsed || records.some(q => q.id === n.id)) continue;
        const bonds = Array.isArray(n.bonds) ? n.bonds.slice(0, MAX_BONDS).filter(b => b && idOK(b.peer) &&
            b.peer !== n.id && idOK(b.ownVisit) && idOK(b.peerVisit) && pointOK(b.place) &&
            b.until > s.elapsed && b.until <= s.elapsed + BOND_TIME) : [];
        records.push({ id: n.id, species: n.species, shiny: n.shiny, visits: n.visits, last: n.last, bonds });
    }
    const active: Visit[] = [];
    for (const a of s.active.slice(0, MAX_VISITS)) {
        if (!a || !idOK(a.uid) || !idOK(a.identity) || !idOK(a.species) || !pointOK(a) ||
            !['land', 'water', 'air'].includes(a.lane) || !clockOK(a.age) || !clockOK(a.homeAt) ||
            !(a.left > 0 && a.left <= 1800) || a.age > 7200 || !Number.isInteger(a.dir) || a.dir < 0 || a.dir > 7 ||
            !(a.depth >= 0 && a.depth <= 1) || typeof a.shiny !== 'boolean' || typeof a.regular !== 'boolean' ||
            typeof a.invited !== 'boolean' || (a.lane === 'air' && !validFlight(a.flight)) ||
            active.some(b => b.identity === a.identity || b.uid === a.uid)) continue;
        const record = records.find(q => q.id === a.identity);
        if (record && (record.species !== a.species || record.shiny !== a.shiny)) continue;
        const entry = a.arrival;
        const arrival = entry && ['trail', 'grass', 'lake'].includes(entry.passage) && clockOK(entry.left) && entry.left <= LAKE_PASSAGE ?
            { passage: entry.passage, left: entry.left } : undefined;
        active.push({ ...a, arrival, home: pointOK(a.home) ? coords(a.home) : undefined,
            recognized: Array.isArray(a.recognized) ? a.recognized.filter(idOK).slice(-4) : [] });
    }
    return { seed: s.seed, random: s.random, elapsed: s.elapsed, records, active,
        serial: Math.max(s.serial, ...records.map(q => q.id + 1), ...active.map(a => a.identity + 1)),
        visitSerial: Math.max(s.visitSerial, ...active.map(a => a.uid + 1)) };
}

// Two familiar neighbors can share a corner. An independent third may arrive later.
const circles = [[194,270], [133,287], [25,417], [37,285], [831,470], [79,258], [197,722]] as const;
export class Neighborhood {
    readonly records = new Map<number, Neighbor>();
    readonly rng: Random;
    private readonly offset: number;
    private serial: number;
    readonly epoch: number;
    private elapsed: number;
    private regulars: number[] = [];
    private period = '';
    private cove?: Point;
    observe?: (notice: NeighborNotice) => void;
    constructor(readonly seed: number, saved?: NeighborhoodState) {
        this.rng = new Random((seed ^ 0x7d7a6719) >>> 0);
        this.offset = this.rng.int(circles.length);
        this.serial = saved?.serial ?? 1;
        this.epoch = this.elapsed = saved?.elapsed ?? 0;
        if (saved) {
            this.rng.state = saved.random;
            for (const n of saved.records) this.records.set(n.id, { ...n, bonds: n.bonds.map(b => ({ ...b })) });
        }
    }
    get size() { return this.records.size; }
    private emit(kind: Notice, w: World, actor: Resident, other?: Resident, point = coords(actor)) {
        this.observe?.({ kind, actor, other, point, time: w.time });
    }
    tick(time: number) { this.elapsed = this.epoch + time; }
    season(w: World) {
        const env = w.env, segment = Math.floor((env.hour + 1) % 24 / 6);
        const key = [segment, env.season.blend.from, env.virtualDay % 2, env.weather].join('/');
        if (key === this.period) return;
        this.period = key;
        const autumn = Number(env.season.blend.from === 'autumn' || env.season.blend.from === 'winter');
        const i = (this.offset + segment * 2 + autumn) % circles.length;
        const pair = env.weather === 'rain' ? circles[0] : circles[i];
        const third = circles[(i + 2 + env.virtualDay % 2) % circles.length][env.virtualDay % 2];
        this.regulars = [...pair, third];
        for (const n of this.records.values()) n.bonds = n.bonds.filter(b => b.until > this.elapsed);
    }
    bias(w: World, s: Species, lane: Lane) {
        const present = w.residents;
        if (present.some(a => a.species.id === s.id)) return 1;
        const cap = w.cfg.preset === 'ultra-chill' ? 2 : 3;
        const available = present.filter(a => a.regular).length < cap &&
            present.filter(a => a.regular && a.lane === lane).length < Math.max(1, caps(w.cfg)[lane] - 1);
        if (available && this.regulars.includes(s.id)) return 18;
        // A friend may independently arrive for a later visit in its own rarity tier.
        if (this.hasPresentFriend(w, s.id)) return 4;
        return 1;
    }
    private hasPresentFriend(w: World, species: number) {
        for (const n of this.records.values()) if (n.species === species &&
            n.bonds.some(b => b.until > this.elapsed && w.residents.some(a => a.identity === b.peer))) return true;
        return false;
    }
    private home(w: World, a: Resident): Point {
        const s = a.species.id;
        if (s === 194 || s === 270) {
            if (!this.cove) {
                const anchors = [[351,176], [349,153], [360,191], [342,148]];
                for (let k = 0; k < anchors.length; k++) {
                    const [x,y] = anchors[(this.offset + k) % anchors.length];
                    const water = w.nav.nearest({x,y}, 'water');
                    const bank = w.nav.nearest(water, 'land');
                    const beside = w.nav.nearest({x: water.x + 14, y: water.y + 6}, 'water');
                    if (distance(bank,water) <= 35 && distance(beside,water) >= 12 &&
                        w.nav.route(water, bank, 'amphibious').length && w.nav.route(water, beside, 'water').length) {
                        this.cove = water; break;
                    }
                }
            }
            return this.cove ?? w.nav.nearest({x:348,y:168}, 'water');
        }
        const grove = w.map.berries[(this.offset + Number(s === 417)) % w.map.berries.length] ?? [meadow.x,meadow.y];
        const anchor = s === 25 || s === 417 ? {x:grove[0]+12, y:grove[1]+13} :
            s === 133 ? {x:hollows[1].x+14, y:hollows[1].y+13} : s === 722 ? hollows[1] :
            s === 285 ? {x:104, y:138} : s === 287 ? {x:116, y:146} : s === 37 ? {x:254,y:233} :
            s === 197 ? moonBank : s === 79 ? shore : s === 258 ? {x:349,y:152} :
            {x:meadow.x + (s === 470 ? 30 : -10), y:meadow.y + 16};
        if (s === 722) return coords(a.flight?.stop ?? anchor);
        return w.nav.nearest(anchor, s === 258 || s === 79 && a.lane === 'water' ? 'water' : 'land');
    }
    register(w: World, a: Resident, ordinary: boolean) {
        if (a.species.special === 'mythic' || a.species.appearance === 'extraordinary') return;
        const score = this.bias(w, a.species, a.lane);
        const regular = ordinary && score === 18 && this.rng.next() < .95;
        const existing = [...this.records.values()].filter(n => n.species === a.species.id && n.shiny === a.shiny &&
            !w.residents.some(b => b.identity === n.id)).sort((l,r) => r.visits-l.visits || r.last-l.last)[0];
        if (ordinary && existing && this.rng.next() < (regular ? .97 : habits[a.species.id] ? .84 : .52)) {
            a.identity = existing.id;
            existing.visits++;
            existing.last = this.elapsed;
        } else a.identity = this.serial++;
        a.regular = regular;
        if (regular || existing?.id === a.identity && habits[a.species.id]) {
            a.home = this.home(w, a);
            a.homeAt = a.age + this.rng.between(2, 12);
            this.record(w, a);
            if (regular && !a.flight && a.lane !== 'air') a.visitLeft = this.rng.between(480, 1080);
        }
        if (!a.home && existing?.id === a.identity) a.home = this.deliveryPlace(w, a);
        this.emit('visit', w, a);
    }
    private record(w: World, a: Resident) {
        if (!a.identity) return;
        const saved = this.records.get(a.identity);
        if (saved) return saved;
        if (this.records.size >= MAX_RECORDS) {
            const candidates = [...this.records.values()].filter(n => !w.residents.some(b => b.identity === n.id));
            candidates.sort((a,b) => Number(!!habits[a.species]) - Number(!!habits[b.species]) || a.last - b.last);
            if (!candidates.length) return;
            this.records.delete(candidates[0].id);
        }
        const n: Neighbor = { id: a.identity, species: a.species.id, shiny: a.shiny, visits: 1, last: this.elapsed, bonds: [] };
        this.records.set(n.id,n);
        return n;
    }
    familiar(a: Resident, b: Resident) {
        return !!a.identity && !!b.identity && !!this.records.get(a.identity)?.bonds.some(
            r => r.peer === b.identity && r.until > this.elapsed);
    }
    remember(w: World, a: Resident, b: Resident) {
        if (!a.identity || !b.identity || a.identity === b.identity) return;
        const p = coords(a);
        for (const [self, other] of [[a,b], [b,a]]) {
            const n = this.record(w, self);
            if (!n) continue;
            const old = n.bonds.find(bond => bond.peer === other.identity);
            // Preserve a cross-visit memory until the pair has a chance to recognize it.
            if (old && old.until > this.elapsed && (old.ownVisit !== self.uid || old.peerVisit !== other.uid) && !this.recognized(self,other)) continue;
            n.bonds = [{peer: other.identity!, ownVisit:self.uid, peerVisit:other.uid, until:this.elapsed+BOND_TIME, place:p},
                ...n.bonds.filter(bond => bond.peer !== other.identity && bond.until > this.elapsed)].slice(0,MAX_BONDS);
            n.last = this.elapsed;
        }
        this.emit('bond', w,a,b);
    }
    deliveryPlace(w: World, a: Resident) {
        const memory = a.identity && this.records.get(a.identity);
        if (!memory) return;
        for (const bond of memory.bonds) {
            if (bond.until <= this.elapsed || !this.records.has(bond.peer)) continue;
            const friend = w.residents.find(other => other.identity === bond.peer);
            const corner = friend?.home ?? bond.place;
            if (w.nav.can(w.nav.index(corner),a.mode) && (distance(a,corner) < 3 || w.nav.route(a,corner,a.mode).length))
                return coords(corner);
        }
    }
    private recognized(a: Resident, b: Resident) {
        return !!a.recognized?.includes(b.uid);
    }
    private reunion(w: World, a: Resident) {
        const n = a.identity ? this.records.get(a.identity) : undefined;
        if (!n?.bonds.length || a.flight) return false;
        for (const b of w.residents) {
            const link = n.bonds.find(q => q.peer === b.identity && q.until > this.elapsed &&
                (q.peerVisit !== b.uid || q.ownVisit !== a.uid));
            if (!link || this.recognized(a,b) || b.flight && (b.state !== 'perch' || b.age + 3 >= b.flight.first + b.flight.pause) || b.depth > .55 ||
                ['arrive','depart','hide','submerge'].includes(b.state) || distance(a,b) > 72) continue;
            const mode = w.nav.isWater(a) ? 'water' : 'land';
            const target = b.flight ? w.nav.nearest({x:b.x, y:b.y+14}, 'land') : b;
            if (!openLine(w.nav,a,target,mode === 'water')) continue;
            this.emit('opportunity',w,a,b);
            // Keep the friend's side open. A familiar visitor moves to an adjacent
            // place, or turns and waits there if it already has a good sight line.
            const side = (distance(link.place,b) < 45 ? link.place.x : a.x) <= b.x ? -1 : 1;
            const near = {x:b.x + side*21, y:target.y + 5};
            const slot = findSlot(w,a,near,mode,w.residents.filter(o => o !== a && !o.flight),10,14);
            if (!slot) continue;
            a.recognized = [...(a.recognized ?? []).slice(-3), b.uid];
            b.recognized = [...(b.recognized ?? []).slice(-3), a.uid];
            a.homeAt = a.age + 36;
            a.path = slot.path;
            facing(a,b);
            a.waitFor = b.uid;
            a.homeGoal = slot.goal;
            setState(a, slot.path.length ? mode === 'water' ? 'swim':'walk' : 'look', slot.path.length ? 999 : 16);
            if (!a.path.length) this.reached(w,a);
            this.emit('recognition',w,a,b);
            return true;
        }
        return false;
    }
    perch(w: World, a: Resident, dt: number) {
        const f = a.flight;
        if (!f?.stop || a.state !== 'perch' || a.species.id !== 722) return;
        if (a.age - dt < f.first && a.home) this.emit('home',w,a,undefined,coords(a));
        const friend = w.residents.find(b => b !== a && distance(a,b) < 70 && this.familiar(a,b) && b.depth < .5 &&
            !['hide','submerge','depart'].includes(b.state));
        if (friend) facing(a,friend);
    }
    reached(w: World, a: Resident) {
        const arrived = a.homeGoal && distance(a,a.homeGoal) <= 3;
        a.homeGoal = undefined;
        if (a.waitFor) {
            const friend = w.residents.find(b => b.uid === a.waitFor);
            a.waitFor = undefined;
            if (arrived && friend && distance(a,friend) < 70) {
                facing(a,friend);
                setState(a, w.nav.isWater(a) ? 'surface' : 'look', this.rng.between(12,26));
                return true;
            }
            return false;
        }
        if (!arrived) return false;
        const wet = w.nav.isWater(a);
        facing(a,wet || [79,197].includes(a.species.id) ? shore : meadow);
        setState(a,wet ? 'surface' : [133,287,37,285].includes(a.species.id) ? 'sleep':'rest', this.rng.between(16, 44));
        this.emit('home',w,a,undefined,coords(a));
        return true;
    }
    decide(w: World, a: Resident) {
        if (!a.identity || a.flight || a.visitLeft < 18 || a.berry !== undefined || a.partner !== undefined ||
            w.specials.busy || w.cozy.owns(a) || ['social','arrive','approach','submerge','hide','leap','depart'].includes(a.state)) return false;
        if (w.cfg.events > 0 && this.reunion(w,a)) return true;
        if (!a.home || a.age < (a.homeAt ?? 0)) return false;
        a.homeAt = a.age + this.rng.between(55, 108);
        const others = w.residents.filter(b => b !== a && !b.flight);
        const occupied = [...others, ...others.flatMap(b => b.homeGoal ? [b.homeGoal] : [])];
        const slot = findSlot(w,a,a.home,a.mode,occupied,48,16);
        if (!slot) return false;
        a.homeGoal = slot.goal;
        a.path = slot.path;
        if (a.path.length) setState(a,w.nav.isWater(a) ? 'swim':'walk',999);
        else this.reached(w,a);
        return true;
    }
    restore(w: World, saved: NeighborhoodState, knownTrees: number) {
        const limits = caps(w.cfg);
        if (w.cfg.density <= 0) return;
        for (const v of saved.active) {
            const s = w.species.find(s => s.id === v.species);
            if (!s || s.special === 'mythic' || s.appearance === 'extraordinary' ||
                !s.abilities.includes(v.lane === 'land' ? 'walk' : v.lane === 'air' ? 'fly' : 'swim') ||
                w.residents.filter(b => b.lane === v.lane).length >= limits[v.lane] + (v.invited ? 2 : 0)) continue;
            const mode: Travel = s.abilities.includes('swim') && s.abilities.includes('walk') ? 'amphibious' : v.lane;
            if (v.lane !== 'air' && (v.x < 0 || v.y < 0 || v.x >= w.map.width || v.y >= w.map.height)) continue;
            const entry = v.arrival;
            const trail = entry?.passage === 'trail' && v.lane === 'land' ? trailLeg(w.nav, v) : undefined;
            let position = mode === 'land' || mode === 'amphibious' ? w.nav.clearNewPlot(v,knownTrees) : v;
            // Older worlds could save a sleeper on the end board or just
            // behind it. Keep the same visitor, palette and current habitat.
            if (mode !== 'air' && w.nav.atLamp(position, largeSwimmer(s.id))) {
                const medium = mode === 'amphibious' ? w.nav.isWater(position) ? 'water' : 'land' : mode;
                const nearby = w.nav.nearest(position, medium);
                position = openSpawn(w, s, nearby, medium) ?? nearby;
            }
            if (!trail && (mode === 'land' || mode === 'amphibious') && w.nav.inTrailMargin(position) && !w.nav.isWater(position))
                position = w.nav.nearest(position, 'land');
            if (v.lane !== 'air' && !trail && !w.nav.can(w.nav.index(position),mode)) continue;
            const a = makeResident(v.uid,s,v.lane,coords(position),new Random((this.seed ^ v.uid) >>> 0),true,v.shiny);
            Object.assign(a,{ identity:v.identity, regular:v.regular, invited:v.invited, age:v.age,
                visitLeft:v.left, dir:v.dir, depth:v.depth, homeAt:v.homeAt, recognized:v.recognized?.slice(-4) });
            if (v.lane === 'air' && v.flight) {
                a.flight = structuredClone(v.flight);
                if (advanceFlight(a)) continue;
                skirtLamp(a, w.nav.lamp);
                a.prev = coords(a);
                a.prevHeight = a.altitude;
            } else {
                setState(a,w.nav.isWater(a) ? 'surface':'idle',2.5);
                if (trail) {
                    a.passage = 'trail';
                    a.path = [trail.landing];
                    facing(a, trail.landing);
                    setState(a, 'arrive', 9999);
                } else if (entry?.passage === 'grass' && a.lane === 'land' && grassArrivalAt(w.nav, s.id, a)) {
                    a.passage = 'grass';
                    setState(a, 'arrive', GRASS_FADE);
                    a.timeLeft = Math.min(entry.left, GRASS_FADE);
                } else if (entry?.passage === 'lake' && a.lane === 'water' && w.nav.isWater(a)) {
                    a.passage = 'lake';
                    a.swimDir = a.dir > 0 && a.dir < 4 ? 2 : 6;
                    setState(a, 'arrive', LAKE_PASSAGE);
                    a.timeLeft = entry.left;
                }
            }
            if (v.home && v.home.x >= 0 && v.home.x < w.map.width && v.home.y >= 0 && v.home.y < w.map.height &&
                (a.flight || w.nav.can(w.nav.index(v.home),a.mode))) a.home = coords(v.home);
            else if (a.regular && habits[s.id]) a.home = this.home(w,a);
            w.residents.push(a);
            this.emit('restore',w,a);
        }
    }
    snapshot(w: World, visitSerial: number): NeighborhoodState {
        const active: Visit[] = w.residents.filter(a => a.identity && a.visitLeft > 0 && !['depart','hide'].includes(a.state)).slice(0,MAX_VISITS)
            .map(a => ({...coords(a.crossing && a.crossing.elapsed >= 0 ?
                a.crossing.elapsed < 1.5 ? a.crossing.from : a.crossing.to : a), uid:a.uid,identity:a.identity!,species:a.species.id,lane:a.lane,shiny:a.shiny,
                age:a.age,left:a.visitLeft,dir:a.dir,depth:a.depth,homeAt:a.homeAt ?? 0,
                regular:!!a.regular,invited:!!a.invited,home:a.home && coords(a.home),recognized:a.recognized?.slice(-4),flight:a.flight && structuredClone(a.flight),
                arrival:a.state === 'arrive' && a.passage ? { passage:a.passage, left:a.passage === 'trail' ? 0 : a.timeLeft } : undefined }));
        return { seed:this.seed, random:this.rng.state, serial:this.serial, visitSerial, elapsed:this.epoch + w.time,
            records:[...this.records.values()].map(n => ({...n,bonds:n.bonds.filter(b => b.until > this.elapsed).map(b => ({...b,place:coords(b.place)}))})), active };
    }
}
