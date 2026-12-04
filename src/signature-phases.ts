import { facing, setState, type Resident } from './behaviour.js';
import { findSlot, lake } from './cozy-sites.js';
import { distance, type Point } from './types.js';
import { groups, groupBeats, identities, leadMoments, moments, soloPoses, type Beat, type GroupId, type MomentId } from './signatures.js';
import type { Action } from './cozy-profiles.js';
import type { World } from './world.js';

export type Program = { id: string; beats: Beat[]; length: number; elapsed: number; cursor: number };
export type Keepsake = Point & { kind: 'leaf' | 'twig' | 'pebble' };
export const sid = (id: string, beats: Beat[], length: number): Program => ({ id, beats, length, elapsed: 0, cursor: 0 });

export function fits(w: World, moment: MomentId, a: Resident) {
    const { context } = moments[moment];
    const rain = w.env.current.rain, hour = w.env.hour;
    if (context === 'dry' && (rain >= .28 || (w.nav.isWater(a) && moment !== 'P-03'))) return false;
    if (context === 'rain' && rain < .32 && w.env.wetness < .24) return false;
    if ((context === 'night' || moment === 'P-22') && hour >= 6 && hour < 19) return false;
    if (context === 'moon' && !w.env.fullMoon) return false;
    if (moment === 'P-20' && !w.nav.isWater(a)) return false;
    if (['P-13', 'P-15', 'P-30', 'P-31'].includes(moment) && !w.nav.isWater(a)) return false;
    return true;
}

export function signatureOptions(w: World, a: Resident) {
    const id = a.species.id, wet = w.nav.isWater(a), options: { action: Action; program: Program }[] = [];
    for (const key of leadMoments.get(id) ?? []) {
        if (!fits(w, key, a)) continue;
        const m = moments[key];
        options.push({ action: m.action, program: sid(key, m.solo, m.length) });
    }
    const identity = identities[id];
    for (const key of identity ?? []) {
        const g = groups[key];
        const action = wet ? g.water : g.land;
        const pose = !wet && soloPoses[id];
        const steps = (groupBeats[g.style] ?? []).filter(b => !b.role);
        const beats: Beat[] = pose ? [{ at: 0, pose, face: id === 133 ? 'right' : undefined },
            ...steps.map(b => ({ ...b, at: b.at + 2.5 }))] : steps;
        const fallback: Beat[] = action === 'gift' || action === 'forage' ? [] :
            [{ at: 0, cue: 'look' }, { at: 3, cue: wet ? 'surface' : 'rest' }];
        options.push({ action, program: sid(key, beats.length ? beats : fallback, key === 'G-21' ? 22 : 14) });
    }
    return options;
}

export function sceneProgram(id: string, style: keyof typeof groupBeats, length: number) {
    const moment = moments[id as MomentId];
    const beats = moment?.scene ?? groupBeats[style];
    return beats ? sid(id, beats, moment?.length ?? length) : undefined;
}

export function applyBeat(w: World, a: Resident, beat: Beat, partner?: Point) {
    const wet = !a.flight && w.nav.isWater(a);
    const target = beat.face === 'left' ? { x: a.x - 12, y: a.y } : beat.face === 'right' ? { x: a.x + 12, y: a.y } :
        beat.face === 'lake' ? lake : beat.face === 'partner' ? partner : undefined;
    if (target && !a.flight) facing(a, target);
    let pose = beat.pose;
    if (pose === 'Tumble' && a.species.id === 363) pose = 'RearUp';
    if (pose === 'Emit' && wet) pose = undefined;
    if (!wet && (!a.flight || a.state === 'perch') && pose)
        a.gesture = { key: pose, started: a.age, duration: beat.span ?? 2.3, hold: beat.hold };
    if (!a.flight && !a.path.length) {
        const span = beat.span ?? 6;
        switch (beat.cue) {
            case 'look': a.dance = false; setState(a, wet ? 'surface' : 'look', span); break;
            case 'rest': setState(a, wet ? 'surface' : 'rest', span); break;
            case 'sleep': a.gesture = undefined; setState(a, wet ? 'surface' : 'sleep', span); break;
            case 'surface': if (wet) setState(a, 'surface', span); break;
            case 'dip': if (wet) setState(a, 'submerge', span); break;
            case 'dance': if (a.species.id === 35 && !wet) a.dance = true; break;
        }
    }
    const fx = beat.effect;
    if (!fx) return;
    if (fx === 'ripple') {
        const p = wet ? a : w.nav.nearest(a, 'water');
        if (distance(p, a) <= 23) w.fx.add('ripple', p, 2.1, .84);
        return;
    }
    const y = a.y - a.altitude - a.species.size * .67;
    w.fx.add(fx, { x: a.x, y }, fx === 'glow' ? 2.5 : 1.8, .75, Number(a.shiny));
}

