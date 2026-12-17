import type { Resident } from './behaviour.js';
import type { Frame } from './types.js';
import { Random } from './random.js';
import type { World } from './world.js';

type Pose = { kind: 'yawn' | 'stretch'; frames: number[]; clip?: string; front?: boolean };
const stretch = (frames: number[], clip?: string): Pose => ({ kind: 'stretch', frames, clip });
const yawn = (frames: number[], clip?: string, front = true): Pose => ({ kind: 'yawn', frames, clip, front });
const reach = stretch([0,1,2,3,4,4,3,1,0], 'Pose');
const neck = stretch([0,1,0,7,8,8,9,0]);
// Each beat selects a complete drawing. Repeat the open or extended pose
// at the top of a breath, then let the feet settle on the original anchor.
export const restPoses: Partial<Record<number, Pose>> = {
    1: stretch([0,1,1,1,2,2,0]),
    4: yawn([0]),
    7: stretch([0,1,2,3,4,4,5,6,7,0]),
    10: neck,
    25: yawn([0]),
    37: yawn([0,1,2,3,5,7,4,2,1,0], 'RearUp', false),
    39: yawn([0,1,2,3,4,5,6,7,8], 'DeepBreath'),
    54: yawn([0,1,2,2,2,1,0], 'Pose'),
    79: stretch([0,1,1,1,0]),
    133: yawn([0]),
    152: yawn([0,1,2,2,2,3,0]),
    155: yawn([0]),
    158: yawn([0,1,2,3,3,4,4,5,6,0]),
    161: stretch([0,1,2,3,4,5,6,7,8,9,10,11,12], 'RearUp'),
    172: stretch([0,1,1,1,2,1,0], 'Appeal'),
    179: stretch([0,1,2,3,3,4,5,0]),
    194: stretch([0,1,1,0]),
    255: stretch([0,1,2,3,4,5,0], 'Shake'),
    258: stretch([0,1,1,1,0]),
    261: yawn([0,1,2,2,4,4,3,0], undefined, false),
    263: stretch([0,1,2,2,3,4,5,0]),
    311: reach, 312: reach,
    363: stretch([0,1,2,3,4,5,6,7,8,9], 'RearUp'),
    390: stretch([0,1,1,2,3,4,0]),
    393: reach,
    403: stretch([0,1,2,3,3,4,5,6,0]),
    406: reach,
    417: stretch([0,2,3,4,5,6,7,0]),
    427: stretch([0,1,2,3,3,4,5,0]),
    501: reach, 540: neck,
    580: yawn([0,1,2,2,3,4,0]),
    585: stretch([0,1,2,3,4,5,6,0]),
    672: stretch([0,1,2,3,4,5,6,0]),
    744: stretch([0,1,2,2,3,4,5,6,0]),
    831: stretch([0,1,1,2,3,4,5,0]),
    840: stretch([0,1,2,3,4,5,6,7,8,9], 'RearUp')
};

// World time keeps running while the resident's visit and signature clocks pause.
export function startPose(a: Resident, start: number, duration: number) {
    if (!restPoses[a.species.id] || a.flight || a.path.length) return false;
    a.quietPose = { start, duration };
    return true;
}

export function quietFrame(a: Resident, t: number) {
    if (!a.quietPose || a.gesture || a.dance || a.path.length ||
        (a.state !== 'look' && a.state !== 'idle' && a.state !== 'rest')) return;
    const u = (t - a.quietPose.start) / a.quietPose.duration;
    const pose = restPoses[a.species.id];
    if (!pose || u < 0 || u >= 1) return;
    const dir = pose.front ? 0 : a.dir > 4 ? 7 : 1;
    const frame = pose.frames[Math.floor(u * pose.frames.length)];
    const lift = a.species.id === 25 ? 0 : Math.sin(u * Math.PI) ** 2 * (pose.kind === 'yawn' ? 1 : .65);
    return { kind: pose.kind, clip: pose.clip, dir, frame, lift, u };
}

// The long first idle drawing stretches all four limbs out at once.
// The second drawing has the paws tucked under the body. In the native
// walk, 0 and 2 have weight on the ground, 3 is the low diagonal pull.
export function slakothFrame(sheet: Frame, dir: number, gait: number, moving: boolean) {
    if (sheet.file === 'local-assets/residents/287-idle.png' ||
        sheet.file === 'local-assets/residents/287-shinyIdle.png') return 1;
    if (sheet.file !== 'local-assets/residents/287-walk.png' &&
        sheet.file !== 'local-assets/residents/287-shiny.png') return;
    if (!moving) return dir % 2 ? 3 : 0;
    // Let each paw bear weight longer than it reaches. Tie the stride to
    // ground distance so a slow walk or a pause cannot leave a paw swinging.
    const phase = gait % 7;
    if (dir % 2) return phase < 2.25 || phase >= 4.75 ? 3 : 0;
    const reach = dir === 4 ? .95 : 1.25;
    if (phase < 3.5 - reach) return 0;
    if (phase < 3.5) return 1;
    return phase < 7 - reach ? 2 : 3;
}

