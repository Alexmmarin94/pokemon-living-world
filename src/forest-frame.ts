import type { Assets } from './assets.js';
import { light } from './atmosphere.js';
import type { Presentation } from './display.js';
import { Random } from './random.js';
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

// A cached, noninteractive surround at scenery resolution. Its own random stream
// holds the composition still while the palette follows the light in the clearing.
export class ForestFrame {
    private last = '';
    private palette = -1;
    private base = '';
    constructor(private canvas: HTMLCanvasElement, private assets: Assets) {}
    paint(layout: Presentation, world: World) {
        const { hostWidth, hostHeight, cssScale } = layout;
        const env = world.env;
        const hour = Math.round(env.hour * 2) / 2;
        const cloud = Math.round((env.current.cloud + env.current.rain) * 2) / 4;
        const palette = hour * 16 + cloud;
        if (this.palette !== palette) {
            this.palette = palette;
            this.base = forestColor(hour, cloud);
            applyForestColor(this.base);
        }
        if (hostWidth - layout.visibleWidth < 1 && hostHeight - layout.visibleHeight < 1) {
            if (!this.canvas.hidden) this.canvas.hidden = true;
            this.last = '';
            return;
        }
        const signature = [hostWidth, hostHeight, layout.width, layout.x, layout.y, hour, cloud, world.cfg.seed].join('/');
        if (signature === this.last) return;
        this.last = signature;
        this.canvas.hidden = false;
        const unit = Math.max(cssScale, hostWidth / 1024, hostHeight / 1100);
        const w = Math.ceil(hostWidth / unit), h = Math.ceil(hostHeight / unit);
        this.canvas.width = w;
        this.canvas.height = h;
        const c = this.canvas.getContext('2d')!;
        c.imageSmoothingEnabled = false;
        const l = Math.round(layout.left / hostWidth * w), t = Math.round(layout.top / hostHeight * h);
        const r = Math.round((layout.left + layout.visibleWidth) / hostWidth * w);
        const b = Math.round((layout.top + layout.visibleHeight) / hostHeight * h);
        const night = light(hour).night;
        const base = this.base;
        c.fillStyle = base;
        c.fillRect(0, 0, w, h);
        const random = new Random((world.cfg.seed ^ 0x7ad35420) >>> 0);
        const crowns = ['tree', 'tree1', 'tree2', 'tree3', 'cedar', 'cedar2'];
        const tree = (x: number, y: number, size: number, kind: string) => {
            const tile = this.assets.map.atlas[kind];
            const rect = tile.crown ?? tile.base;
            const [sx, sy, sw, sh] = rect;
            const width = Math.round(sw * size), height = Math.round(sh * size);
            c.drawImage(this.assets.scenery, sx, sy, sw, sh, Math.round(x - width / 2), Math.round(y - height / 2), width, height);
        };
        // Fronds appear in small irregular stands at the edges of the composition.
        // Leave open shadow between them, especially beside very wide windows.
        const cluster = (x: number, y: number, size: number, count: number, fern = false) => {
            for (let i = 0; i < count; i++) {
                const px = x + random.between(-29, 29) * size, py = y + random.between(-14, 14) * size;
                tree(px, py, size * random.between(.85, 1.15), fern ? 'grass' : random.pick(crowns));
            }
        };
        // A deeper treeline meets each outer edge. The quiet opening points to the map.
        // Canopies above and fern banks below share the clearing's own atlas.
        const layer = (edge: number, inner: number, upper: boolean) => {
            const sign = upper ? 1 : -1;
            const depth = Math.abs(inner - edge);
            const shade = c.createLinearGradient(0, edge, 0, inner);
            shade.addColorStop(0, 'rgba(9,24,28,.55)');
            shade.addColorStop(.70, 'rgba(15,35,34,.18)');
            shade.addColorStop(1, 'rgba(15,35,34,0)');
            c.fillStyle = shade;
            c.fillRect(0, Math.min(edge, inner), w, depth);
            const bank = (fraction: number, amplitude: number, tint: string) => {
                c.fillStyle = tint;
                c.beginPath(); c.moveTo(0, edge);
                for (let x = 0; x <= w + 3; x += 3) {
                    const contour = Math.sin(x / (w * .17) + 1.5) * .43 + Math.sin(x / (w * .065)) * .2
                        + Math.cos(x / (w * .29) - .8) * .37;
                    c.lineTo(x, Math.round(edge + sign * depth * (fraction + amplitude * contour)));
                }
                c.lineTo(w + 3, edge); c.closePath(); c.fill();
            };
            bank(.51, .16, 'rgba(21,43,41,.22)');
            bank(.26, .17, 'rgba(14,32,34,.25)');
        };
        if (t > 12) layer(0, t, true);
        if (h - b > 12) layer(h, b, false);
        c.globalAlpha = .58;
        if (t > 12) {
            cluster(w * .02, -3, 2.8, 17);
            cluster(w * .21, 0, 2.2, 12);
            cluster(w * .75, t * .025, 2.9, 18);
            cluster(w * 1.01, t * .12, 2.3, 16);
            cluster(-8, t * .38, 1.6, 9);
        }
        if (h - b > 12) {
            cluster(w * .09, h - 4, 3.1, 21, true);
            cluster(w * .23, h + 5, 2.1, 12, true);
            cluster(w * .78, h + 4, 2.8, 18, true);
            cluster(w - 2, h - 9, 2.5, 14, true);
            cluster(w + 6, b + (h - b) * .59, 1.7, 8, true);
        }
        if (l > 12 || w - r > 12) {
            for (const [x, span, sign] of [[l, l, -1], [r, w - r, 1]]) {
                if (span <= 12) continue;
                const outer = x + sign * span;
                const shade = c.createLinearGradient(outer, 0, x, 0);
                shade.addColorStop(0, 'rgba(10,29,30,.55)');
                shade.addColorStop(1, 'rgba(13,32,32,0)');
                c.fillStyle = shade;
                c.fillRect(Math.min(x, outer), 0, span, h);
                cluster(outer, .03 * h, 2.4, 14);
                cluster(outer, .29 * h, 1.7, 10);
                cluster(outer, .9 * h, 1.9, 13, true);
            }
        }
        c.globalAlpha = .17 + .53 * night + .08 * cloud;
        c.fillStyle = base;
        c.fillRect(0, 0, w, h);
        c.globalAlpha = 1;
        c.clearRect(l, t, r - l, b - t);
        // Shade the exact edge where a passing sprite enters the visible map.
        // This rim only exists beside an actual non-playable margin.
        const seam = (x: number, y: number, dx: number, dy: number, width: number, height: number) => {
            const g = c.createLinearGradient(x, y, x + dx, y + dy);
            g.addColorStop(0, base);
            g.addColorStop(1, 'transparent');
            c.fillStyle = g;
            c.fillRect(Math.min(x, x + dx), Math.min(y, y + dy), width, height);
        };
        const wide = l > 20 || w - r > 20;
        const tall = t > 20 || h - b > 20;
        if (l > 0) seam(l, t, wide ? 11 : 4, 0, wide ? 11 : 4, b - t);
        if (r < w) seam(r, t, wide ? -11 : -4, 0, wide ? 11 : 4, b - t);
        if (t > 0) seam(l, t, 0, tall ? 10 : 4, r - l, tall ? 10 : 4);
        if (b < h) seam(l, b, 0, tall ? -10 : -4, r - l, tall ? 10 : 4);
    }
}