export function nextStep(w: World, a: Resident, used: Point[], serial: number, anchor?: Point) {
    if (a.flight) return;
    const wet = w.nav.isWater(a), mode = wet ? 'water' : 'land';
    const dx = a.swimDir === 2 ? 14 : -14;
    const probes = anchor ? [anchor] : [{ x: a.x + dx, y: a.y + (serial % 2 ? -7 : 7) },
        { x: a.x - dx, y: a.y }, { x: a.x, y: a.y + 13 }];
    for (const p of probes) {
        const slot = findSlot(w, a, p, mode, used, 5, wet ? 18 : 12);
        if (slot?.path.length && distance(a, slot.goal) <= 37) return slot;
    }
}

export function keepsake(w: World, a: Resident, serial: number, kind: Keepsake['kind'], current?: Keepsake) {
    if (a.flight || w.nav.isWater(a)) return current;
    const direction = kind === 'leaf' ? (a.dir > 0 && a.dir < 4 ? 1 : -1) : serial % 2 ? -1 : 1;
    const start = current ?? { x: a.x, y: a.y + 3 };
    const shift = current ? Math.round(4 + Math.max(.1, w.env.wind()) * 6) : 7;
    const valid = (p: Point) => w.nav.can(w.nav.index(p), 'land') && !w.nav.isWater(p);
    for (let d = 1; d <= shift; d++) {
        const p = { x: start.x + d * direction, y: start.y };
        if (!valid(p)) return d >= 5 ? { ...p, x: p.x - direction, kind } : current;
    }
    return { x: start.x + shift * direction, y: start.y, kind };
}

export const community: Readonly<Partial<Record<GroupId, Beat[]>>> = {
    'G-24': [{ at: 1, cue: 'eat' }, { at: 3, role: 1, cue: 'eat' }, { at: 9, cue: 'rest' }, { at: 11, role: 1, cue: 'rest' }],
    'G-25': [{ at: 0, cue: 'rest' }, { at: 4, cue: 'sleep' }, { at: 6, role: 1, cue: 'sleep' }, { at: 20, cue: 'look' }],
    'G-26': [{ at: 0, face: 'lake' }, { at: 2, role: 1, cue: 'surface', effect: 'ripple' }, { at: 6, role: 0, cue: 'step', face: 'lake' },
        { at: 9, role: 1, cue: 'ashore', effect: 'ripple' }, { at: 14, cue: 'rest' }],
    'G-27': [{ at: 0, face: 'lake' }, { at: 3, role: 1, face: 'lake' }, { at: 7, cue: 'rest' }, { at: 10, role: 1, cue: 'rest' }],
    'G-28': [{ at: 0, cue: 'object' }, { at: 2, cue: 'step' }, { at: 4, role: 1, face: 'partner' },
        { at: 6, role: 1, cue: 'object' }, { at: 8, role: 1, cue: 'step' }, { at: 13, cue: 'rest' }],
    'G-29': [{ at: 1, cue: 'step' }, { at: 3, role: 1, cue: 'step' }, { at: 7, cue: 'step' }, { at: 9, role: 1, cue: 'step' }],
    'G-30': [{ at: 0, face: 'partner' }, { at: 3, cue: 'step' }, { at: 5, role: 1, face: 'partner' },
        { at: 8, role: 0, effect: 'farewell' }, { at: 10, role: 1, effect: 'farewell' }]
};
