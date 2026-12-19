import { accentTree, seasonalAir } from './season-art.js';
import { edgeOpacity, type FramedEdges } from './frame-edges.js';
import { ResidentPicking, type Footprint } from './resident-picking.js';
import { crossingTrail } from './resident-visits.js';
import { groundPetal } from './meadow-weather.js';
import { blossom, hollows } from './cozy-sites.js';
import { firelight, drawCozyGround, drawCozyAir, drawTrail } from './cozy-art.js';
import { Landscape } from './landscape.js';
import { balloon, bubble, exchange, rainMark, sleepCue, tapMark, tapPose } from './dialogue.js';
import { stoneLift } from './stepping-stone.js';
import { landings, splashLift } from './rain.js';
import { glint } from './note-art.js';
import { branches } from './orchard.js';
import { berryGrip, drawBites, feedingPose } from './feeding.js';
import { idleDrawing, quietFrame, slakothFrame, yawnDetail } from './quiet-poses.js';
import { waterline, waterPose } from './swimming.js';
import { Assets } from './assets.js';
import { Atmosphere, light } from './atmosphere.js';
import type { Greeting, World } from './world.js';
import type { Resident } from './behaviour.js';
import { clamp, type Point, type Prop, type Rect, type SheetSet } from './types.js';
type SceneryProp = Prop & {
    phase: number;
    berry: number;
    flower?: number;
};
import { viewport, type Presentation } from './display.js';
export { viewport } from './display.js';

const stateProgress = (a: Resident, f: number) => clamp(1 - (a.timeLeft - f * .125) / Math.max(.01, a.total), 0, 1);
const between = (before: number | undefined, now: number, f: number) => before === undefined ? now : before + (now - before) * f;
// These sleeping sheets lie flat or tip nose-first. Let their upright swim
// artwork drift quietly at the surface instead, including the owner's Magikarp.
const floatAsleep = new Set([129, 550, 767, 846, 370, 456, 171, 120, 226]);
const lakePassage = (a: Resident) => a.passage === 'lake' && (a.state === 'arrive' || a.state === 'hide');

function residentOpacity(a: Resident, progress: number) {
    let alpha = a.shelterAlpha ?? 1;
    if (a.passage === 'trail' || lakePassage(a)) return alpha;
    if (a.state === 'hide') alpha *= 1 - progress;
    else if (a.state === 'arrive' && a.lane !== 'air') alpha *= progress;
    return alpha;
}

function residentEdges(a: Resident, framed: FramedEdges, wet: boolean): FramedEdges {
    if (a.passage === 'trail') return { left: !!framed?.left, right: !!framed?.right, top: true, bottom: true };
    if (!framed || wet || a.lane === 'air' || a.species.appearance === 'extraordinary') return framed;
    return { ...framed, top: false, bottom: false };
}

