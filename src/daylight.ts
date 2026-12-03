import { clamp } from './types.js';
import { Random } from './random.js';
import type { World } from './world.js';
type Ctx = CanvasRenderingContext2D;
// Paint once, using short horizontal runs. Edges occupy whole map pixels
// and use a handful of light levels, even on a Retina display.
export function mask(width: number, height: number, color: string, strength: (x: number, y: number) => number) {
    const el = document.createElement('canvas');
    el.width = width;
    el.height = height;
    const ctx = el.getContext('2d')!;
    ctx.fillStyle = color;
    for (let y = 0; y < height; y += 2) {
        let alpha = 0, prev = 0;
        for (let x = 0; x <= width; x += 2) {
            const value = x === width ? 0 : Math.round(clamp(strength(x, y), 0, 1) * 6) / 6;
            if (value !== alpha) {
                if (alpha > 0) {
                    ctx.globalAlpha = alpha;
                    ctx.fillRect(prev, y, x - prev, 2);
                }
                prev = x;
                alpha = value;
            }
        }
    }
    ctx.globalAlpha = 1;
    return el;
}
// Overlapping lobes give a cloud a scalloped, irregular edge. The core
// is a little darker than the rim. No per-frame noise or canvas reads.
function shadow(width: number, height: number, r: Random) {
    const lobes = Array.from({ length: 10 }, (_, i) => {
        const q = i / 9;
        const across = Math.sin(Math.PI * q);
        return {
            x: width * (.15 + .70 * q), y: height * r.between(.39, .60),
            rx: width * (.115 + across * r.between(.04, .13)), ry: height * (.14 + across * r.between(.12, .24))
        };
    });
    return mask(width, height, '#313f79', (x, y) => {
        let v = -2;
        const rough = .049 * Math.sin(x * .37 + y * .13) + .06 * Math.cos(y * .33 - x * .15);
        for (const p of lobes) {
            const dx = (x - p.x) / p.rx, dy = (y - p.y) / p.ry;
            v = Math.max(v, 1 - dx * dx - dy * dy + rough);
        }
        return (v + .22) * 1.12;
    });
}
export function daylight(hour: number, cloud: number, rain: number, fog: number, ambient: number) {
    const high = clamp((hour - 6) / 2.2, 0, 1) * clamp((18.8 - hour) / 2, 0, 1);
    const weight = high * clamp(ambient, 0, 1) * (1 - clamp(1.6 * rain, 0, 1)) * (1 - clamp(1.4 * fog, 0, 1));
    const broken = clamp(1 - Math.abs(cloud - .42) * 2, 0, 1);
    return { sun: weight * (1 - cloud * .78), shade: weight * (.135 + .17 * broken), secondary: clamp(cloud * 2.4, 0, 1) };
}
export class Daylight {
    private clouds: HTMLCanvasElement[];
    private glade: HTMLCanvasElement;
    private phase: number;
    constructor(seed: number) {
        const r = new Random((seed ^ 0x64aac039) >>> 0);
        this.phase = r.between(-32, 32);
        this.clouds = [shadow(204, 112, r), shadow(148, 78, r), shadow(176, 94, r)];
        this.glade = mask(118, 94, '#ffe7a1', (x, y) => {
            // Warm slivers and irregular pools where light filters through leaves.
            const u = x - 59 + (y - 47) * .62;
            const edge = clamp((1 - (u / 45) ** 2 - ((y - 47) / 43) ** 2) * 1.45, 0, 1);
            const slivers = .52 + .35 * Math.sin(u * .21) + .18 * Math.sin(u * .52 + y * .04);
            const leaves = .14 * Math.sin(x * .55 + y * .41) + .30 * Math.sin(3 * Math.sin(y * .15) + u * .30);
            return edge * clamp(slivers + leaves, 0, 1);
        });
    }
    ground(c: Ctx, w: World, t: number) {
        const env = w.env, { cloud, rain, fog } = env.current;
        const l = daylight(env.hour, cloud, rain, fog, w.cfg.ambient);
        const swing = 4 * Math.sin(t * .081), angle = (env.hour - 12) * 2;
        c.globalCompositeOperation = 'screen';
        c.globalAlpha = l.sun * .33 * (.87 + .13 * Math.sin(t * .20));
        c.drawImage(this.glade, Math.round(31 + angle + swing), 62);
        c.globalAlpha = l.sun * .27 * (.86 + .14 * Math.sin(t * .16 + 2));
        c.drawImage(this.glade, Math.round(129 + angle + swing), 126);
        c.globalAlpha = l.sun * .25;
        c.drawImage(this.glade, Math.round(227 + angle + swing), 12);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
    }
    draw(c: Ctx, w: World, t: number, drift: number) {
        const env = w.env;
        const { cloud, rain, fog } = env.current;
        const l = daylight(env.hour, cloud, rain, fog, w.cfg.ambient);
        if (!l.sun && !l.shade)
            return;
        const travel = t * 4.4 + drift * 3;
        for (let i = 0; i < this.clouds.length; i++) {
            const image = this.clouds[i];
            // Wrap only while fully beyond the edge. Separate speed and phase
            // vary the pattern from one passage to the next.
            const x = ((travel * (1 - .12 * i) + [234, 553, 140][i] + this.phase) % (862 + 79 * i)) - 220;
            if (x >= 512 || x + image.width <= 0)
                continue;
            const y = [60, 126, 188][i] + .10 * (x - 130) + Math.sin(t * .019 + i * 3.4) * 23;
            c.globalAlpha = l.shade * (i === 0 ? 1 : l.secondary * (i === 1 ? .82 : .60));
            c.drawImage(image, Math.round(x), Math.round(y));
        }
        c.globalAlpha = 1;
    }
}
