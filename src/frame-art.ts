// Fixed world coordinates let the verge keep its shape while a window changes size.
import type { Assets } from './assets.js';
import { recolor } from './landscape.js';
import { Random } from './random.js';
import type { Season } from './seasons.js';
import { clamp, type Prop, type Rect } from './types.js';

type Ctx = CanvasRenderingContext2D;
const SIZE = 128, WIDTH = 512, HEIGHT = 300;
function image(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}
function patch(ctx: Ctx, source: CanvasImageSource, x: number, y: number) {
    const tile = image(16, 16);
    tile.getContext('2d')!.drawImage(source, x, y, 16, 16, 0, 0, 16, 16);
    return ctx.createPattern(tile, 'repeat')!;
}
const broadleaves = ['tree', 'tree1', 'tree2', 'tree3'];
const conifers = ['cedar', 'cedar1', 'cedar2'];

// The first spans are the actual openings on rows 0 and 299. The two
// adjoining trails cross different terrain as the watercourse twists away.
function opening(y: number) {
    const north = y < 0, distance = north ? -y : y - HEIGHT + 1;
    const run = Math.max(0, distance - 5);
    const bend = 1 - Math.exp(-run / 42);
    const road = (north ? 224 : 128) + bend * (north ?
        Math.sin(run / 71) * 29 - Math.sin(run / 34) * 12 :
        -Math.sin(run / 62) * 36 + Math.sin(run / 25) * 7);
    const stream = (north ? 368 : 400) + bend * (north ?
        Math.sin(run / 65) * 33 + Math.sin(run / 28) * 11 :
        -Math.sin(run / 79) * 42 - Math.sin(run / 33) * 14);
    return {
        road: Math.round(road), pathWidth: Math.round(16 - 10 * bend),
        stream: Math.round(stream), halfWater: Math.round(16 + bend * (2 + 3 * Math.sin(run / 34))),
        distance
    };
}
function margins(x: number, y: number) {
    return Math.max(-x, x - WIDTH + 1, -y, y - HEIGHT + 1);
}
function drawPiece(c: Ctx, sheet: CanvasImageSource, rect: Rect, x: number, y: number) {
    const [sx, sy, width, height] = rect;
    c.drawImage(sheet, sx, sy, width, height, x - Math.round(width / 2), y - height + 1, width, height);
}
function shelfHeight(x: number) {
    const distance = x < 0 ? -x : x - WIDTH;
    return (x < 0 ? 78 : 43) + Math.round(4 * Math.sin(Math.max(0, distance - 12) / 17));
}

type Materials = {
    atlas: CanvasImageSource; ground: CanvasImageSource; grass: CanvasPattern; sand: CanvasPattern;
};
export class FrameArt {
    private materials = new Map<Season, Materials>();
    private tiles = new Map<string, HTMLCanvasElement>();
    private border: Prop[];