export class Renderer {
    frameEdges?: FramedEdges;
    camera?: Presentation;
    greeting?: Greeting;
    private marks: Footprint[] = [];
    private firstSeen = new WeakMap<Resident, number>();
    readonly ctx: CanvasRenderingContext2D;
    readonly air: Atmosphere;
    readonly landscape: Landscape;
    private props: SceneryProp[];
    private picking = new ResidentPicking();
    portrait(subject: Resident) {
        return this.picking.bodyFor(subject);
    }
    residentFootprints(subject: Resident) {
        return [...this.picking.footprints(subject, this.greeting?.partner), ...this.marks];
    }
    residentAt(point: Point) {
        return this.picking.at(point);
    }
    constructor(readonly canvas: HTMLCanvasElement, readonly assets: Assets, seed: number) {
        canvas.width = 512;
        canvas.height = 300;
        const c = canvas.getContext('2d', { alpha: false });
        if (!c)
            throw Error('Canvas 2D is unavailable.');
        this.ctx = c;
        this.ctx.imageSmoothingEnabled = false;
        this.landscape = new Landscape(assets, seed);
        this.air = new Atmosphere(c, assets.map, seed, this.landscape);
        const m = assets.map;
        this.props = [...m.props.map(p => ({ ...p, phase: (p.x * 11 + p.y * 7) % 91, berry: m.berries.findIndex(([x, y]) => x === p.x && y === p.y) })),
            ...m.flowers.map(([x, y, n], i) => ({ x, y, k: 'flower' + n, phase: (x * 3 + y * 7) % 83, berry: -1, flower: i }))].sort((a, b) => a.y - b.y);
    }
    resize() {
        const s = viewport(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
        this.canvas.style.width = s.width + 'px';
        this.canvas.style.height = s.height + 'px';
    }
    private tile(rect: Rect, x: number, y: number) {
        const [sx, sy, sw, sh] = rect;
        this.picking.scenery(this.assets.scenery, rect, x, y, this.ctx.globalAlpha);
        this.ctx.drawImage(this.assets.scenery, sx, sy, sw, sh, Math.round(x - sw / 2), Math.round(y - sh + 1), sw, sh);
    }
    private plant(p: SceneryProp, t: number, w: World, wind: number) {
        const c = this.ctx, style = this.assets.map.atlas[p.visual ?? p.k];
        if (!style)
            return;
        const visitor = w.specials.active;
        if (visitor?.kind === 'runner' && [244, 245].includes(visitor.actor.species.id) && p.k.startsWith('grass'))
            wind += Math.max(0, 1 - Math.hypot(p.x - visitor.actor.x, p.y - visitor.actor.y) / 42) * .8;
        wind += w.env.gustAt(p.x) * (.8 - w.env.current.rain * .52) * w.cfg.ambient;
        const osc = Math.sin(t * .75 + p.phase * .34) + .42 * Math.sin(t * .41 + p.phase);
        const dx = osc * wind > .52 ? 1 : osc * wind < -.80 ? -1 : 0;
        if (p.flower !== undefined && blossom(w, p.flower) === 'absent') return;
        const flexible = p.flower !== undefined || p.k.startsWith('grass') || p.k.startsWith('reeds') || p.k.startsWith('fern');
        const baseX = p.x + (flexible ? dx : 0);
        this.landscape.tile(c, style.base, baseX, p.y, w);
        this.picking.scenery(this.assets.scenery, style.base, baseX, p.y, c.globalAlpha, p.k);
        if (p.k === 'tree' && hollows.some(h => h.x === p.x && h.y === p.y)) {
            c.fillStyle = '#72705a';
            c.fillRect(p.x - 2, p.y - 5, 5, 4);
            c.fillStyle = '#38433a';
            c.fillRect(p.x - 1, p.y - 4, 3, 3);
            c.fillRect(p.x, p.y - 5, 1, 1);
        }
        if (style.crown) {
            const evergreen = p.k === 'cedar' || p.k === 'berry' || p.k === 'tree' && (p.x + 3 * p.y) % 17 < 3;
            this.landscape.tile(c, style.crown, p.x + dx, p.y, w, p.k === 'tree' && accentTree(p.x, p.y), evergreen);
            this.landscape.rim(c, style.crown, p.x + dx, p.y, w);
            this.picking.scenery(this.assets.scenery, style.crown, p.x + dx, p.y, c.globalAlpha, p.k);
        }
        if (p.berry >= 0) {
            for (let slot = 0; slot < branches.length; slot++) {
                const key = w.env.orchard.tile(p.berry, slot);
                if (!key)
                    continue;
                const [bx, by] = branches[slot], rect = w.map.atlas[key].base;
                this.tile(rect, p.x + bx, p.y + by);
            }
        }
    }
    private drawShadow(x: number, y: number, rx: number, wet: boolean, alpha: number) {
        const c = this.ctx;
        const r = Math.max(2, Math.round(rx));
        x = Math.round(x);
        y = Math.round(y);
        c.globalAlpha = alpha;
        c.fillStyle = wet ? '#386e7b' : '#536b50';
        c.fillRect(x - r + 1, y - 2, 2 * r - 2, 4);
        c.fillRect(x - r, y - 1, 2 * r, 2);
        c.globalAlpha = 1;
    }
    private resident(a: Resident, w: World, f: number, t: number) {
        // Finish the in-flight interpolation on the tap frame, then keep the
        // underlying gesture on one frame until its own clock runs again.
        if (this.greeting && w.time > this.greeting.started && w.holding(a)) f = 0;
        const stateAge = a.total - a.timeLeft + f * .125;
        const reaction = this.greeting && tapPose(this.greeting, a, t, this.air.reducedMotion);
        const beat = reaction ?? (a.state === 'social' ? exchange(a, stateAge, this.air.reducedMotion) : undefined);
        const wet = !a.crossing && w.nav.isWater(a) && a.lane !== 'air';
        const meal = a.state === 'eat' && a.snack && !wet && !a.flight && !a.path.length ?
            feedingPose(a, w.map, stateAge) : undefined;
        const c = this.ctx, entryX = a.prev.x + (a.x - a.prev.x) * f + (beat?.x ?? meal?.lean ?? 0);
        const entryY = a.prev.y + (a.y - a.prev.y) * f;
        const inFlight = a.lane === 'air' && a.state !== 'perch';
        const mythic = a.species.special === 'mythic';
        const sleepingPose = a.state === 'sleep' && !w.specials.watching(a);
        const sleepKey = a.shiny ? 'shinySleep' : 'sleep';
        const nap = sleepingPose && (!wet || !floatAsleep.has(a.species.id)) ? this.assets.get(a.species, sleepKey) : undefined;
        // A missing shiny sleep clip can resolve to the directional walking sheet.
        // Keep the current idle/swim pose until the genuine resting sheet is ready.
        const nativeNap = nap?.frame.dirs === 1 ? nap : undefined;
        const profile = a.species.special === 'leap' || a.mode === 'amphibious';
        const shuffle = w.cfg.rest && a.state === 'look' && a.gait !== a.prevGait && !wet;
        const quiet = !wet && !shuffle && !w.specials.watching(a) ? quietFrame(a, t) : undefined;
        const idle = (a.species.id === 25 || a.species.id === 265) && !wet && !quiet && !w.cfg.rest &&
            !w.cozy.owns(a) && !w.specials.sceneLocked ?
            idleDrawing(a, a.age + f * .125) : undefined;
        const waiting = !wet && !a.flight && a.path.length > 0 && a.gait === a.prevGait;
        let key: keyof SheetSet;
        if (a.dance)
            key = a.shiny ? 'shinyDance' : 'dance';
        else if (inFlight)
            key = mythic && !a.shiny ? 'idle' : a.shiny ? 'shinyFly' : 'fly';
        else if (nativeNap)
            key = sleepKey;
        else if (a.species.id === 287 && !meal && a.dir % 2 && !this.assets.custom?.[a.species.art])
            key = a.shiny ? 'shiny' : 'walk';
        else if (waiting)
            key = a.shiny ? 'shinyIdle' : 'idle';
        else if (shuffle)
            key = a.shiny ? 'shiny' : 'walk';
        else if (wet && (a.species.id === 129 || a.species.primary))
            key = a.shiny ? 'shinySwim' : 'swim';
        else if (a.shiny)
            key = wet && profile || !a.path.length ? 'shinyIdle' : 'shiny';
        else if (mythic)
            key = 'idle';
        else if (wet)
            key = profile ? 'idle' : 'walk';
        else
            key = a.path.length ? 'walk' : 'idle';
        if (inFlight && !mythic && a.flight?.stop && a.age < .5)
            this.assets.get(a.species, a.shiny ? 'shiny' : 'idle');
        const gesture = !wet && !inFlight && !a.path.length && !w.specials.watching(a) ? a.gesture : undefined;
        const elapsed = gesture ? a.age - gesture.started + f * .125 : 0;
        const extra = meal ? (meal.native ? this.assets.gesture(a.species, 'Eat', a.shiny, 0) : undefined) :
            quiet?.clip ? this.assets.gesture(a.species, quiet.clip, a.shiny, quiet.dir) :
            idle?.sit !== undefined ? this.assets.gesture(a.species, 'Sit', a.shiny, 4) :
            gesture && elapsed < gesture.duration ?
            this.assets.gesture(a.species, gesture.key, a.shiny, a.dir) : undefined;
        const art = extra ?? nativeNap ?? this.assets.get(a.species, key);
        if (!art)
            return;
        const sheet = art.frame, base = this.assets.reference(a.species) ?? sheet;
        // All sheets use the same pixel pitch. Transparent margins and raised wings
        // must never affect body size. Scale only the finished scene in viewport().
        const prog = stateProgress(a, f);
        const gait = between(a.prevGait, a.gait, f);
        const spray = a.splash && between(a.splash.prev, a.splash.elapsed, f);
        const jump = a.crossing ? stoneLift(a.crossing, f) : spray ? splashLift(spray) :
            a.state === 'leap' ? Math.sin(prog * Math.PI) * 14 : 0;
        const hide = residentOpacity(a, prog);
        let bob = wet ? Math.sin(t * 1.9 + a.phase) * (a.species.id === 270 ? .22 : .68) : inFlight ? Math.sin(t * 1.35 + a.phase) * 1.5 : a.state === 'eat' ? Math.max(0, Math.sin(t * 2 + a.phase)) * 1.6 : 0;
        if (sleepingPose) bob = wet ? .56 * Math.sin(t * .81 + a.phase) : 0;
        if (meal) bob = meal.lift;
        if (quiet) bob = quiet.lift;
        if (beat && !(wet && reaction)) bob += wet ? Math.min(1.5, beat.lift * .62) : beat.lift;
        const altitude = a.flight ? a.prevHeight + (a.altitude - a.prevHeight) * f : a.altitude;
        const x = Math.round(entryX - sheet.anchorX), footY = entryY - altitude - jump - bob;
        const depth = wet ? between(a.prevDepth, a.depth, f) : 0;
        const revealed = wet ? (1 - depth * .86) * hide : hide;
        if (revealed > .02 && depth < .88) {
            let frame = 0, turning = false;
            const hasIdle = (key === 'idle' || key === 'shinyIdle' || a.dance) && art.frame !== base &&
                (!a.shiny || a.dance || sheet === this.assets.pack[a.species.art]?.shinyIdle ||
                    sheet === this.assets.custom[a.species.art]?.shinyIdle);
            const sleeping = key === 'sleep' || key === 'shinySleep';
            if (shuffle || a.path.length || a.lane === 'air' && a.state !== 'perch') {
                const v = inFlight ? t * (mythic ? 1.9 : 6) + a.phase : gait * .38;
                frame = !inFlight && a.gait === a.prevGait ? 0 : Math.floor(v) % sheet.frames;
                if (inFlight && a.species.id === 334) {
                    const flap = (a.age + f * .125) % 4.5;
                    frame = flap < .82 ? Math.min(sheet.frames - 1, Math.floor(flap * 5)) : 0;
                }
                if (inFlight && !mythic && !a.species.primary && (t + a.phase) % 5.1 > 4.15)
                    frame = 0;
            }
            // These idle sheets include a leap or a long arched pose.
            // Keep the neutral drawing between steps and intentional gestures.
            else if (!extra && !nativeNap && (
                sheet.file === 'local-assets/residents/25-idle.png' || sheet.file === 'local-assets/residents/25-shiny-walk.png' ||
                sheet.file === 'local-assets/residents/265-idle.png' || sheet.file === 'local-assets/residents/265-shinyIdle.png'))
                frame = 0;
            else if (hasIdle || (sleeping && sheet !== base)) {
                const duration = sheet.durations.reduce((sum, z) => sum + z, 0);
                let phase = (t * (sleeping ? 6 : 8) + a.phase) % duration;
                while (frame < sheet.frames - 1 && phase >= sheet.durations[frame])
                    phase -= sheet.durations[frame++];
            }
            else if (a.state === 'social' || a.state === 'look')
                frame = Math.floor((t + a.phase) * .8) % sheet.frames;
            const glance = !extra && !quiet && !wet && !sleepingPose ? reaction?.dir : undefined;
            let dir = sheet.dirs === 1 ? 0 : (glance ?? idle?.dir ?? a.dir) % sheet.dirs;
            const sky = w.specials.active?.actor;
            if (w.specials.watching(a) && sky && !wet && sheet.dirs > 1)
                dir = sky.x > a.x ? 3 : 5;
            if (wet && !sleeping) {
                ({ dir, frame, turning } = waterPose(a, sheet, sleepingPose ? t * .16 : t));
                if (a.species.special === 'leap' && sheet === base)
                    frame = 0;
            }
            if (meal) {
                dir = sheet.dirs === 1 ? 0 : meal.dir;
                frame = (meal.native ? extra : hasIdle) && meal.frame < sheet.frames ? meal.frame : 0;
            } else if (quiet) {
                dir = sheet.dirs === 1 ? 0 : quiet.dir;
                frame = (quiet.clip ? extra : hasIdle) && quiet.frame < sheet.frames ? quiet.frame : 0;
            } else if (idle?.sit !== undefined && extra) {
                frame = idle.sit;
            } else if (w.cfg.rest && !wet && !nativeNap && !shuffle && !a.flight && !a.path.length) {
                frame = 0;
            } else if (extra && gesture) {
                const end = Math.min(gesture.hold ?? sheet.frames - 1, sheet.frames - 1);
                const length = sheet.durations.slice(0, end + 1).reduce((sum, d) => sum + d, 0);
                let phase = elapsed * 18;
                frame = 0;
                while (frame < end && phase >= sheet.durations[frame]) phase -= sheet.durations[frame++];
                if (gesture.hold !== undefined && elapsed >= 1.15 && length > 20) frame = end;
            } else if (a.state === 'perch')
                frame = 0;
            if (a.species.id === 287 && !meal && !extra && !nativeNap)
                frame = slakothFrame(sheet, dir, gait, a.gait !== a.prevGait && (a.path.length > 0 || shuffle)) ?? frame;
            // The first two native sitting drawings have 5 and 3 empty rows
            // beneath the feet. Ground them before easing down to the last pose.
            const sole = a.species.id === 25 && sheet.file.startsWith('local-assets/residents/25-signature-sit-') ?
                [23, 25, 28][frame] : sheet.feet?.[dir * sheet.frames + frame] ?? sheet.anchorY;
            const anchor = inFlight ? sheet.anchorY : sole;
            // Clip at the waterline and keep a faint view of the fin below it.
            const surfaceCut = wet ? waterline(a, sheet, sole, dir, sleeping) : 0;
            const dip = depth <= .21 ? surfaceCut * depth / .21 : surfaceCut + (depth - .21) * (anchor + 1);
            // A startled swimmer peeks out a little further at the same waterline.
            const peek = wet && reaction ? reaction.lift * .62 : 0;
            // Bob through the waterline, keeping it attached to the wake.
            const afloat = wet && a.mode === 'water' && jump < 1 ? bob : 0;
            const cut = Math.max(0, Math.round(dip - peek - afloat)), h = wet ? clamp(sole + 1 - cut, 1, sheet.h) : sheet.h;
            const dy = Math.round(footY + afloat - anchor + cut);
            const exposure = edgeOpacity(residentEdges(a, this.frameEdges, wet), x, dy, sheet.w, h);
            const opacity = exposure * hide * clamp(1 - Math.max(0, depth - .21) * 1.6, 0, 1);
            if (opacity <= 0) return;
            if (wet && jump < 2 && depth < .58) {
                const vertical = !sleepingPose && !turning && sheet.dirs === 8 && (dir === 0 || dir === 4);
                const sign = vertical ? (dir === 0 ? 1 : -1) : (a.swimDir === 2 ? 1 : -1);
                const half = Math.round(a.species.size * .42);
                const edge = Math.round(entryX), line = Math.round(entryY);
                const streak = (along: number, offset: number, len: number, alpha: number) => {
                    if (len <= 0) return;
                    const start = sign * along - (sign === 1 ? len - 1 : 0);
                    const x = edge + (vertical ? offset : start), y = line + (vertical ? start : offset);
                    const width = vertical ? 1 : len, height = vertical ? len : 1;
                    const end = { x: x + width - 1, y: y + height - 1 };
                    if (end.y >= w.nav.lakeSouthLimit || !w.nav.isWater({ x, y }) || !w.nav.isWater(end))
                        return;
                    c.globalAlpha = opacity * alpha * (sleepingPose ? .42 : turning ? .65 : 1);
                    c.fillRect(x, y, width, height);
                };
                c.fillStyle = '#c4f1ff';
                streak(half, 0, 2, .75);
                streak(half - 2, 1, 4, .70);
                streak(half - 6, 2, half, .58);
                if (a.path.length && !reaction) {
                    // Broken parallel strokes travel back along both sides of the wake.
                    const shift = Math.floor(gait * .50) % 7;
                    // Current can carry a resting fish tail-first. The wake follows actual travel.
                    const motion = vertical ? a.y - a.prev.y : a.x - a.prev.x;
                    const wake = Math.abs(motion) > .02 ? Math.sign(motion) * sign : 1;
                    for (let bank = -1; bank <= 1; bank += 2) {
                        streak(wake * (-half + 3), 2 * bank, 5, .57);
                        streak(wake * (-half - 2), 3 * bank, 5, .44);
                        streak(wake * (-half - 6 - shift), 4 * bank, 4, .40 - shift * .045);
                    }
                }
            }
            if (mythic) {
                c.fillStyle = '#fff6e6';
                const trail = a.flight && a.flight.to.x > a.flight.from.x ? -1 : 1;
                for (let i = 0; i < 3; i++) {
                    const p = (t * .86 + i / 3) % 1;
                    const px = Math.round(entryX + trail * (10 + 26 * p)), py = Math.round(footY - 11 + Math.sin(t * 2 + i * 1.91) * 6 + 5 * p);
                    c.globalAlpha = exposure * .88 * (1 - p);
                    c.fillRect(px, py, 1, 1);
                    if (p < .44) {
                        c.fillRect(px - 1, py, 3, 1);
                        c.fillRect(px, py - 1, 1, 3);
                    }
                }
            }
            if (a.crossing && a.crossing.elapsed >= 0) {
                this.drawShadow(entryX, entryY, Math.min(7, a.species.size * .31) - jump * .17, false, .33 - jump * .013);
            }
            if (!wet && (!inFlight || altitude < 14))
                this.landscape.reflectActor(c, w, art, frame * sheet.w, dir * sheet.h, sheet.w, h, x, dy, entryY, opacity, t);
            const gift = w.cozy.gifts.find(g => g.carrying && g.owner === a.uid);
            const behind = dir >= 3 && dir <= 5;
            const carry = () => {
                if (!gift) return;
                c.globalAlpha = opacity;
                const grip = berryGrip(art, a.species.id, dir, frame, sole);
                const fruit = w.map.atlas['ripe' + gift.kind].base;
                const hand = { x: x + grip.x + (behind ? dir === 3 ? 1 : -1 : 0), y: dy + grip.y + Math.floor(fruit[3] / 2) - 1 };
                const branch = gift.origin ?? hand;
                const lift = clamp((t - (gift.lifted ?? w.time - 2)) / .48, 0, 1);
                this.tile(fruit, branch.x + (hand.x - branch.x) * lift,
                    branch.y + (hand.y - branch.y) * lift - 2 * Math.sin(lift * Math.PI));
                c.globalAlpha = 1;
            };
            if (behind) carry();
            c.globalAlpha = opacity;
            c.drawImage(art.image, frame * sheet.w, dir * sheet.h, sheet.w, h, x, dy, sheet.w, h);
            if (quiet?.kind === 'yawn') yawnDetail(c, a, sheet.file, x + sheet.anchorX, dy + anchor, quiet.u);
            this.picking.body(a, art.image, frame * sheet.w, dir * sheet.h, x, dy, sheet.w, h, c.globalAlpha);
            if (wet && cut > 0 && depth < .46 && h < sheet.h) {
                const under = Math.min(sheet.h - h, cut, 3);
                c.globalAlpha = opacity * .27;
                c.drawImage(art.image, frame * sheet.w, dir * sheet.h + h, sheet.w, under, x, dy + h, sheet.w, under);
                this.picking.body(a, art.image, frame * sheet.w, dir * sheet.h + h, x, dy + h, sheet.w, under, c.globalAlpha);
                if (cut >= 4 && jump < 1 && a.mode === 'water') {
                    // A broken reflection crosses the near fin at the actual clip edge.
                    const mid = Math.round(entryX + 1.5 * Math.sin(t * 1.8 + a.phase));
                    c.globalAlpha = opacity * (sleepingPose ? .46 : .62);
                    c.fillStyle = '#b7eaef';
                    c.fillRect(mid - 5, dy + h, 5, 1);
                    c.fillRect(mid + 2, dy + h + 1, 3, 1);
                }
            }
            c.globalAlpha = 1;
            if (!behind) carry();
            if (meal) drawBites(c, this.assets.scenery, w.map, meal, { x: entryX, y: footY });
            if (spray) this.spray(entryX, entryY, spray);
        }
    }
    private spray(x: number, y: number, t: number) {
        const c = this.ctx;
        for (const end of landings) {
            const u = (t - end) / .55;
            if (u < 0 || u >= 1) continue;
            c.globalAlpha = .9 * (1 - u * u);
            this.air.ring(c, x, y, 3 + u * 10, '#d6f4f4');
            for (const side of [-1, 1]) for (let i = 0; i < (this.air.reducedMotion ? 1 : 3); i++) {
                const dx = Math.round(x + side * (3 + u * (8 + 4 * i)));
                const dy = Math.round(y + 1 - 4 * u * (1 - u) * (i === 1 ? 10 : 5 + i));
                c.fillStyle = '#739bb0';
                c.fillRect(dx, dy, 2, 2);
                c.fillStyle = '#e0faf8';
                c.fillRect(dx, dy - 1, 1, 2);
            }
            c.globalAlpha = 1;
        }
    }
    private trailExposure = (id: number, x: number, y: number) => {
        const owner = this.assets.species.find(species => species.id === id);
        const sheet = owner && this.assets.reference(owner);
        if (!sheet) return 0;
        return edgeOpacity(this.frameEdges, x - sheet.anchorX, y - sheet.anchorY, sheet.w, sheet.h);
    };
    private prelude(w: World, f: number) {
        const arrival = w.specials.arrival, request = arrival?.request ?? w.specials.queued;
        if (request) {
            const species = w.species.find(s => s.id === request.id)!;
            for (const key of (request.id === 130 ? ['idle','shinyIdle','rearUp','shinyRearUp'] : [144,145,146].includes(request.id) ? ['fly','shinyFly'] : ['walk','shiny']) as (keyof SheetSet)[])
                this.assets.get(species, key);
        }
        if (!arrival || arrival.kind !== 'lake' || w.specials.active) return;
        const c = this.ctx, {x,y} = arrival.anchor, age = arrival.age + f * .125;
        c.save(); c.clip(this.landscape.clip);
        c.globalAlpha = Math.min(1, age / 1.6) * .35; c.fillStyle = '#253e68';
        for (let row=-7; row<=7; row++) {
            const half=Math.round(32*Math.sqrt(1-(row/8)**2));
            c.fillRect(Math.round(x)-half,Math.round(y)+row,half*2,1);
        }
        for (let i=0;i<3;i++) {
            const phase=(age*.45+i/3)%1;c.globalAlpha=(1-phase)*.45*Math.min(1,age);
            this.air.ring(c,x,y,12+phase*37,'#c7e0d1');
        }
        c.restore();
    }
    private extraordinary(w: World, f: number, t: number) {
        const v = w.specials.active;
        if (!v)
            return;
        const a = v.actor, c = this.ctx, age = v.age + (w.holding(a) ? 0 : f * .125);
        if (v.kind !== 'lake') {
            this.resident(a, w, f, t);
            return;
        }
        const rise = age < 2 ? 0 : age < 5 ? (age - 2) / 3 : age < 7 ? 1 : age < 10 ? 1 - (age - 7) / 3 : 0;
        c.save();
        c.clip(this.landscape.clip);
        c.globalAlpha = Math.min(1, age / 2) * Math.max(0, 1 - Math.max(0, age - 8) / 4) * .35;
        c.fillStyle = '#253e68';
        for (let y = -7; y <= 7; y++) {
            const half = Math.round(32 * Math.sqrt(1 - (y / 8) ** 2));
            c.fillRect(Math.round(a.x) - half, Math.round(a.y) + y, half * 2, 1);
        }
        for (let i = 0; i < 3; i++) {
            const phase = (age * .45 + i / 3) % 1;
            c.globalAlpha = (1 - phase) * .6 * Math.min(1, age / 2) * Math.min(1, (12 - age) / 2);
            this.air.ring(c, a.x, a.y, 12 + phase * 37, '#c7e0d1');
        }
        if (age < 3)
            for (let i = 0; i < 5; i++) {
                const phase = (age * .8 + i * .23) % 1;
                c.globalAlpha = (1 - phase) * .55;
                c.fillStyle = '#c1d9d3';
                c.fillRect(Math.round(a.x + Math.sin(i * 2.7) * 17), Math.round(a.y - phase * 12), 2, 2);
            }
        c.restore();
        const roar = age >= 5 && age < 7;
        if (roar) {
            c.save();
            c.clip(this.landscape.clip);
            c.fillStyle = '#d1e6d9';
            for (const sign of [-1, 1]) {
                const phase = ((age - 5) * 1.6) % 1;
                c.globalAlpha = (1 - phase) * .75;
                c.fillRect(Math.round(a.x + sign * (23 + phase * 9)), Math.round(a.y - Math.sin(phase * Math.PI) * 6), 2, 2);
            }
            c.restore();
        }
        const key = roar ? (a.shiny ? 'shinyRearUp' : 'rearUp') : (a.shiny ? 'shinyIdle' : 'idle');
        const art = this.assets.get(a.species, key);
        if (!art || rise <= 0)
            return;
        const sheet = art.frame, dir = sheet.dirs === 1 ? 0 : a.dir % sheet.dirs;
        const duration = sheet.durations.reduce((sum, n) => sum + n, 0);
        let phase = roar ? (age - 5) / 2 * duration : (age * 8) % duration, frame = 0;
        while (frame < sheet.frames - 1 && phase >= sheet.durations[frame])
            phase -= sheet.durations[frame++];
        const sole = sheet.feet?.[dir * sheet.frames + frame] ?? sheet.anchorY;
        const reaction = tapPose(this.greeting, a, t, this.air.reducedMotion);
        const x = Math.round(a.x - sheet.anchorX), y = Math.round(a.y - sole + (1 - rise) * (sole + 1) - (reaction?.lift ?? 0));
        c.save();
        c.beginPath();
        c.rect(0, 0, 512, Math.round(a.y + 2));
        c.clip();
        c.globalAlpha = .95;
        c.drawImage(art.image, frame * sheet.w, dir * sheet.h, sheet.w, sheet.h, x, y, sheet.w, sheet.h);
        const aboveWater = Math.min(sheet.h, Math.round(a.y + 2) - y);
        this.picking.body(a, art.image, frame * sheet.w, dir * sheet.h, x, y, sheet.w, aboveWater, c.globalAlpha);
        c.restore();
        c.save();
        c.clip(this.landscape.clip);
        if (roar)
            for (let i = 0; i < 7; i++) {
                const phase = ((age - 5) * 1.5 + i * .17) % 1;
                c.globalAlpha = (1 - phase) * .65;
                c.fillStyle = '#e2e8d2';
                c.fillRect(Math.round(a.x + Math.sin(i * 3) * 26), Math.round(a.y - Math.sin(phase * Math.PI) * 9), 1, 2);
            }
        c.restore();
    }
    private shine(a: Resident, t: number, resting: boolean) {
        const body = this.picking.bodyFor(a);
        if (!body || body.opacity < .55 || a.depth > .5 || crossingTrail(a)) return;
        const start = this.firstSeen.get(a) ?? t;
        this.firstSeen.set(a, start);
        const period = (resting ? 36 : 14) + a.phase % 8;
        const age = (t - start) % period - .75 - a.phase % .65;
        if (age < 0 || age > 1.65) return;
        const c = this.ctx;
        c.save();
        for (const [dx, dy, delay, radius] of [[.06, .48, 0, 3], [.85, .21, .29, 4], [.96, .72, .6, 2]]) {
            const u = Math.sin(Math.PI * clamp((age - delay) / 1.04, 0, 1));
            if (u < .1) continue;
            c.globalAlpha = body.opacity * u * (resting || this.air.reducedMotion ? .55 : 1);
            glint(c, Math.round(body.x + body.width * dx), Math.round(body.y + body.height * dy), Math.ceil(radius * u));
        }
        c.restore();
    }
    // Use this frame's painted body, including altitude, pose and waterline.
    // Keep the small, unboxed mark in view even for a passing flyer.
    private acknowledge(a: Resident, symbol: Greeting['symbol'], age: number) {
        const body = this.picking.bodyFor(a);
        if (!body || crossingTrail(a)) return;
        const view = this.camera, page = window.visualViewport;
        const left = view ? Math.max(0, ((page?.offsetLeft ?? 0) - view.x) / view.cssScaleX) : 0;
        const top = view ? Math.max(0, ((page?.offsetTop ?? 0) - view.y) / view.cssScaleY) : 0;
        const right = view ? Math.min(512, ((page?.offsetLeft ?? 0) + (page?.width ?? view.hostWidth) - view.x) / view.cssScaleX) : 512;
        const bottom = view ? Math.min(300, ((page?.offsetTop ?? 0) + (page?.height ?? view.hostHeight) - view.y) / view.cssScaleY) : 300;
        if (body.x + body.width <= left || body.x >= right || body.y + body.height <= top || body.y >= bottom) return;
        let x = Math.round(clamp(body.x + body.width / 2 + 2, left + 5, right - 6));
        const rise = this.air.reducedMotion ? 0 : 2 * clamp(age / .35, 0, 1);
        let y = Math.round(clamp(body.y - 5 - rise, top + 6, bottom - 6));
        const first = this.marks[0];
        if (first && Math.abs(first.x + 5 - x) < 11 && Math.abs(first.y + 7 - y) < 13) {
            const side = first.x + 5 + (x < first.x + 5 ? -11 : 11);
            if (side >= left + 5 && side <= right - 6) x = side;
            else y = first.y + 7 + (first.y - 13 > top ? -13 : 13);
        }
        this.marks.push({ x: x - 5, y: y - 7, width: 11, height: 13, subject: true });
        tapMark(this.ctx, x, y, symbol);
    }
    draw(w: World, f: number) {
        this.greeting = w.greeting;
        this.picking.clear();
        this.marks.length = 0;
        const c = this.ctx, e = w.env, t = w.time + f * .125, at = e.animationTime + f * .125 * w.cfg.ambient * e.motionRate;
        const sun = light(e.hour), wind = (.36 + e.wind() * .72) * w.cfg.ambient;
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        this.landscape.ground(c, w);
        this.landscape.surface(c, w, at);
        this.landscape.shadows(c, w);
        this.landscape.moisture(c, w, at);
        this.air.groundLight(c, w, at);
        this.air.surface(c, w, at, sun.night);
        this.prelude(w, f);
        this.air.effects(c, w, false, f);
        drawCozyGround(c, w, at, sun.night, f, this.air.reducedMotion);
        for (const gift of w.cozy.gifts) if (!gift.carrying) {
            c.globalAlpha = Math.min(1,gift.left/5);
            c.fillStyle = '#59684f';
            c.fillRect(Math.round(gift.x)-3,Math.round(gift.y),7,2);
            this.tile(w.map.atlas['ripe'+gift.kind].base,gift.x,gift.y);
            c.globalAlpha = 1;
        }
        if (w.cozy.petal) groundPetal(c, w.cozy.petal, w);
        const trailExposure = this.frameEdges ? this.trailExposure : undefined;
        drawTrail(c, w, false, f, sun.night, trailExposure);
        const sort = [...w.residents, ...(w.specials.active ? [w.specials.active.actor] : [])].sort((a, b) => a.y - b.y);
        const drawActor = (a: Resident) => a.species.appearance === 'extraordinary' ? this.extraordinary(w, f, t) : this.resident(a, w, f, t);
        for (const a of sort) {
            if (a.species.id === 130 || a.crossing && a.crossing.elapsed >= 0)
                continue;
            const wet = w.nav.isWater(a);
            const passage = wet && lakePassage(a);
            const m = residentOpacity(a, stateProgress(a, f));
            const inclination = Math.sin((e.hour - 12) * Math.PI / 12);
            const extension = 1 + .24 * Math.abs(inclination) * (1 - sun.night);
            const px = a.prev.x + (a.x - a.prev.x) * f, py = a.prev.y + (a.y - a.prev.y) * f;
            const altitude = a.flight ? a.prevHeight + (a.altitude - a.prevHeight) * f : a.altitude;
            const offset = inclination * (a.lane === 'air' ? altitude * .40 + 2 : 2.5);
            const edges = residentEdges(a, this.frameEdges, wet), outline = edges && this.assets.reference(a.species);
            const exposure = outline ? edgeOpacity(edges, px - outline.anchorX, py - altitude - outline.anchorY,
                outline.w, outline.h) : 1;
            const depth = between(a.prevDepth, a.depth, f);
            const surface = passage ? clamp((.70 - depth) / .49, 0, 1) : 1;
            const alpha = exposure * m * surface * (1 - .28 * e.current.cloud);
            if (a.species.id === 287 && !wet && !this.assets.custom[a.species.art]) {
                // Slakoth's low belly and forepaws straddle the usual narrow shadow.
                const foot = Math.round(px + offset * .25), baseline = Math.round(py);
                c.fillStyle = '#384d39';
                c.globalAlpha = .31 * alpha;
                c.fillRect(foot - 7, baseline - 5, 14, 1);
                c.fillRect(foot - 10, baseline - 4, 20, 1);
                c.fillRect(foot - 11, baseline - 3, 22, 3);
                c.fillRect(foot - 9, baseline, 18, 1);
                c.fillRect(foot - 6, baseline + 1, 12, 1);
                c.globalAlpha = 1;
            } else {
                this.drawShadow(px + offset, py + (a.lane === 'air' ? 2 : 0),
                    a.species.size * (a.lane === 'air' ? .24 : .28) * extension, wet,
                    (a.lane === 'air' ? .26 : wet ? .28 : .25) * alpha);
            }
            if (wet && depth > (passage ? .39 : .55)) {
                const sink = passage ? clamp((depth - .39) / .61, 0, 1) : 0;
                const x = Math.round(px), y = Math.round(py - 3 + sink * 7);
                const body = Math.max(2, Math.round(a.species.size * (.25 - sink * .055)));
                const tail = a.swimDir === 2 ? -1 : 1;
                const time = a.state === 'arrive' ? a.total - a.timeLeft : a.timeLeft;
                const ink = passage ? .54 * Math.min(1, sink * 2.4) * clamp(time / 1.15, 0, 1) : a.depth * .44;
                c.save();
                c.clip(this.landscape.clip);
                c.globalAlpha = exposure * ink * m;
                c.fillStyle = '#273875';
                c.fillRect(x - body, y, body * 2, 3);
                c.fillRect(x - body + 2, y - 1, body * 2 - 4, 5);
                c.fillRect(x + tail * body, y + Math.round(Math.sin(t * .94 + a.phase)), 2, 4);
                c.restore();
            }
        }
        this.landscape.mist(c, w, at, false);
        const groundActors = sort.filter(a => a.lane !== 'air' && !(a.crossing && a.crossing.elapsed >= 0));
        let n = 0;
        for (const p of this.props) {
            while (n < groundActors.length && groundActors[n].y < p.y)
                drawActor(groundActors[n++]);
            this.plant(p, at, w, wind);
        }
        while (n < groundActors.length)
            drawActor(groundActors[n++]);
        // Feet on top of the rock must paint after its dark front lip.
        for (const a of sort) if (a.crossing && a.crossing.elapsed >= 0) drawActor(a);
        const fungi = [[51, 120], [116, 73], [252, 81], [228, 267], [74, 184], [283, 58], [309, 251], [453, 242]];
        for (let i = 0; i < Math.floor(e.mushrooms * fungi.length); i++) {
            const [x, y] = fungi[i];
            c.fillStyle = '#ddc9a0';
            c.fillRect(x, y - 1, 2, 3);
            c.fillStyle = '#b17f6b';
            c.fillRect(x - 1, y - 2, 4, 2);
            c.fillStyle = '#dca68a';
            c.fillRect(x, y - 3, 2, 1);
        }
        drawTrail(c, w, true, f, sun.night, trailExposure);
        for (const a of sort)
            if (a.lane === 'air')
                this.resident(a, w, f, t);
        this.air.finish(c, w, at, sun, t);
        firelight(c, w, at, sun.night);
        drawCozyAir(c, w, at, f, this.air.reducedMotion);
        this.landscape.mist(c, w, at, true);
        this.landscape.details(c, w, at);
        seasonalAir(c, w, at, this.air.reducedMotion);
        this.air.effects(c, w, true, f);
        for (const a of sort) {
            if (a.shiny) this.shine(a, t, w.cfg.rest);
            if (a === this.greeting?.subject || a === this.greeting?.partner) continue;
            if (a.splash || a.rainExit && t - a.rainExit.at < 2.45) {
                const body = this.picking.bodyFor(a);
                if (body && !crossingTrail(a)) {
                    const x = Math.round(body.x + body.width / 2);
                    if (a.splash) balloon(c, x, Math.max(8, body.y - 9), 'happy', a.splash.elapsed / 2.125);
                    else rainMark(c, x, Math.max(6, body.y - 6));
                }
                continue;
            }
            const cue = w.rest.cue(a, t);
            if (cue && a.depth < .56) {
                const height = Math.max(a.species.size, (this.assets.reference(a.species)?.h ?? 0) - 3);
                if (cue.kind === 'yawn') {
                    const body = this.picking.bodyFor(a);
                    if (body) balloon(c, Math.round(body.x + body.width / 2),
                        Math.max(8, Math.round(body.y - 9 - 2 * cue.phase)), 'yawn', cue.phase);
                } else sleepCue(c, a, height, cue.phase, cue.kind === 'dream');
            }
            if (a.state !== 'social' || !sort.some(b => b.uid === a.partner && b.partner === a.uid && b.state === 'social'))
                continue;
            const height = Math.max(a.species.size, (this.assets.reference(a.species)?.h ?? 0) - 2);
            const wet = w.nav.isWater(a);
            bubble(c, a, a.total - a.timeLeft + f * .125, wet ? height - 2 : height + 2, this.air.reducedMotion);
        }
        if (this.greeting) {
            const { subject, partner, started, symbol } = this.greeting;
            this.acknowledge(subject, symbol, t - started);
            if (partner) this.acknowledge(partner, 'surprise', t - started);
        }
    }
}
