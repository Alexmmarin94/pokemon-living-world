import type { Assets } from './assets.js';
import { light } from './atmosphere.js';
import type { Presentation } from './display.js';
import { FrameArt } from './frame-art.js';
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

// The playable canvas keeps its native dimensions. The outer canvas paints
// stationary terrain in the same coordinate system, including partially seen trees.
export class ForestFrame {
    private last = '';
    private art?: FrameArt;
    private seed?: number;
    private palette = -1;
    constructor(private canvas: HTMLCanvasElement, private assets: Assets) { }
    paint(layout: Presentation, world: World) {
        const { hostWidth, hostHeight, cssScale } = layout;
        const env = world.env;
        const hour = Math.round(env.hour * 8) / 8;
        const cloud = Math.round(env.current.cloud * 8) / 8;
        const rain = Math.round(env.current.rain * 8) / 8;
        const fog = Math.round(env.current.fog * 8) / 8;
        const palette = hour * 32 + cloud + rain;
        if (palette !== this.palette) {
            applyForestColor(forestColor(hour, (cloud + rain) / 2));
            this.palette = palette;
        }
        if (hostWidth - layout.visibleWidth < .75 && hostHeight - layout.visibleHeight < .75) {
            if (!this.canvas.hidden) this.canvas.hidden = true;
            this.last = '';
            return;
        }
        const { from, to, mix } = env.season.blend;
        const blend = Math.round(mix * 16) / 16;
        const signature = [hostWidth, hostHeight, cssScale, layout.x, layout.y, hour, cloud, rain, fog, from, blend, world.cfg.seed].join('/');
        if (signature === this.last) return;
        this.last = signature;
        this.canvas.hidden = false;
        if (world.cfg.seed !== this.seed) {
            this.art = new FrameArt(this.assets, world.cfg.seed);
            this.seed = world.cfg.seed;
        }
        const unit = Math.max(cssScale, hostWidth / 1600, hostHeight / 1600);
        const width = Math.ceil(hostWidth / unit), height = Math.ceil(hostHeight / unit);
        if (this.canvas.width !== width) this.canvas.width = width;
        if (this.canvas.height !== height) this.canvas.height = height;
        const c = this.canvas.getContext('2d')!;
        c.imageSmoothingEnabled = false;
        c.save();
        const scaleX = width / hostWidth, scaleY = height / hostHeight;
        c.setTransform(cssScale * scaleX, 0, 0, cssScale * scaleY, layout.x * scaleX, layout.y * scaleY);
        const left = -layout.x / cssScale, top = -layout.y / cssScale;
        const right = left + hostWidth / cssScale, bottom = top + hostHeight / cssScale;
        this.art!.draw(c, left, top, right, bottom, from);
        if (blend > 0) {
            c.globalAlpha = blend;
            this.art!.draw(c, left, top, right, bottom, to);
            c.globalAlpha = 1;
        }
        // Match the clearing’s ambient color passes. Shallow water keeps its
        // mineral palette under the shared daylight, even as the bank changes season.
        const sky = light(hour);
        const tint = (paint: string, strength: number) => {
            if (strength <= 0) return;
            c.globalAlpha = strength;
            c.fillStyle = paint;
            c.fillRect(left, top, right - left, bottom - top);
        };
        c.globalCompositeOperation = 'multiply';
        tint(sky.rgb, sky.amount);
        tint('#849ab3', .12 * cloud + .10 * rain);
        c.globalCompositeOperation = 'source-over';
        tint('#293d6a', sky.night > .1 ? .105 * sky.night : 0);
        tint('#ffa080', .135 * Math.max(0, 1 - Math.min(Math.abs(hour - 6), Math.abs(hour - 18.6)) / 1.8));
        tint('#d7e3dd', .09 * fog);
        c.globalAlpha = 1;
        c.clearRect(0, 0, this.assets.map.width, this.assets.map.height);
        c.restore();
    }
}
