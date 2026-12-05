import { WaterMask } from './water.js';
import { Random } from './random.js';
import { clamp, type MapData, type Rect } from './types.js';
import { SEASONS, type Season } from './seasons.js';
import type { Assets, Drawing } from './assets.js';
import type { World } from './world.js';
type Ctx = CanvasRenderingContext2D;
function canvas(w = 512, h = 300) { const image = document.createElement('canvas'); image.width = w; image.height = h; return image; }
function patch(c: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
    c.fillStyle = color;
    for (let j = -ry; j <= ry; j++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + .5)) ** 2)));
        c.fillRect(Math.round(x) - half, Math.round(y) + j, half * 2 + 1, 1);
    }
}
export function solar(hour: number, cloud: number, rain: number) {
    const elevation = Math.max(0, Math.sin((hour - 5.5) * Math.PI / 14));
    const clarity = (1 - clamp(cloud, 0, 1) * .84) * (1 - clamp(rain, 0, 1) * .8);
    const length = (4 + 14 * (1 - elevation)) * clarity;
    return { x: Math.sin((hour - 12) * Math.PI / 12) * length, y: 3 + length * .30, strength: elevation > 0 ? Math.min(1, elevation * 4) * clarity : 0 };
}
export function recolor(image: CanvasImageSource, width: number, height: number, season: Season) {
    const result = canvas(width, height), c = result.getContext('2d')!;
    c.drawImage(image, 0, 0);
    if (season === 'summer')
        return result;
    const data = c.getImageData(0, 0, width, height);
    for (let i = 0; i < data.data.length; i += 4) {
        const r = data.data[i], g = data.data[i + 1], b = data.data[i + 2];
        if (!data.data[i + 3])
            continue;
        const leaf = g > r * 1.08 && g > b * .98;
        const sand = r > g && g > b * 1.15;
        if (leaf) {
            const change = season === 'spring' ? [1.06, 1.04, .94] : season === 'autumn' ? [1.35, .90, .80] : [.86, .91, 1.10];
            for (let k = 0; k < 3; k++)
                data.data[i + k] = Math.min(255, Math.round(data.data[i + k] * change[k]));
        }
        else if (sand && season === 'winter') {
            data.data[i] = Math.round(r * .94);
            data.data[i + 2] = Math.min(255, b + 12);
        }
    }
    c.putImageData(data, 0, 0);
    return result;
}
export class Landscape {
    readonly water: WaterMask;
    readonly clip = new Path2D();
    private base = canvas();
    private floor = canvas();
    private stoneShadows = canvas();
    private reflection = canvas();
    private rims: HTMLCanvasElement[] = [];
    private shadowAtlas: HTMLCanvasElement;
    private grounds: Record<Season, HTMLCanvasElement>;
    private atlases: Record<Season, HTMLCanvasElement>;
    private fog: HTMLCanvasElement[] = [];
    private shallows: {
        x: number;
        y: number;
        phase: number;
    }[] = [];
    private drippingTrees: MapData['props'];
    private pools = [{ x: 177, y: 168, rx: 9, ry: 3 }, { x: 221, y: 40, rx: 7, ry: 2 }, { x: 126, y: 242, rx: 8, ry: 3 }];
    constructor(private assets: Assets, seed: number) {
        const map = assets.map;
        this.drippingTrees = map.props.filter(p => p.k === 'cedar').slice(0, 8);
        this.water = new WaterMask(map);
        for (const [x, y, w] of this.water.spans)
            this.clip.rect(x, y, w, 1);
        const stones = this.stoneShadows.getContext('2d')!;
        stones.save();
        stones.clip(this.clip);
        for (const p of map.props) {
            if (p.k !== 'rock' || !map.water[p.y]?.some(([left, right]) => p.x >= left && p.x <= right))
                continue;
            // A short contact shadow and broken glints follow the waterline.
            stones.globalAlpha = .25;
            patch(stones, p.x + 1, p.y, 8, 2, '#365d70');
            stones.globalAlpha = .17;
            stones.fillStyle = '#b6d2c4';
            stones.fillRect(p.x - 6, p.y + 1, 3, 1);
            stones.fillRect(p.x + 2, p.y + 2, 4, 1);
        }
        stones.restore();
        const r = new Random((seed ^ 0x1f392abc) >>> 0), base = this.base.getContext('2d')!, floor = this.floor.getContext('2d')!;
        for (const [left, y, width] of this.water.spans)
            for (let x = left; x < left + width; x++) {
                const d = this.water.at(x, y), rough = (Math.sin(x * .31 + y * .12) + Math.sin(y * .57)) * .8;
                const n = d + rough;
                base.fillStyle = n < 3 ? '#81b5a7' : n < 7 ? '#73a6a6' : n < 16 ? '#568e9f' : '#477c99';
                if (n >= 16 && (x + y * 3) % 23 === 0)
                    base.fillStyle = '#4f849c';
                base.fillRect(x, y, 1, 1);
            }
        for (let i = 0; i < 1200 && this.shallows.length < 100; i++) {
            const x = r.int(512), y = r.int(300), d = this.water.at(x, y);
            if (d < 3 || d > 16)
                continue;
            this.shallows.push({ x, y, phase: r.between(0, 30) });
            if (i % 3 === 0) {
                patch(floor, x, y, 2, 1, '#80b3b0');
                floor.fillStyle = '#a5c1a8';
                floor.fillRect(x - 1, y, 2, 1);
            }
            else if (i % 5 === 0) {
                floor.fillStyle = '#508d89';
                floor.fillRect(x, y - 2, 1, 3);
                floor.fillRect(x + 1, y - 3, 1, 2);
            }
            else {
                floor.fillStyle = '#88b8aa';
                floor.fillRect(x, y, 1, 1);
            }
        }
        this.grounds = Object.fromEntries(SEASONS.map(s => [s, recolor(assets.ground, 512, 300, s)])) as Record<Season, HTMLCanvasElement>;
        this.atlases = Object.fromEntries(SEASONS.map(s => [s, recolor(assets.scenery, assets.scenery.width, assets.scenery.height, s)])) as Record<Season, HTMLCanvasElement>;
        this.shadowAtlas = canvas(assets.scenery.width, assets.scenery.height);
        const shadow = this.shadowAtlas.getContext('2d')!;
        shadow.drawImage(assets.scenery, 0, 0);
        shadow.globalCompositeOperation = 'source-in';
        shadow.fillStyle = '#40566b';
        shadow.fillRect(0, 0, this.shadowAtlas.width, this.shadowAtlas.height);
        const original = this.atlases.summer.getContext('2d')!.getImageData(0, 0, this.shadowAtlas.width, this.shadowAtlas.height);
        for (const direction of [-1, 1]) {
            const rim = canvas(this.shadowAtlas.width, this.shadowAtlas.height), c = rim.getContext('2d')!;
            c.fillStyle = '#ffdaa0';
            for (const entry of Object.values(map.atlas)) {
                if (!entry.crown)
                    continue;
                const [sx, sy, sw, sh] = entry.crown;
                for (let y = 1; y < sh - 5; y++)
                    for (let x = 1; x < sw - 1; x++) {
                        const index = ((sy + y) * rim.width + sx + x) * 4;
                        if (original.data[index + 3] && original.data[index + 1] > original.data[index] * 1.3 && !original.data[index + direction * 4 + 3])
                            c.fillRect(sx + x, sy + y, 1, 1);
                    }
            }
            this.rims.push(rim);
        }
        const reflection = this.reflection.getContext('2d')!;
        for (const p of map.props) {
            if (!['tree', 'cedar', 'rock', 'pole', 'lantern'].includes(p.k))
                continue;
            const rect = map.atlas[p.visual ?? p.k].crown ?? map.atlas[p.k].base;
            if (![4, 10, 20, 30].some(y => this.water.has(p.x, p.y + y)))
                continue;
            reflection.save();
            reflection.translate(p.x, p.y + 2);
            reflection.scale(1, -.60);
            reflection.drawImage(assets.scenery, ...rect, -rect[2] / 2, -rect[3], rect[2], rect[3]);
            reflection.restore();
        }
        const [dx, dy, dw, dh] = map.deck;
        reflection.save();
        reflection.translate(dx, dy + dh + 2);
        reflection.scale(1, -.5);
        reflection.drawImage(assets.ground, dx, dy, dw, dh, 0, -dh, dw, dh);
        reflection.restore();
        for (let i = 0; i < 3; i++) {
            const mist = canvas(130 + i * 12, 32 + i * 4), c = mist.getContext('2d')!;
            for (let layer = 0; layer < 3; layer++) {
                c.globalAlpha = .10;
                for (let lobe = 0; lobe < 4; lobe++)
                    patch(c, 24 + lobe * 27, 16 + Math.round(Math.sin(lobe * 2 + i) * 4), 25 - layer * 4, 11 - layer * 2, '#d7e3dd');
            }
            this.fog.push(mist);
        }
    }
    ground(c: Ctx, w: World) {
        const { from, to, mix } = w.env.season.blend;
        c.drawImage(this.grounds[from], 0, 0);
        if (mix > 0) {
            c.globalAlpha = mix;
            c.drawImage(this.grounds[to], 0, 0);
            c.globalAlpha = 1;
        }
        c.drawImage(this.base, 0, 0);
    }
    tile(c: Ctx, rect: Rect, x: number, y: number, w: World, seasonal = true) {
        const { from, to, mix } = seasonal ? w.env.season.blend : { from: 'summer' as Season, to: 'summer' as Season, mix: 0 };
        const draw = (s: Season) => c.drawImage(this.atlases[s], ...rect, Math.round(x - rect[2] / 2), Math.round(y - rect[3] + 1), rect[2], rect[3]);
        draw(from);
        if (mix > 0) {
            c.globalAlpha = mix;
            draw(to);
            c.globalAlpha = 1;
        }
        if (w.env.wetness > .02) {
            c.globalAlpha = w.env.wetness * .09;
            c.drawImage(this.shadowAtlas, ...rect, Math.round(x - rect[2] / 2), Math.round(y - rect[3] + 1), rect[2], rect[3]);
            c.globalAlpha = 1;
        }
    }
    rim(c: Ctx, rect: Rect, x: number, y: number, w: World) {
        const glow = Math.max(0, 1 - Math.min(Math.abs(w.env.hour - 6.5), Math.abs(w.env.hour - 18)) / 2);
        if (!glow)
            return;
        c.globalAlpha = glow * .42 * (1 - w.env.current.cloud) * (1 - w.env.current.rain);
        c.drawImage(this.rims[w.env.hour < 12 ? 0 : 1], ...rect, Math.round(x - rect[2] / 2), Math.round(y - rect[3] + 1), rect[2], rect[3]);
        c.globalAlpha = 1;
    }
    surface(c: Ctx, w: World, t: number) {
        const { rain, cloud, fog, wind } = w.env.current, night = Math.max(0, Math.cos(w.env.hour * Math.PI / 12));
        c.save();
        c.clip(this.clip);
        c.globalAlpha = .75 * (1 - rain * .5);
        for (let y = 0; y < 300; y += 4) {
            const dx = Math.round(Math.sin(t * .25 + y * .14) * (1 + w.env.gustAt(386) * .70));
            c.drawImage(this.floor, 0, y, 512, 4, dx, y, 512, 4);
        }
        for (let y = 0; y < 300; y += 2) {
            c.globalAlpha = .20 * (1 - rain * .65) * (1 - fog * .6);
            const dx = Math.round(Math.sin(t * .47 + y * .29) * (1 + wind));
            c.drawImage(this.reflection, 0, y, 512, 1, dx, y, 512, 1);
        }
        const shine = (1 - cloud) * (1 - rain) * (1 - fog) * (1 - night) * Math.min(1, w.cfg.ambient);
        for (const [i, p] of this.shallows.entries()) {
            const wave = Math.sin(t * .55 + p.phase);
            if (i % 7 === 0 && wave > .1) {
                c.globalAlpha = (wave - .1) * .25 * Math.min(1, w.cfg.ambient);
                c.fillStyle = '#b9d1c5';
                c.fillRect(p.x, p.y + Math.round(Math.sin(t * .3 + p.phase)), 4, 1);
            }
            if (wave > .25) {
                c.globalAlpha = (wave - .25) * .35 * shine;
                c.fillStyle = '#c2dfc8';
                c.fillRect(p.x + Math.round(Math.sin(t * .2 + p.y)), p.y, 3, 1);
                c.fillRect(p.x + 2, p.y - 1, 2, 1);
            }
        }
        // A handful of small lily pads, with shoreline reeds left in the authored atlas.
        for (const [x, y] of [[435, 92], [448, 168], [339, 194]]) {
            const sway = Math.round(Math.sin(t * .4 + x) * Math.min(1, wind));
            c.globalAlpha = .86;
            patch(c, x + sway, y, 3, 1, '#6fa68b');
            c.fillStyle = '#a1c79b';
            c.fillRect(x + sway - 1, y - 1, 2, 1);
        }
        c.restore();
        c.drawImage(this.stoneShadows, 0, 0);
    }
    shadows(c: Ctx, w: World) {
        const sun = solar(w.env.hour, w.env.current.cloud, w.env.current.rain);
        if (sun.strength < .01)
            return;
        for (const p of w.map.props) {
            if (!['tree', 'cedar', 'rock', 'pole', 'sign', 'berry', 'lantern'].includes(p.k))
                continue;
            const rect = w.map.atlas[p.visual ?? p.k].crown ?? w.map.atlas[p.k].base;
            const height = rect[3], size = Math.min(1, height / 30);
            c.save();
            c.globalAlpha = .17 * sun.strength;
            c.transform(1, 0, -sun.x * size / height, -sun.y * size / height, Math.round(p.x), Math.round(p.y - 1));
            c.drawImage(this.shadowAtlas, ...rect, -rect[2] / 2, -height, rect[2], height);
            c.restore();
        }
    }
    moisture(c: Ctx, w: World, t: number) {
        const wet = w.env.wetness;
        if (wet < .03)
            return;
        for (const p of this.pools) {
            const size = clamp((wet - .15) / .75, 0, 1);
            c.globalAlpha = wet * .35;
            patch(c, p.x, p.y, p.rx + 3, p.ry + 2, '#657c71');
            if (size > .1) {
                c.globalAlpha = wet * .48;
                patch(c, p.x, p.y, Math.round(p.rx * size), Math.max(1, Math.round(p.ry * size)), '#9cb6ba');
                c.globalAlpha = wet * .45;
                c.fillStyle = '#c5d4cb';
                c.fillRect(p.x - Math.round(p.rx * size) + 1, p.y, Math.round(p.rx * size), 1);
                if (w.env.current.rain > .1 && Math.sin(t * 2 + p.x) > .7) {
                    c.fillStyle = '#deebda';
                    c.fillRect(p.x - 1, p.y - 1, 3, 1);
                }
            }
        }
        c.globalAlpha = 1;
    }
    reflectActor(c: Ctx, w: World, art: Drawing, sx: number, sy: number, width: number, height: number, x: number, y: number, foot: number, opacity: number, t: number) {
        if (!this.water.has(x + width / 2, foot + 5) && !this.water.has(x + width / 2, foot + 12))
            return;
        c.save();
        c.clip(this.clip);
        c.globalAlpha = opacity * .16 * (1 - w.env.current.rain * .7);
        const h = Math.min(height, 14);
        for (let i = 0; i < h; i += 2) {
            const shift = Math.round(Math.sin(t * .5 + (foot + i) * .3));
            c.drawImage(art.image, sx, sy + height - i - 2, width, 2, x + shift, Math.round(foot + i * .5), width, 1);
        }
        c.restore();
    }
    mist(c: Ctx, w: World, t: number, front: boolean) {
        const e = w.env, dawn = Math.max(0, 1 - Math.abs(e.hour - 6.5) / 2), amount = Math.min(.75, e.current.fog + dawn * e.wetness * .30);
        if (amount < .01)
            return;
        const positions = [[346, 92], [276, 177], [44, 98]];
        for (let i = 0; i < 3; i++) {
            if ((i === 1) !== front)
                continue;
            const [x, y] = positions[i];
            c.globalAlpha = amount * (front ? .65 : 1);
            c.drawImage(this.fog[i], Math.round(x + Math.sin(t * .025 + i) * 7), Math.round(y + Math.sin(t * .017 + i) * 2));
        }
        c.globalAlpha = 1;
    }
    details(c: Ctx, w: World, t: number) {
        if (w.cfg.ambient <= 0)
            return;
        const e = w.env, dawn = Math.max(0, 1 - Math.abs(e.hour - 6.8) / 1.8);
        for (let i = 0; i < 8; i++) {
            const p = this.drippingTrees[i];
            if (!p)
                continue;
            const age = (t + i * 7.9) % 19;
            if (e.wetness > .4 && e.current.rain < .1 && age < .9) {
                c.globalAlpha = (1 - age) * e.wetness * .65;
                c.fillStyle = '#b9dbcf';
                c.fillRect(p.x + 5, p.y - 8 + Math.round(age * 10), 1, 2);
            }
            if (dawn > 0 && Math.sin(t * .2 + i) > .7) {
                c.globalAlpha = dawn * e.wetness * .5;
                c.fillStyle = '#e7e6bd';
                c.fillRect(p.x - 6, p.y - 5, 1, 1);
            }
        }
        const { from, to, mix } = e.season.blend;
        for (const [season, weight] of [[from, 1 - mix], [to, mix]] as const) {
            if (weight <= 0 || (season !== 'autumn' && season !== 'spring'))
                continue;
            for (let i = 0; i < 14; i++) {
                const x = 37 + i * 31 % 460, y = 36 + i * 47 % 250;
                c.globalAlpha = .65 * weight;
                c.fillStyle = season === 'autumn' ? '#bc9d57' : '#efc4c0';
                c.fillRect(x, y, 2, 1);
            }
        }
        c.globalAlpha = 1;
    }
}
