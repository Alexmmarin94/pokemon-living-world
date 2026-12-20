import { dailyHabits, habitSite } from './daily-habits.js';
import { Neighborhood } from './neighborhood.js';
import { CozyScenes } from './cozy-scenes.js';
import { leadMoments, moments } from './signatures.js';
import { contextBias, largeSwimmer, residenceBonus } from './cozy-profiles.js';
import { wideWater } from './cozy-sites.js';
import { SpecialVisits } from './special-visits.js';
import { Encounters } from './encounters.js';
import { advanceFlight, beginFlight, lanternFlight, planFlight, skirtLamp, type Flight } from './flight.js';
import { clamp, distance, type Lane, type MapData, type Point, type Species } from './types.js';
import { Random } from './random.js';
import { Navigation } from './navigation.js';
import { Environment, type HabitatState } from './environment.js';
import { caps, type Settings } from './settings.js';
import { fits, Spawner, type RATES } from './spawning.js';
import { SteppingStone } from './stepping-stone.js';
import { Rain } from './rain.js';
import { Effects, occasion } from './events.js';
import { beginFarewell, decide, depart, facing, makeResident, move, setState, type Resident } from './behaviour.js';
import { swimTurnSpeed } from './swimming.js';
import { crossingTrail, GRASS_FADE, LAKE_PASSAGE, landEntrance } from './resident-visits.js';
import { RestMode } from './rest.js';
import { campHosts } from './rest-fire.js';
import { QuietMoments } from './quiet-poses.js';
import { advanceRoute, openSpawn, trailSpeed } from './passing.js';
export const STEP = .125;
export type Greeting = {
    subject: Resident;
    partner?: Resident;
    started: number;
    symbol: 'question' | 'surprise';
    hold: number;
    participants: Resident[];
};
export type InviteResult = 'arriving' | 'waiting' | 'occupied' | 'here' | 'invalid' | 'preparing';
export class World {
    readonly rng: Random;
    readonly nav: Navigation;
    readonly env: Environment;
    readonly spawner: Spawner;
    readonly rain: Rain;
    private readonly stone: SteppingStone;
    readonly fx = new Effects();
    greeting?: Greeting;
    readonly residents: Resident[] = [];
    readonly shinyIds: Set<number>;
    readonly specials: SpecialVisits;
    readonly cozy: CozyScenes;
    readonly neighbors: Neighborhood;
    readonly rest = new RestMode();
    campCursor: number;
    private lastTrails: Record<number, number> = {};
    private readonly quietMoments: QuietMoments;
    time = 0;
    private nextUid = 1;
    private spawnIn: Record<Lane, number>;
    private eventIn: number;
    private socialIn = .5;
    private queue = new Map<Lane, Species>();
    private encounters = new Encounters();
    private calmIn: number;
    quiet = 0;
    spawnCount = 0;
    weatherChanges = 0;
    eventCount = 0;
    meetings = 0;
    mythicalVisits = 0;
    mewIn: number;
    readonly shinyRandom: Random;
    private readonly mewRandom: Random;
    private readonly mew?: Species;
    pendingFlock: {
        species: Species;
        plan: Flight;
        left: number;
        remaining: number;
    } | undefined;
    constructor(readonly map: MapData, readonly species: Species[], public cfg: Settings, stamp: number, shiny: Set<number>, saved?: {
        habitat: HabitatState;
        offline: number;
    }, rates?: typeof RATES) {
        this.rng = new Random(saved?.habitat.visitRandom ?? cfg.seed);
        this.quietMoments = new QuietMoments(cfg.seed);
        this.shinyRandom = new Random((cfg.seed ^ 0x37a4d912) >>> 0);
        if (saved?.habitat.shinyRandom !== undefined) this.shinyRandom.state = saved.habitat.shinyRandom;
        this.nav = new Navigation(map);
        const memory = saved?.habitat.neighborhood?.seed === cfg.seed ? saved.habitat.neighborhood : undefined;
        this.neighbors = new Neighborhood(cfg.seed, memory);
        this.nextUid = memory?.visitSerial ?? 1;
        this.cozy = new CozyScenes(cfg.seed, saved?.habitat.cozy);
        const knownTrees = saved?.habitat.berries.length ?? map.berries.length;
        for (const gift of this.cozy.gifts) Object.assign(gift,this.nav.clearNewPlot(gift,knownTrees));
        this.specials = new SpecialVisits(cfg.seed, saved?.habitat.specials);
        this.spawner = new Spawner(species, rates);
        Object.assign(this.spawner.previous, saved?.habitat.recentVisitors);
        this.campCursor = saved?.habitat.campCursor !== undefined ? saved.habitat.campCursor % campHosts.length :
            new Random(cfg.seed ^ 0x68656174).int(campHosts.length);
        this.stone = new SteppingStone(cfg.seed);
        this.stone.lastEast = saved?.habitat.lastEast;
        Object.assign(this.lastTrails, saved?.habitat.lastTrails);
        this.mew = species.find(s => s.special === 'mythic');
        this.mewRandom = new Random((cfg.seed ^ 0x85ebca6b) >>> 0);
        this.mewIn = this.nextMew();
        if (saved?.habitat.mewLeft !== undefined) {
            this.mewIn = saved.habitat.mewLeft;
            if (saved.habitat.mewRandom !== undefined)
                this.mewRandom.state = saved.habitat.mewRandom;
        }
        this.shinyIds = shiny;
        this.env = new Environment(new Random((cfg.seed ^ 0x9e3779b9) >>> 0), cfg, stamp, saved?.habitat, saved?.offline, map.berries);
        this.rain = new Rain(cfg.seed, !memory && this.env.showers);
        this.spawnIn = { land: this.rng.between(20, 58), water: this.rng.between(30, 75), air: this.rng.between(24, 65) };
        this.eventIn = this.rng.between(130, 460);
        this.calmIn = this.rng.between(450, 1320);
        this.neighbors.season(this);
        if (memory) {
            this.neighbors.restore(this, memory, knownTrees);
            return;
        }
        const cap = caps(cfg);
        for (let i = 0; i < Math.min(cap.land, Math.max(1, Math.round(3 * cfg.density))); i++)
            this.spawn('land', true);
        if (cap.water)
            this.spawn('water', true);
    }
    rollShiny() { return this.shinyRandom.next() < this.cfg.shinyChance; }
    private nextMew() {
        // Independent of the accelerated clock. No catch-up or missed visits while asleep.
        return 3600 + this.mewRandom.wait(47 * 3600);
    }
    snapshot(): HabitatState {
        return { ...this.env.snapshot(), recentVisitors: { ...this.spawner.previous }, campCursor: this.campCursor,
            visitRandom: this.rng.state, lastEast: this.stone.lastEast, lastTrails: { ...this.lastTrails },
            mewLeft: this.mewIn, mewRandom: this.mewRandom.state, shinyRandom: this.shinyRandom.state,
            specials: this.specials.snapshot(), cozy: this.cozy.snapshot(this), neighborhood: this.neighbors.snapshot(this, this.nextUid) };
    }
    showMew() {
        if (this.specials.busy || this.cozy.busy || this.residents.some(a => a.species.special === 'mythic') || !this.mew || !this.spawn('air', false, this.mew))
            return false;
        this.mythicalVisits++;
        return true;
    }
    spawn(lane: Lane, initial = false, chosen?: Species, flock?: Flight, land?: boolean, guest = false): Resident | undefined {
        const nightHost = this.cfg.rest && !initial && guest && lane === 'land' && chosen && campHosts.includes(chosen.id);
        if (this.cfg.rest && !initial && !nightHost && !(lane === 'air' && land === false && !chosen && !guest && !flock)) return;
        if (this.specials.blocksArrival(lane)) return;
        if (chosen?.appearance === 'extraordinary' || chosen?.special === 'mythic' && (this.specials.busy || this.cozy.busy)) return;
        if (!nightHost && this.residents.filter(a => a.lane === lane).length >= caps(this.cfg)[lane] + (guest ? 2 : 0))
            return;
        const r = this.rng;
        const site = lane === 'land' ? r.pick(['grove', 'grove', 'grove', 'meadow', 'meadow', 'shore'] as const) : undefined;
        const habitat = site ?? (lane === 'water' ? 'pond' : 'sky');
        const env = this.env, present = this.residents.map(a => a.species.id);
        const context = { hour: env.hour, weather: env.weather, habitat, season: env.season.blend.from,
            fullMoon: env.fullMoon, berries: env.berries.includes(1) };
        this.neighbors.season(this);
        // Favor a compatible neighbor within the chosen rarity tier. Keep
        // placement, eligibility, cooldowns and the shiny roll independent.
        const partnerFor = (id: number) => !initial && this.cfg.events > 0 && !this.cfg.rest &&
            present.some(other => leadMoments.get(other)?.some(key => moments[key].partners?.includes(id)) ||
                leadMoments.get(id)?.some(key => moments[key].partners?.includes(other)));
        const s = chosen ?? this.spawner.pick(r, lane, env.hour, env.weather, this.time, this.residents, habitat,
            candidate => contextBias(candidate.id, context, present) * this.neighbors.bias(this, candidate, lane) *
                (partnerFor(candidate.id) ? 1.6 : 1),
            { showers: env.showers, replacement: this.rain.replacements > 0, snow: env.snow });
        if (!s)
            return;
        let p = r.pick(site ? this.nav.entries[site] : this.nav.portals[lane]);
        const entrance = lane === 'land' && !initial ? landEntrance(this.nav, s.id, this.residents, r, guest, this.lastTrails[s.id]) : undefined;
        if (lane === 'land' && !initial && !entrance) return;
        if (entrance) p = entrance.point;
        if (lane === 'water' && !initial) {
            // Emerge in the lake, away from the inaccessible reach above the waterfall.
            p = this.nav.near({ x: 382, y: 148 }, 'water', r, 79);
        }
        if (initial) {
            if (lane === 'land') {
                // Grove visitors can start in a grassy patch or beside the orchard.
                // Choose by habitat even when a test or a preview supplies a species.
                const grove = s.habitats.length === 1 && s.habitats[0] === 'grove';
                const spots = grove ? [
                    ...this.map.grass.map(([x, y, width, height]) => ({ x: x + width / 2, y: y + height / 2 })),
                    ...this.map.berries.map(([x, y]) => ({ x, y: y + 13 }))
                ] : site === 'shore' ? this.nav.entries.shore :
                    [[128, 123], [205, 177], [224, 129], [130, 212], [275, 189], [149, 106], [219, 233], [92, 175]].map(v => ({ x: v[0], y: v[1] }));
                const avoidEast = this.stone.lastEast === s.id || this.residents.some(a => this.nav.eastBank(a));
                const available = avoidEast ? spots.filter(q => !this.nav.eastBank(q)) : spots;
                for (let i = 0; i < 12; i++) {
                    p = this.nav.near(r.pick(available.length ? available : spots), 'land', r, 19);
                    if (this.residents.every(a => distance(a, p) > 30))
                        break;
                }
            }
            else if (lane === 'water')
                p = this.nav.near({ x: 383, y: 148 }, 'water', r, 67);
        }
        if (guest && lane === 'water') {
            // Give an invited swimmer a clear stretch of water to rise through.
            const spots = [[375, 155], [406, 125], [403, 172], [361, 116]];
            let best = -1;
            for (const [x, y] of spots) {
                const point = this.nav.nearest({ x, y }, lane);
                const score = Math.min(36, ...this.residents.filter(b => !b.flight).map(b => distance(b, point)));
                if (score > best) {
                    best = score;
                    p = point;
                }
            }
        }
        if (lane === 'water' && largeSwimmer(s.id)) {
            if (this.residents.some(a => largeSwimmer(a.species.id))) return;
            const candidates = [[388, 150], [405, 146], [417, 155], [386, 169]].map(([x, y]) => this.nav.nearest({ x, y }, 'water'));
            const room = candidates.find(q => wideWater(this, q) && this.residents.every(a => a.flight || distance(a, q) > 24));
            if (!room) return;
            p = room;
        } else if (lane === 'water' && s.abilities.includes('wade')) {
            p = this.nav.nearest({ x: p.x < 390 ? 348 : 446, y: p.y < 147 ? 125 : 173 }, 'water');
        }
        if (lane !== 'air' && !entrance) {
            const clear = openSpawn(this, s, p, lane);
            if (!clear) return;
            p = clear;
        }
        if (lane !== 'air' && this.specials.blocks(p, this)) return;
        // Keep the old behavior RNG slot; color has its own independent sequence now.
        if (!s.primary && ![509,590,692,714,151].includes(s.id)) r.next();
        const a = makeResident(this.nextUid++, s, lane, p, r, initial, this.rollShiny());
        a.visitLeft *= residenceBonus(s.id);
        if (guest) {
            a.invited = true;
            a.socialLeft = 5;
            a.visitLeft = 95;
        }
        if (entrance) {
            a.passage = entrance.passage;
            a.path = entrance.path;
            if (entrance.passage === 'trail') {
                this.lastTrails[s.id] = p.y;
                facing(a, a.path[0]);
                setState(a, 'arrive', 9999);
            } else {
                a.dir = 0;
                setState(a, 'arrive', GRASS_FADE);
                this.fx.add('rustle', a, 1.85, .8);
            }
        } else if (lane === 'water' && !initial) {
            a.passage = 'lake';
            a.depth = 1;
            setState(a, 'arrive', LAKE_PASSAGE);
        }
        if (lane === 'air') {
            const bloom = s.id === 165 && !this.cfg.rest && this.cfg.events > 0 &&
                this.residents.find(b => moments['P-35'].partners!.includes(b.species.id) &&
                    !b.passage && b.x > 62 && b.x < 450 && b.y > 62 && b.y < 248 && !this.nav.isWater(b));
            beginFlight(a, flock ?? planFlight(a, this.map, r, this.cfg.speed, land, this.env.current.wind,
                this.residents.flatMap(b => b.flight?.stop && !b.flight.hover ? [b.flight.stop] : []),
                bloom || (dailyHabits[a.species.id] ? habitSite(this, a) : undefined)));
        }
        this.neighbors.register(this, a, !chosen && !guest);
        if (lane === 'land' && this.nav.eastBank(p)) this.stone.lastEast = s.id;
        this.residents.push(a);
        if (!guest) {
            this.spawner.record(s, this.time, lane);
            if (lane === 'land' && this.rain.replacements) this.rain.replacements--;
        }
        this.spawnCount++;
        if (lane === 'air' && !chosen && !guest && !flock && land !== false &&
            (s.id === 313 || s.id === 314) && !this.quiet && !this.cfg.rest && this.cfg.events > 0 &&
            (env.hour >= 19 || env.hour < 6) && env.current.rain < .25 && !this.cozy.busy && !this.specials.busy &&
            !present.includes(313) && !present.includes(314) && r.next() < .76) {
            const partner = this.species.find(b => b.id === (s.id === 313 ? 314 : 313));
            if (partner && this.spawner.rates[partner.rarity] > 0 &&
                this.time - (this.spawner.last.get(partner.id) ?? -Infinity) >= partner.cooldown) {
                const lead = a.flight!, follow = lanternFlight(lead);
                const peer = this.spawn('air', false, partner, s.id === 314 ? follow : lead);
                if (peer && s.id === 313) beginFlight(a, follow);
            }
        }
        return a;
    }
    invite(id: number, lane: Lane): InviteResult {
        if (this.cfg.rest) return 'occupied';
        const s = this.species.find(s => s.id === id);
        if (!s || !fits(s, lane) || !['land', 'air', 'water'].includes(lane))
            return 'invalid';
        if (s.appearance === 'extraordinary') {
            if (this.specials.active?.actor.species.id === id) return 'here';
            return this.specials.start(this,id) ? 'preparing' : 'occupied';
        }
        if (s.special === 'mythic' && this.residents.some(a => a.species.id === id))
            return 'here';
        if (this.queue.has(lane))
            return 'occupied';
        if (this.spawn(lane, false, s, undefined, undefined, true))
            return 'arriving';
        this.queue.set(lane, s);
        // Keep two discretionary spaces. If both are used, wait for one exit.
        // Air routes always finish at the far edge, even when the profile changes.
        if (lane !== 'air' && this.residents.filter(a => a.lane === lane).length >= caps(this.cfg)[lane] + 2) {
            const guest = this.residents.find(a => a.lane === lane && a.invited && !['depart', 'hide'].includes(a.state));
            if (guest)
                depart(guest, this.nav, this.rng);
        }
        return 'waiting';
    }
    populationChanged(before: Settings) {
        for (const lane of ['land', 'water', 'air'] as const) {
            const limit = caps(this.cfg)[lane], old = caps(before)[lane];
            if (limit > old) {
                this.quiet = 0;
                this.spawnIn[lane] = Math.min(this.spawnIn[lane], lane === 'land' ? 2 : lane === 'water' ? 5 : 9);
            }
            if (limit >= old)
                continue;
            const active = this.residents.filter(a => a.lane === lane && !['depart', 'hide'].includes(a.state));
            active.sort((a, b) => Number(!!b.invited) - Number(!!a.invited));
            for (const a of active.slice(limit))
                depart(a, this.nav, this.rng);
        }
    }
    // Keep the actual route, social state and gesture in place during the double take.
    // A synchronized scene waits on its own clock. Unrelated visitors carry on.
    holding(a: Resident) {
        const g = this.greeting;
        return !!g && g.hold > 0 && this.time <= g.started + g.hold && g.participants.includes(a);
    }
    reserved(a: Resident) {
        return !!a.crossing || !!a.splash || a.rainExit !== undefined || this.holding(a);
    }
    react(p: Point, selected?: Resident | null, paused = false): Greeting | undefined {
        this.greeting = undefined;
        const hit = selected === undefined ? this.residents.slice().reverse().find(a =>
            distance({ x: a.x, y: a.y - a.altitude - a.species.size * .4 }, p) < Math.max(8, a.species.size * .65)
        ) : selected;
        if (hit) {
            if (crossingTrail(hit)) return;
            const partner = hit.state === 'social' ? this.residents.find(b =>
                b.uid === hit.partner && b.partner === hit.uid && b.state === 'social') : undefined;
            const eating = hit.state === 'eat';
            const group = this.cozy.scene?.players;
            const participants = group?.some(p => p.a === hit) ?
                group.map(p => p.a).filter(a => a.state !== 'eat') : partner ? [hit, partner] : [hit];
            this.greeting = { subject: hit, partner, started: this.time, participants,
                symbol: eating ? 'surprise' : 'question', hold: eating || paused ? 0 : STEP * 5 };
            if (!paused && !eating) {
                if (partner) facing(partner, hit);
                if (!hit.crossing && this.nav.isWater(hit) && !hit.flight && !this.cfg.rest) this.fx.add('ripple', hit, 2.4, 1.3);
            }
            return this.greeting;
        }
        if (paused || this.cfg.rest) return;
        if (this.nav.isWater(p))
            this.fx.add('ripple', p, 2.6, 1.6);
        else {
            this.env.gust = Math.max(this.env.gust, .45);
            this.fx.add('rustle', p, 2.6, 1.2);
        }
    }
    private occasion() {
        const k = occasion(this.rng, this.env.hour, this.env.weather);
        const r = this.rng;
        if (k === 'flock') {
            const bird = this.spawn('air');
            if (!bird)
                return;
            if (bird.species.social > .45 && !bird.flight!.stop)
                this.pendingFlock = { species: bird.species, plan: bird.flight!, left: r.between(.78, 1.6), remaining: r.int(2) + 1 };
        }
        else if (k === 'pair') {
            if (!this.encounters.update(this, true))
                return;
        }
        else if (k === 'leap') {
            const fish = this.residents.find(a => a.species.abilities.includes('jump') && !this.reserved(a) && this.nav.isWater(a) && !['depart', 'hide', 'arrive', 'approach', 'social'].includes(a.state));
            if (!fish)
                return;
            fish.path = [];
            setState(fish, 'leap', 2.2);
            this.fx.add('ripple', fish, 2, 1.5);
        }
        else if (k === 'meteor') {
            this.fx.add('meteor', { x: r.between(364, 403), y: r.between(125, 154) }, 2.3);
        }
        else if (k === 'fireflies') {
            this.fx.add('fireflies', { x: r.between(60, 225), y: r.between(82, 235) }, r.between(23, 46), 1, r.between(0, 20));
        }
        else if (k === 'petals') {
            this.fx.add('petals', { x: r.between(25, 160), y: r.between(56, 172) }, r.between(15, 26), 1, r.between(0, 20));
        }
        if (k)
            this.eventCount++;
    }
    step(dt: number, stamp: number) {
        this.time += dt;
        if (this.greeting && this.time - this.greeting.started > 1.7) this.greeting = undefined;
        const oldWeather = this.env.weather;
        this.env.step(dt, this.cfg, stamp);
        this.neighbors.tick(this.time);
        if (this.env.weather !== oldWeather)
            this.weatherChanges++;
        this.fx.step(dt);
        this.rain.step(this);
        if (this.cfg.rest) {
            for (const a of this.residents) {
                if (a.crossing && a.crossing.elapsed < 0) a.crossing = undefined;
            }
            this.specials.step(this, dt);
            this.rest.step(this, dt);
        } else {
            if (this.rest.active) this.rest.wake(this);
            this.daytime(dt, oldWeather);
        }
        this.advanceResidents(dt);
        this.rain.checkSteps(this);
        if (!this.cfg.rest) this.quietMoments.step(this);
    }
    private daytime(dt: number, oldWeather: Environment['weather']) {
        const r = this.rng;
        this.quiet = Math.max(0, this.quiet - dt);
        this.calmIn -= dt;
        if (this.calmIn <= 0) {
            this.quiet = r.between(30, 90);
            this.calmIn = r.between(600, 1800);
        }
        for (const [lane, s] of this.queue) {
            if (this.spawn(lane, false, s, undefined, undefined, true))
                this.queue.delete(lane);
        }
        const lanes = ['land', 'water', 'air'] as const;
        for (const lane of lanes) {
            const activity = lane === 'water' ? 1 + this.env.current.rain * .22 : 1;
            if (lane === 'land' && this.rain.replacements) this.spawnIn.land = Math.min(this.spawnIn.land, 2);
            this.spawnIn[lane] -= dt * this.cfg.spawns * activity;
            if (this.spawnIn[lane] <= 0) {
                if (lane === 'land' && this.rain.replacements || !this.quiet || r.next() < .32)
                    this.spawn(lane);
                const mean = { land: 36, water: 66, air: 110 }[lane] / Math.max(.35, this.cfg.density);
                this.spawnIn[lane] = mean * .32 + r.wait(mean * .68);
            }
        }
        if (this.pendingFlock) {
            const f = this.pendingFlock;
            f.left -= dt;
            if (f.left <= 0) {
                if (!this.quiet)
                    this.spawn('air', false, f.species, f.plan);
                f.left = r.between(.8, 1.5);
                if (--f.remaining <= 0)
                    this.pendingFlock = undefined;
            }
        }
        this.specials.step(this, dt);
        this.stone.plan(this);
        this.cozy.step(this, dt, oldWeather);
        this.eventIn -= dt * this.cfg.events;
        if (this.eventIn <= 0) {
            if (!this.quiet && !this.specials.busy && !this.cozy.busy)
                this.occasion();
            this.eventIn = 145 + r.wait(335);
        }
        if (this.cfg.events > 0 && this.cfg.density > 0 && this.mew) {
            this.mewIn -= dt;
            if (this.mewIn <= 0 && this.showMew())
                this.mewIn = this.nextMew();
        }
        this.socialIn -= dt;
        if (this.socialIn <= 0) {
            if (!this.specials.sceneLocked) this.encounters.update(this);
            this.socialIn = .5;
        }
    }
    private advanceResidents(dt: number) {
        const r = this.rng;
        for (let i = this.residents.length - 1; i >= 0; i--) {
            const a = this.residents[i];
            a.prev.x = a.x;
            a.prev.y = a.y;
            a.prevGait = a.gait;
            a.prevDepth = a.depth;
            if (this.holding(a)) {
                a.prevHeight = a.altitude;
                if (a.crossing) a.crossing.prev = a.crossing.elapsed;
                if (a.splash) a.splash.prev = a.splash.elapsed;
                // These two animations use absolute world time instead of resident age.
                if (a.quietPose) a.quietPose.start += dt;
                if (a.swimStroke?.turn) a.swimStroke.turn.endsAt += dt;
                continue;
            }
            if (this.specials.watching(a)) {
                a.prevHeight = a.altitude;
                a.swimStroke = undefined;
                continue;
            }
            if (!this.cfg.rest || a.flight) a.age += dt;
            if (this.rain.control(this, a, dt)) continue;
            if (a.crossing && !this.specials.sceneLocked) {
                if (!this.cfg.rest) a.visitLeft -= dt;
                this.stone.control(this, a, dt);
                continue;
            }
            if (!a.flight && this.nav.outsideLake(a)) {
                if (!a.returningToLake) {
                    a.path = this.nav.returnToLake(a);
                    a.returningToLake = a.path.length > 0;
                    if (a.returningToLake) setState(a, 'swim', 2);
                }
                if (a.returningToLake) move(a, dt, Math.max(8, a.species.speed));
                a.swimStroke = undefined;
                continue;
            }
            a.returningToLake = false;
            if (this.specials.control(a, this, dt) ||
                    (this.cfg.rest ? this.rest.control(this, a, dt) : this.cozy.control(this, a, dt))) {
                a.swimStroke = undefined;
                continue;
            }
            if (a.state !== 'arrive' || !a.passage) a.visitLeft -= dt;
            a.timeLeft -= dt;
            a.socialLeft -= dt;
            if (a.flight) {
                if (advanceFlight(a)) {
                    this.residents.splice(i, 1);
                    continue;
                }
                if (!this.cfg.rest && a.species.special === 'mythic' && a.flight.stop &&
                    a.age >= a.flight.first && a.age < a.flight.first + a.flight.pause) {
                    const witness = this.residents.find(b => b !== a && !b.flight && !b.path.length &&
                        ['idle', 'look', 'rest'].includes(b.state) && distance(a, b) < 56);
                    if (witness) {
                        facing(a, witness);
                        if (!this.cozy.owns(witness)) facing(witness, a);
                    }
                } else if (!this.cfg.rest) {
                    this.neighbors.perch(this,a,dt);
                    this.cozy.airMotion(this, a, dt);
                }
                skirtLamp(a, this.nav.lamp);
                continue;
            }
            if (a.visitLeft <= 0 && !['depart', 'hide'].includes(a.state))
                depart(a, this.nav, r);
            if (a.state === 'hide' && a.timeLeft <= 0) {
                this.residents.splice(i, 1);
                continue;
            }
            if (a.state === 'hide' && a.passage === 'grass' && a.timeLeft < a.total && a.timeLeft + dt >= a.total)
                this.fx.add('rustle', a, 1.65, .65);
            if (a.path.length && this.specials.sceneLocked && this.specials.blocks(a.path[0], this) && !this.specials.blocks(a, this)) {
                if (a.passage) continue;
                a.path = [];
                setState(a, 'look', 2);
            }
            if (a.path.length) {
                const base = a.species.speed * a.speedFactor * this.cfg.speed;
                const speed = a.passage === 'trail' ? (this.cfg.rest && a.state === 'arrive' ? 17 :
                    a.rainExit !== undefined ? Math.max(19 * this.cfg.speed, trailSpeed(this, a)) : trailSpeed(this, a)) :
                    base * (a.state === 'depart' ? 1.1 : a.state === 'submerge' ? .64 : 1);
                advanceRoute(this, a, dt, swimTurnSpeed(a, this.nav, this.time, dt, speed));
                if (!a.path.length) {
                    if (a.state === 'depart') {
                        if (a.passage === 'trail') {
                            this.residents.splice(i, 1);
                            continue;
                        }
                        beginFarewell(a);
                    }
                    else if (a.state === 'submerge')
                        a.timeLeft = Math.max(.5, a.timeLeft);
                    else if (a.state === 'shelter')
                        setState(a, 'rest', r.between(14, 32));
                    else if (a.state === 'approach')
                        a.timeLeft = 25;
                    else if (a.berry !== undefined)
                        this.decide(a);
                    else if (this.cfg.rest || !this.neighbors.reached(this, a))
                        setState(a, 'idle', this.nav.isWater(a) ? r.between(.45, 1.6) : r.between(3, 11));
                }
            }
            else if (a.timeLeft <= 0 && a.state !== 'hide') {
                if (a.state === 'arrive' && a.passage) {
                    setState(a, 'idle', r.between(.7, 1.65));
                } else {
                    if (a.state === 'leap') {
                        this.fx.add('splash', a, 1.1, 1.25);
                        this.fx.add('ripple', a, 2.6, 1.6);
                    }
                    this.decide(a);
                }
            }
            const wet = this.nav.isWater(a);
            const submerge = a.state === 'submerge' || a.state === 'hide' && wet;
            const lakePassage = wet && a.passage === 'lake' && (a.state === 'arrive' || a.state === 'hide');
            const targetDepth = submerge ? (lakePassage ? 1 : .94) : wet && a.lane !== 'air' && a.state !== 'leap' ? .21 : 0;
            const beforeDepth = a.depth;
            a.depth += clamp(targetDepth - a.depth, -dt * (lakePassage ? .34 : .23), dt * (lakePassage ? .33 : .26));
            if (lakePassage && (beforeDepth < .57) !== (a.depth < .57))
                this.fx.add('ripple', a, 2.1, .60 + a.species.size / 45);
            if (wet && !lakePassage && a.depth < .80 && a.state !== 'hide') {
                a.footprint -= dt * (a.path.length ? 1 : .43);
                if (a.footprint <= 0) {
                    this.fx.add('ripple', a, 2.3, .52 + a.species.size / 32);
                    a.footprint = r.between(4, 10);
                }
            }
        }
    }
    private decide(a: Resident) {
        if (a.state === 'social' && a.partner !== undefined) {
            const b = this.residents.find(p => p.uid === a.partner);
            if (b?.partner === a.uid && b.state === 'social') this.neighbors.remember(this,a,b);
        }
        if (this.neighbors.decide(this, a)) return;
        decide(a, this.nav, this.env, this.fx, this.rng, this.residents);
        if (a.state === 'eat' && a.snack) this.cozy.ordinaryBite(this, a);
    }
    resume(gap: number) {
        this.env.settle(gap, this.cfg);
        for (const a of this.residents) {
            a.prev.x = a.x;
            a.prev.y = a.y;
        }
    }
}
export class FixedClock {
    private accumulator = 0;
    private previous: number | undefined;
    advance(now: number, step: (dt: number) => void, resume: (gap: number) => void) {
        if (this.previous === undefined) {
            this.previous = now;
            return 0;
        }
        const dt = Math.max(0, (now - this.previous) / 1000);
        this.previous = now;
        if (dt > 1) {
            this.accumulator = 0;
            resume(dt);
            return 0;
        }
        this.accumulator += dt;
        while (this.accumulator >= STEP) {
            step(STEP);
            this.accumulator -= STEP;
        }
        return this.accumulator / STEP;
    }
}