// Keep consecutive pauses on the same clock. A glance changes the drawing,
// never the heading used by navigation or the duration of a visit.
export function idleDrawing(a: Resident, age: number) {
    if (a.path.length || a.gesture || a.dance || a.berry !== undefined || a.partner !== undefined ||
        !['idle', 'rest', 'look'].includes(a.state)) return;
    const elapsed = age - (a.idleSince ?? 0);
    const turn = 2.35 + a.phase % 1.15;
    const u = elapsed % (9 + a.phase % 2);
    if (u < turn) return;
    if (a.species.id === 265 || a.total < 7 && elapsed < 6) {
        if (u - turn > 1.65) return;
        const toFront = a.dir > 0 && a.dir <= 4 ? -1 : 1;
        return { dir: (a.dir + toFront + 8) % 8 };
    }
    if (a.species.id !== 25) return;
    const remaining = Math.min(a.timeLeft, a.visitLeft, turn + 4.7 - u);
    const step = Math.min(u - turn, remaining);
    if (step <= 0) return;
    const delta = 4 - a.dir;
    const dir = a.dir + Math.sign(delta) * Math.min(Math.abs(delta), Math.floor(step / .13));
    if (step < .56) return { dir };
    return { dir: 4, sit: step < .78 ? 0 : step < 1.05 ? 1 : 2 };
}

// Eyelids and a tiny open mouth on the front neutral drawing only. Coordinates
// are relative to the soles. An imported sheet can have entirely different eyes.
type Face = {
    mouth: number;
    center?: number;
    eyes?: { left: number; right: number; top: number; height: number; color: string };
};
const faces: Record<string, Face> = {
    'local-assets/residents/4-idle.png': { mouth: 9, eyes: { left: -4, right: 3, top: 14, height: 3, color: '#ff875f' } },
    'local-assets/residents/4-shinyIdle.png': { mouth: 9, eyes: { left: -4, right: 3, top: 14, height: 3, color: '#f5cf82' } },
    'local-assets/residents/25-idle.png': { center: -1, mouth: 9, eyes: { left: -4, right: 3, top: 13, height: 2, color: '#ffdf45' } },
    'local-assets/residents/25-shiny-walk.png': { center: -1, mouth: 9, eyes: { left: -4, right: 3, top: 13, height: 2, color: '#efbf37' } },
    'local-assets/residents/133-idle.png': { mouth: 6, eyes: { left: -3, right: 2, top: 10, height: 3, color: '#c89152' } },
    'local-assets/residents/133-shiny-walk.png': { mouth: 7, eyes: { left: -4, right: 2, top: 11, height: 3, color: '#dbd9c4' } },
    'local-assets/residents/155-idle.png': { mouth: 8 },
    'local-assets/residents/155-shinyIdle.png': { mouth: 8 }
};
export function yawnDetail(c: CanvasRenderingContext2D, a: Resident, file: string,
        x: number, y: number, u: number) {
    const face = faces[file], height = face?.mouth ?? Math.round(a.species.size * .42);
    if (face) {
        x += face.center ?? 0;
        const eyes = face.eyes;
        if (eyes && u > .15 && u < .84) {
            for (const offset of [eyes.left, eyes.right]) {
                c.fillStyle = eyes.color;
                c.fillRect(x + offset, y - eyes.top, 2, eyes.height);
                c.fillStyle = '#482d32';
                c.fillRect(x + offset, y - eyes.top + 1, 2, 1);
            }
        }
        if (u > .22 && u < .76) {
            const open = u > .32 && u < .66;
            c.fillStyle = '#542937';
            c.fillRect(x - 1, y - height, 3, open ? 2 : 1);
            if (open) {
                c.fillRect(x, y - height - 1, 1, 1);
                c.fillStyle = '#ec8c88';
                c.fillRect(x, y - height + 1, 1, 1);
            }
        }
    }
    if (u < .52) return;
    const p = (u - .52) / .48, sign = a.dir > 4 ? -1 : 1;
    const px = x + sign * Math.round(3 + 9 * p), py = y - height - Math.round(7 * p * p);
    const alpha = c.globalAlpha;
    c.globalAlpha *= .75 * Math.sin(Math.PI * p);
    c.fillStyle = '#fff6db';
    c.fillRect(px - 1, py, 3, 1);
    c.fillRect(px, py - 1, 1, 1);
    c.fillRect(px - 3 * sign, py + 1, 1, 1);
    c.globalAlpha = alpha;
}

// Fill an existing pause without delaying a visit, a partner or a departure.
export class QuietMoments {
    private rng: Random;
    private next: number;
    private last?: number;
    constructor(seed: number) {
        this.rng = new Random(seed ^ 0x1748e9);
        this.next = this.rng.between(10, 25);
    }
    step(w: World) {
        if (w.time < this.next || !w.cfg.events) return;
        this.next = w.time + this.rng.between(3, 7);
        if (w.specials.active || w.specials.arrival) return;
        const free = w.residents.filter(a => restPoses[a.species.id] && !w.reserved(a) && !a.flight && !a.gesture && !a.dance &&
            !a.partner && a.berry === undefined && !a.path.length && a.visitLeft > 4 && a.timeLeft >= 2.7 &&
            (a.state === 'idle' || a.state === 'look' || a.state === 'rest') && !w.nav.isWater(a) && !w.cozy.owns(a));
        if (!free.length) return;
        const other = free.filter(a => a.uid !== this.last);
        const a = this.rng.pick(other.length ? other : free);
        startPose(a, w.time, this.rng.between(1.95, 2.55));
        this.last = a.uid;
        this.next = w.time + this.rng.between(35, 68) / Math.sqrt(w.cfg.events);
    }
}