    constructor(private assets: Assets, private seed: number) {
        this.border = assets.map.props.filter(p => p.x < 18 || p.x > WIDTH - 18 || p.y < 32 || p.y >= HEIGHT);
    }
    private colors(season: Season) {
        let materials = this.materials.get(season);
        if (!materials) {
            const { ground, scenery } = this.assets;
            const floor = season === 'summer' ? ground : recolor(ground, WIDTH, HEIGHT, season);
            const atlas = season === 'summer' ? scenery : recolor(scenery, scenery.width, scenery.height, season);
            const ctx = image(1, 1).getContext('2d')!;
            materials = { ground: floor, atlas, grass: patch(ctx, floor, 240, 16), sand: patch(ctx, floor, 216, 16) };
            this.materials.set(season, materials);
        }
        return materials;
    }
    private trees(x: number, y: number) {
        const plants: Prop[] = [];
        const stands = (gx: number, gy: number) => {
            const random = new Random(this.seed ^ Math.imul(gx, 92658217) ^ Math.imul(gy, 668265263));
            const cx = gx * 82 + random.int(64), cy = gy * 61 + random.int(48);
            const count = (cy > HEIGHT ? 2 : 3) + random.int(5);
            for (let i = 0; i < count + 12; i++) {
                const px = cx + random.int(71) - 35, py = cy + random.int(49) - 24;
                const spruce = random.next() < (py > HEIGHT ? .42 : .22);
                const species = i < count ? random.pick(spruce ? conifers : broadleaves) :
                    i === count && random.next() < .34 ? 'rock' : 'grass';
                const radius = species === 'grass' || spruce ? 7 : 12;
                if (px < x - 16 || px > x + SIZE + 16 || py < y || py > y + SIZE + 32) continue;
                // Let trees whose crowns cross the original border complete their own silhouettes.
                if (px > -radius && px < WIDTH + radius && py >= -1 && py < HEIGHT + (species === 'grass' ? 15 : 34)) continue;
                if (py < 0 || py >= HEIGHT) {
                    const { road, pathWidth, stream, halfWater } = opening(py);
                    if (Math.abs(px - road) < pathWidth + radius * .53 || Math.abs(px - stream) < halfWater + radius * .45) continue;
                }
                if ((px < 0 || px >= WIDTH) && Math.abs(py - shelfHeight(px) - 8) < 8 && Math.min(Math.abs(px), Math.abs(px - WIDTH)) < 90) continue;
                plants.push({ x: px, y: py, k: species });
            }
        };
        for (let gy = Math.floor((y - 86) / 61); gy <= Math.floor((y + SIZE + 58) / 61); gy++)
            for (let gx = Math.floor((x - 126) / 82); gx <= Math.floor((x + SIZE + 60) / 82); gx++) stands(gx, gy);
        for (const p of this.border)
            if (p.x >= x - 16 && p.x <= x + SIZE + 16 && p.y >= y && p.y <= y + SIZE + 32) plants.push(p);
        return plants.sort((a, b) => a.y - b.y || a.x - b.x);
    }
    private corridors(c: Ctx, x: number, y: number, art: Materials) {
        for (let py = y; py < y + SIZE; py++) {
            if (py >= 0 && py < HEIGHT) continue;
            const { road, pathWidth, stream, halfWater, distance } = opening(py);
            if (road + pathWidth >= x && road - pathWidth < x + SIZE) {
                c.fillStyle = art.sand;
                c.fillRect(road - pathWidth, py, pathWidth * 2, 1);
                const shift = py & 1;
                c.fillStyle = shift ? '#afaf87' : '#bbb88d';
                c.fillRect(road - pathWidth + shift, py, 1, 1);
                c.fillRect(road + pathWidth - 1 - shift, py, 1, 1);
            }
            if (stream + halfWater < x || stream - halfWater >= x + SIZE) continue;
            const left = stream - halfWater, right = stream + halfWater;
            // The shallows follow the banks, including at the clearing’s cut edges.
            c.fillStyle = '#648473'; c.fillRect(left - 1, py, right - left + 2, 1);
            for (const [inset, color] of [[0, '#81b5a7'], [3, '#73a6a6'], [7, '#568e9f'], [15, '#477c99']] as const) {
                c.fillStyle = color;
                c.fillRect(left + inset, py, Math.max(0, right - left - 2 * inset), 1);
            }
            if (distance > 3 && py % 7 === 0) {
                const ripple = stream + Math.round(Math.sin(py * .19) * halfWater * .46);
                c.fillStyle = '#92bab9'; c.fillRect(ripple, py, 2 + Math.abs(py % 4), 1);
            }
        }
        // Carry the actual rock shelves into the sidewoods. Shorter facets
        // and a patch of ferns taper their ends into the woodland floor.
        for (const direction of [-1, 1]) {
            for (let d = 0; d < 117; d += 8) {
                const px = direction < 0 ? -d - 8 : WIDTH + d;
                if (px + 8 <= x || px >= x + SIZE) continue;
                const top = shelfHeight(px), h = d < 80 ? 16 : Math.max(2, 16 - Math.floor((d - 80) / 3));
                c.drawImage(art.ground, (d % 16) + (direction < 0 ? 16 : 432), direction < 0 ? 78 : 43, 8, 16, px, top, 8, h);
            }
        }
    }
    private tile(tx: number, ty: number, season: Season) {
        const key = tx + '/' + ty + '/' + season, cached = this.tiles.get(key);
        if (cached) return cached;
        const x = tx * SIZE, y = ty * SIZE, art = this.colors(season), tile = image(SIZE, SIZE);
        const c = tile.getContext('2d')!;
        c.imageSmoothingEnabled = false;
        c.translate(-x, -y);
        c.fillStyle = art.grass; c.fillRect(x, y, SIZE, SIZE);
        const plants = this.trees(x, y);
        for (const p of plants) {
            if (!p.k.startsWith('tree') && !p.k.startsWith('cedar')) continue;
            if (margins(p.x, p.y) < 6) continue;
            c.fillStyle = 'rgba(59,90,77,.10)';
            c.beginPath(); c.ellipse(p.x - 2, p.y - 4, 17, 7, 0, 0, Math.PI * 2); c.fill();
        }
        this.corridors(c, x, y, art);
        for (const p of plants) {
            const piece = this.assets.map.atlas[p.visual ?? p.k];
            drawPiece(c, art.atlas, piece.base, p.x, p.y);
            if (piece.crown) {
                // In the clearing conifers and a fraction of broadleaves stay evergreen.
                const evergreen = p.k.startsWith('cedar') || (p.x + p.y) % 5 >= 3;
                drawPiece(c, evergreen ? this.assets.scenery : art.atlas, piece.crown, p.x, p.y);
            }
        }
        this.woodlandShade(c, x, y);
        if (this.tiles.size >= 112) this.tiles.delete(this.tiles.keys().next().value!);
        this.tiles.set(key, tile);
        return tile;
    }
    private woodlandShade(c: Ctx, x: number, y: number) {
        // Broad pools of canopy shade soften the distant woods. Their contours
        // follow the stand, so the opening has no dark rectangular rim.
        const cells = 16;
        const shade = image(cells, cells);
        const context = shade.getContext('2d')!;
        const pixels = context.createImageData(cells, cells);
        for (let row = 0; row < cells; row++) {
            for (let col = 0; col < cells; col++) {
                const px = x + (col + .5) * SIZE / cells, py = y + (row + .5) * SIZE / cells;
                const depth = clamp((margins(px, py) - 25) / 110, 0, 1);
                const dapple = .5 + .25 * Math.sin(px * .036 + py * .017) + .25 * Math.cos(py * .038 - px * .009);
                const offset = (row * cells + col) * 4;
                pixels.data.set([46, 70, 68, Math.round(255 * depth * (.05 + .095 * dapple))], offset);
            }
        }
        context.putImageData(pixels, 0, 0);
        c.imageSmoothingEnabled = true;
        c.drawImage(shade, x, y, SIZE, SIZE);
        c.imageSmoothingEnabled = false;
    }
    private drawTiles(c: Ctx, left: number, top: number, right: number, bottom: number, season: Season) {
        for (let ty = Math.floor(top / SIZE); ty < Math.ceil(bottom / SIZE); ty++)
            for (let tx = Math.floor(left / SIZE); tx < Math.ceil(right / SIZE); tx++) {
                if (tx >= 0 && (tx + 1) * SIZE <= WIDTH && ty >= 0 && (ty + 1) * SIZE <= HEIGHT) continue;
                c.drawImage(this.tile(tx, ty, season), tx * SIZE, ty * SIZE);
            }
    }
    draw(c: Ctx, left: number, top: number, right: number, bottom: number, season: Season) {
        // Ordinary phone and monitor ratios get one scenery pixel for each map
        // pixel. In a nearly collapsed iframe the remote woods cover the excess.
        const reach = 640;
        if (left >= -reach && top >= -reach && right <= WIDTH + reach && bottom <= HEIGHT + reach) {
            this.drawTiles(c, left, top, right, bottom, season);
            return;
        }
        function bands(start: number, end: number, length: number) {
            const low = start < -reach, high = end > length + reach;
            const result: [number, number, number, number][] = [];
            if (low) result.push([-reach, -192, start, -192]);
            const from = low ? -192 : start, to = high ? length + 192 : end;
            result.push([from, to, from, to]);
            if (high) result.push([length + 192, length + reach, length + 192, end]);
            return result;
        }
        for (const [x0, x1, toX0, toX1] of bands(left, right, WIDTH)) {
            for (const [y0, y1, toY0, toY1] of bands(top, bottom, HEIGHT)) {
                c.save();
                c.beginPath(); c.rect(toX0, toY0, toX1 - toX0, toY1 - toY0); c.clip();
                c.translate(toX0, toY0);
                c.scale((toX1 - toX0) / (x1 - x0), (toY1 - toY0) / (y1 - y0));
                c.translate(-x0, -y0);
                this.drawTiles(c, x0, y0, x1, y1, season);
                c.restore();
            }
        }
    }
}
