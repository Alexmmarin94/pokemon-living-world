import type { Assets } from './assets.js';
import { light } from './atmosphere.js';
import type { Presentation } from './display.js';
import { framedEdges } from './frame-edges.js';
import { FrameArt, openings, feather } from './frame-art.js';
import type { World } from './world.js';

export function forestColor(hour: number, cloud: number) {
    const sky = light(hour), day = 1 - sky.night;
    const sun = day * (1 - cloud * .2);
    const twilight = Math.max(0, Math.min(1, (sky.amount - .12) / .4)) * sun;
    return 'rgb(' + [25 + 40 * sun + 21 * twilight, 36 + 51 * sun - 7 * twilight,
    50 + 14 * sun + 4 * twilight].map(Math.round).join(',') + ')';
}

export function applyForestColor(color: string) {
    document.documentElement.style.backgroundColor = color;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
}

// Paint one stationary surround at scenery resolution. All feathering stays
// on this foreground canvas, so the open map and its pointer geometry stay intact.
export class ForestFrame {
    private last = '';
    private art?: FrameArt;
    private seed?: number;
    private palette = -1;
    private base = '';
    constructor(private canvas: HTMLCanvasElement, private assets: Assets) {}
    paint(layout: Presentation, world: World) {
        const {hostWidth, hostHeight, cssScale, cssScaleX, cssScaleY} = layout;
        const env = world.env;
        const hour = Math.round(env.hour * 8) / 8;
        const cloud = Math.round((env.current.cloud + env.current.rain) * 4) / 8;
        const palette = hour * 16 + cloud;
        if (palette !== this.palette) {
            this.base = forestColor(hour, cloud);
            applyForestColor(this.base);
            this.palette = palette;
        }
        const edges = framedEdges(layout);
        if (!edges) {
            if (!this.canvas.hidden) this.canvas.hidden = true;
            this.last = '';
            return;
        }
        const {from, to, mix} = env.season.blend;
        const season = mix > .5 ? to : from;
        const signature = [hostWidth,hostHeight,layout.width,layout.height,layout.x,layout.y,hour,cloud,season,world.cfg.seed].join('/');
        if (signature === this.last) return;
        this.last = signature;
        this.canvas.hidden = false;
        if (this.seed !== world.cfg.seed) {
            this.art = new FrameArt(this.assets, world.cfg.seed);
            this.seed = world.cfg.seed;
        }
        const unit = Math.max(cssScale, hostWidth / 1024, hostHeight / 1100);
        const width = Math.ceil(hostWidth / unit), height = Math.ceil(hostHeight / unit);
        if(this.canvas.width !== width) this.canvas.width = width;
        if(this.canvas.height !== height) this.canvas.height = height;
        const c = this.canvas.getContext('2d')!;
        c.imageSmoothingEnabled = false;
        const px = width / hostWidth, py = height / hostHeight;
        const left = layout.left * px, top = layout.top * py;
        const right = (layout.left + layout.visibleWidth) * px, bottom = (layout.top + layout.visibleHeight) * py;
        const night = light(hour).night;
        this.art!.paint(c, width, height, left, top, right, bottom, this.base, night, cloud, season);
        c.save();
        // Transform artwork on the clearing boundary with both of the Adapt axes.
        c.setTransform(cssScaleX * px, 0, 0, cssScaleY * py, layout.x * px, layout.y * py);
        c.clearRect(0, 0, 512, 300);
        const shade = (rotation: number, x: number, y: number, span: number, margin: number, phase: number) => {
            c.save();
            c.translate(x, y);
            c.rotate(rotation);
            feather(c, span, 24, margin, this.base, phase);
            c.restore();
        };
        if (edges.top) {
            const margin = layout.y / cssScaleY;
            openings(c, true, margin, night);
            shade(0, 0, 0, 512, margin, 1);
        }
        if (edges.bottom) {
            const margin = (hostHeight - layout.y - layout.height) / cssScaleY;
            openings(c, false, margin, night);
            shade(Math.PI, 512, 300, 512, margin, 3);
        }
        if (edges.left) shade(-Math.PI / 2, 0, 300, 300, layout.x / cssScaleX, 2);
        if (edges.right) shade(Math.PI / 2, 512, 0, 300, (hostWidth - layout.x - layout.width) / cssScaleX, 4);
        c.restore();
    }
}
