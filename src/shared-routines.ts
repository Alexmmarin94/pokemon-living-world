import type { Resident } from './behaviour.js';
import type { Choreography } from './cozy-profiles.js';
import type { Scene } from './cozy-scenes.js';
import { blossom, hollows, meadow } from './cozy-sites.js';
import type { Beat, GroupId } from './signatures.js';
import { distance, type Point } from './types.js';
import type { World } from './world.js';

const step = (at: number, role: number, motion?: Beat['motion'], pace?: number): Beat =>
    ({ at, role, cue: 'step', motion, pace });
const wait = (at: number, role: number, cue: Beat['cue'] = 'look', face: Beat['face'] = 'partner'): Beat =>
    ({ at, role, cue, face });
const call = (at: number, role: number, effect: Beat['effect']): Beat => ({ at, role, effect, face: 'partner' });

// Each follower's beat comes after a particular change in its surroundings.
export const shared: Partial<Record<GroupId, Beat[]>> = {
    'G-01': [wait(0,0,'object'), wait(2,1), step(4,1,'touch',.8), wait(9,0,'rest')],
    'G-02': [wait(0,0), wait(2,1), {at:5,role:1,cue:'eat'}, wait(9,0,'rest'), wait(12,1,'rest')],
    'G-03': [wait(0,0,'look','left'), wait(2,1,'sleep'), wait(7,0,'look','right'), wait(12,1), step(14,1,'side'), wait(18,0,'sleep')],
    'G-04': [step(0,0,'veer',1.18), step(2,1,'near',1.13), wait(4,0), step(6,0,'turn'), step(8,1,'trail'), wait(11,0), step(13,1,'veer')],
    'G-05': [wait(0,0,'rest'), step(3,1,'side',.8), wait(7,1,'rest'), wait(12,0,'sleep')],
    'G-06': [step(0,0,'shelter'), step(3,1), wait(8,0,'rest'), wait(10,1,'look','lake')],
    'G-07': [call(0,0,'glow'), wait(2,1), step(5,1,'near',.7), wait(8,1,'rest'), step(13,0,'side'), step(16,1,'trail',.73)],
    'G-08': [call(0,0,'spark'), wait(1.7,1), call(3.1,1,'spark'), wait(6,0,'rest')],
    'G-09': [call(0,0,'yawn'), wait(2,1), wait(3,0,'sleep'), step(6,1,'near',.66), wait(10,1,'sleep')],
    'G-10': [step(0,0), wait(2,1), call(4,0,'leaf'), step(7,0), step(9,1,'side',.82), wait(11,1)],
    'G-11': [step(0,0,'veer'), step(1.5,1,'trail'), step(4,0,'turn'), step(5.5,1,'near'), step(8,1,'spread')],
    'G-12': [call(0,0,'leaf'), step(1,0,'veer'), wait(2.4,1), step(4,1,'veer'), wait(7,0,'rest')],
    'G-13': [call(0,0,'note'), wait(1.8,1), call(3.4,1,'note'), wait(5,0)],
    'G-14': [call(0,0,'ripple'), step(1,0,'current',.91), wait(2.4,1), step(4.5,1,'trail',.83),
        wait(8.5,1,'surface'), wait(9,0,'surface'), step(11,1,'eddy',.61), wait(16,1,'surface')],
    'G-15': [step(0,0,'cross'), wait(2,1), step(3,1,'trail'), step(6,0,'turn'), step(8,1,'trail'), step(12,1,'spread')],
    'G-16': [wait(0,0,'surface'), call(1.4,0,'ripple'), wait(2.5,1,'dip'), wait(5,1,'surface'), call(6,1,'ripple'), wait(9,0,'rest')],
    'G-17': [call(0,0,'ripple'), wait(1.7,1,'surface'), step(3.2,1,'near',.82), wait(7.5,1,'surface'),
        call(9,1,'ripple'), wait(10.3,0,'surface'), step(12,1,'side',.67), wait(16,1,'surface')],
    // Leave room for a swimmer to round the dock rocks before the pause.
    'G-18': [wait(0,0), step(1,0,'side',.78), wait(2,1), step(3.75,1,'near',.8),
        wait(8,1,'surface'), wait(9,0), step(11,1,'side',.69), wait(15,1,'surface')],
    'G-19': [call(0,0,'glow'), wait(2,1,'surface'), call(4.4,1,'glow'), wait(8,0,'rest')],
    'G-20': [wait(0,0,'object'), wait(2,1), step(3,1,'touch'), wait(6,1,'object'), step(9,0,'touch'), wait(12,0,'object')],
    'G-21': [step(0,0,'back'), wait(2,1), step(5,1,'near',.75), wait(8,0), step(11,0), step(14,1,'trail')],
    'G-22': [step(0,0,'near',.8), wait(2,0), wait(3,1), step(6,1,'near',.67), wait(10,0,'rest')]
};

export function groupAnchor(w: World, id: string, actors: Resident[]): Point | undefined {
    const lead = actors[0];
    if (id === 'G-05' && distance(lead, meadow) < 70) return meadow;
    if (id === 'G-06' || id === 'G-25') {
        return hollows.map(p => ({x: p.x + 10, y: p.y + 8}))
            .sort((a,b) => distance(a,lead) - distance(b,lead))[0];
    }
    if (id === 'G-18' && actors[1]) {
        const mid = {x:(actors[0].x+actors[1].x)/2,y:(actors[0].y+actors[1].y)/2};
        return [{x:288,y:164},{x:344,y:194},{x:436,y:192},{x:477,y:160}].sort((a,b)=>distance(a,mid)-distance(b,mid))[0];
    }
    if (id === 'G-07' || id === 'G-21' || id === 'G-03') return { x: lead.x, y: lead.y };
}

// Routes without a motion keyword follow a particular resource or original destination.
export function groupStep(w: World, s: Scene, p: Scene['players'][number], beat: Beat): Point | undefined {
    const a = p.a, lead = s.players[0];
    if (s.id === 'G-06') return a.mode === 'amphibious' ? w.nav.nearest(a, 'water') : s.origin;
    if (s.id === 'G-10') {
        const flowers = w.map.flowers.map(([x,y],i) => ({x,y,i})).filter(f =>
            blossom(w,f.i) === 'open' && distance(a,f) <= 45 && (beat.at < 2 || distance(a,f) >= 10));
        return flowers.sort((p,q) => distance(a,p)-distance(a,q))[0];
    }
    if (s.id === 'G-21' || s.id === 'G-30' && p !== lead) return p.resume;
    if (s.id === 'G-29') {
        const goal = p === lead ? lead.resume : lead.a;
        if (!goal || distance(goal,a) < 9) return;
        const t = Math.min(1, 21 / distance(a,goal));
        return {x:a.x + (goal.x - a.x)*t, y:a.y + (goal.y - a.y)*t};
    }
}

export function lingering(id: string, style: Choreography) {
    return ['G-03','G-05','G-06','G-07','G-09','G-16','G-18','G-21','G-24','G-25','G-26','G-27',
        'P-02','P-06','P-09','P-21','P-23','P-28','P-43'].includes(id) || ['nap','lullaby','sun','moon'].includes(style);
}
