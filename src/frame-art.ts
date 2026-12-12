import type { Assets } from './assets.js';
import { Random } from './random.js';
import { recolor } from './season-art.js';
import type { Season } from './seasons.js';

type Context = CanvasRenderingContext2D;

export class FrameArt {
    private foliage = new Map<Season, CanvasImageSource>();

    constructor(private assets: Assets, private seed: number) {}

    private seasonalFoliage(season: Season) {
        const original = this.assets.scenery;
        if (season === 'summer') return original;
        let sheet = this.foliage.get(season);
        if (!sheet) {
            sheet = recolor(original, original.width, original.height, season);
            this.foliage.set(season, sheet);
        }
        return sheet;
    }

    paint(c: Context, w: number, h: number, l: number, t: number, r: number, b: number,
          base: string, night: number, cloud: number, season: Season) {
        const sheet = this.seasonalFoliage(season);
        c.fillStyle = base;
        c.fillRect(0, 0, w, h);
        const random = new Random((this.seed ^ 0x7ad35420) >>> 0);
        const crowns = ['tree', 'tree1', 'tree2', 'tree3', 'cedar', 'cedar2'];
        const tree = (x: number, y: number, size: number, kind: string) => {
            const tile = this.assets.map.atlas[kind];
            const rect = tile.crown ?? tile.base;
            const [sx, sy, sw, sh] = rect;
            const width = Math.round(sw * size), height = Math.round(sh * size);
            c.drawImage(sheet, sx, sy, sw, sh, Math.round(x - width / 2), Math.round(y - height / 2), width, height);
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
    }
}

// Short suggestions of sand and reflected water disappear into the forest at
// both ends of the clearing. Vegetation remains the only distant detail.
export function openings(c: Context, north: boolean, available: number, night: number) {
    const sign = north ? -1 : 1, start = north ? 0 : 300;
    const road = north ? 224 : 128, stream = north ? 368 : 400;
    const length = Math.min(34, Math.ceil(available));
    for (let d = 0; d < length; d++) {
        const y = start + (north ? -1 - d : d);
        const bend = sign * Math.round(d * d / 156);
        for (const [center, color, reach] of [[road, '#b8af80', 22], [stream, '#86b4b4', 34]] as const) {
            if (d >= reach) continue;
            const falloff = (1 - d / reach) ** 2;
            const radius = Math.max(2, Math.round(16 - 8 * d / reach));
            const offset = center + bend + (center === stream ? Math.round(d / 10) : 0);
            c.globalAlpha = (.18 + .09 * (1 - night)) * falloff;
            c.fillStyle = color;
            c.fillRect(offset - radius, y, radius * 2, 1);
            if (center === stream && d % 6 === 1) {
                c.globalAlpha = .24 * falloff;
                c.fillRect(offset + Math.round(2 * Math.sin(d)) - 2, y, 4, 1);
            }
        }
    }
    c.globalAlpha = 1;
}

// Feather only a real, visible forest boundary. Slight variations in width
// reproduce the uneven edges of a bank of leaves without outlining the map.
export function feather(c: Context, width: number, depth: number, margin: number, base: string, phase: number) {
    const row = Math.min(1, margin / 8);
    const reach = 4 + 8 * row;
    for (let x = 0; x < width; x += 3) {
        const contour = Math.sin(x / 27 + phase) + .62 * Math.sin(x / 11 - phase);
        const end = Math.min(depth, reach + 2.2 * row * contour);
        const grad = c.createLinearGradient(0, 0, 0, end);
        grad.addColorStop(0, base);
        grad.addColorStop(.24, base.replace('rgb(', 'rgba(').replace(')', ',.76)'));
        grad.addColorStop(.63, base.replace('rgb(', 'rgba(').replace(')', ',.22)'));
        grad.addColorStop(1, 'transparent');
        c.fillStyle = grad;
        c.fillRect(x, 0, Math.min(3, width - x), end + 1);
    }
}
