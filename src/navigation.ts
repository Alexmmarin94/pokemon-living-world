import { asPoint, distance, type MapData, type Point, type Travel } from './types.js';
import { Random } from './random.js';
import { EDGE_FADE_PIXELS } from './frame-edges.js';
export type TrailEnd = { edge: Point; landing: Point; outside: Point };
type Destination = Point | ((p: Point) => boolean);
type ClearStep = (from: Point, to: Point) => boolean;

// Clear the largest ground poses at native scale, including a small idle bob.
const HEADROOM = 44, FOOTROOM = 20;

export class Navigation {
    readonly width: number;
    readonly height: number;
    readonly count: number;
    readonly lakeSouthLimit: number;
    readonly lamp?: Point;
    private readonly lampCells: Uint8Array;
    readonly crossing?: { west: Point; east: Point; stone: Point };
    private points: Record<Travel, Point[]> = { land: [], water: [], air: [], amphibious: [] };
    readonly entries: Record<'grove' | 'shore' | 'meadow', Point[]>;
    readonly portals: Record<'land' | 'water' | 'air', Point[]>;
    readonly trailEnds: TrailEnd[];
    readonly grassCover: Point[];
    private readonly trailMarginCells: Uint8Array;
    constructor(readonly map: MapData) {
        this.width = map.grid[0].length;
        this.height = map.grid.length;
        this.count = this.width * this.height;
        this.lampCells = new Uint8Array(this.count);
        const lantern = map.props.find(p => p.k === 'lantern');
        if (lantern) this.lamp = { x: lantern.x, y: lantern.y - 10 };
        this.trailMarginCells = new Uint8Array(this.count);
        this.trailEnds = [0, this.height - 1].flatMap(row => {
            const start = map.grid[row].indexOf('p');
            if (start < 0) return [];
            let end = start;
            while (map.grid[row][end + 1] === 'p') end++;
            const column = Math.floor((start + end) / 2);
            const north = row === 0, step = north ? 1 : -1;
            const firstWalkingRow = north ? Math.ceil((EDGE_FADE_PIXELS + HEADROOM) / map.cell) :
                Math.floor((map.height - EDGE_FADE_PIXELS - FOOTROOM) / map.cell) - 1;
            let inside = row;
            while ((Math.abs(inside - row) < 6 || (inside - firstWalkingRow) * step < 0) &&
                map.grid[inside + step]?.[column] === 'p') inside += step;
            if (inside === row || (inside - firstWalkingRow) * step < 0) return [];
            // Keep ordinary ground poses inside the map while leaving space for the southern orchard.
            if (north) this.trailMarginCells.fill(1, 0, firstWalkingRow * this.width);
            else this.trailMarginCells.fill(1, Math.floor((map.height - FOOTROOM) / map.cell) * this.width);
            // The pavement and its shoulder also need the full visual clearance for a fade.
            const left = Math.max(0, start - 1), right = Math.min(this.width, end + 2);
            for (let r = row; r !== firstWalkingRow; r += step)
                this.trailMarginCells.fill(1, r * this.width + left, r * this.width + right);
            const landing = this.point(inside * this.width + column);
            return [{ landing, edge: { x: landing.x, y: north ? 0 : map.height - 1 },
                outside: { x: landing.x, y: north ? -map.cell : map.height + map.cell } }];
        });
        const outlet = map.props.filter(p => p.k === 'rock' && p.y > map.height * .75 &&
            map.water[p.y]?.some(([left, right]) => right - left < 6 * map.cell && p.x >= left && p.x <= right))
            .sort((a, b) => b.y - a.y)[0];
        const rockHeight = map.atlas.rock?.base[3] ?? 10;
        const top = outlet ? outlet.y - rockHeight + 1 + Math.max(0, map.rockRows?.findIndex(row => row !== null) ?? 0) : Infinity;
        // A cell is usable only when its whole wet extent clears the north face.
        this.lakeSouthLimit = outlet ? Math.floor((top - 5) / map.cell) * map.cell : Infinity;
        for (let i = 0; i < this.count; i++) {
            const p = this.point(i);
            // Route the feet around the glass. A body reaches farther above
            // its feet than below them. The 32 px light pool stays walkable.
            if (this.lamp && Math.abs(p.x - this.lamp.x) <= 23 &&
                p.y >= this.lamp.y - 6 && p.y <= this.lamp.y + 36) this.lampCells[i] = 1;
            for (const mode of ['land', 'water', 'amphibious'] as const)
                if (this.can(i, mode))
                    this.points[mode].push(p);
        }
        const land = [...map.grass.map(g => this.nearest({ x: g[0], y: g[1] }, 'land')),
            this.nearest({ x: 120, y: 298 }, 'land'), this.nearest({ x: 223, y: 1 }, 'land')];
        if (outlet) {
            const span = map.water[outlet.y].find(([l, r]) => outlet.x >= l && outlet.x <= r)!;
            const west = this.nearest({ x: span[0] - 1, y: outlet.y }, 'land');
            const east = this.nearest({ x: span[1] + 1, y: outlet.y }, 'land');
            if (west.x < outlet.x && outlet.x < east.x && east.x - west.x <= 6 * map.cell)
                this.crossing = { west, east, stone: { x: outlet.x, y: outlet.y - 6 } };
        }
        const shore = map.props.filter(p => p.k.startsWith('reeds')).map(p => this.nearest(p, 'land'));
        this.entries = { grove: land.slice(0, -2), meadow: land.slice(-2), shore };
        this.portals = {
            land: [...land, ...shore], water: this.points.water.filter(p => p.y < 12 || p.y > 285 || map.water[Math.floor(p.y)]?.some(([a, b]) => Math.min(Math.abs(a - p.x), Math.abs(b - p.x)) < 14)),
            air: [{ x: -26, y: 67 }, { x: 539, y: 130 }, { x: -24, y: 240 }, { x: 538, y: 48 }, { x: 285, y: -25 }, { x: 425, y: 323 }]
        };
        // Feet just behind the front tuft draw below its blades in the painter's order.
        this.grassCover = map.props.filter(p => p.k === 'grass').map(p => ({ x: p.x, y: p.y - 1 }))
            .filter(p => this.can(this.index(p), 'land') && !this.isWater(p));
    }
    index(p: Point) {
        const x = Math.floor(p.x / this.map.cell), y = Math.floor(p.y / this.map.cell);
        return x < 0 || x >= this.width || y < 0 || y >= this.height ? -1 : y * this.width + x;
    }
    point(i: number): Point {
        return { x: (i % this.width + .5) * this.map.cell, y: Math.min(this.map.height - 1, (Math.floor(i / this.width) + .5) * this.map.cell) };
    }
    can(i: number, mode: Travel) {
        if (!this.terrain(i, mode)) return false;
        if (mode === 'air') return true;
        const row = Math.floor(i / this.width), tile = this.map.grid[row][i % this.width];
        if (tile === 'w' || tile === 's') return (row + 1) * this.map.cell <= this.lakeSouthLimit;
        return this.trailMarginCells[i] === 0;
    }
    inTrailMargin(p: Point) {
        const index = this.index({ x: p.x, y: Math.min(this.map.height - 1, Math.max(0, p.y)) });
        return this.trailMarginCells[index] === 1;
    }
    atLamp(p: Point, broad = false) {
        if (this.lampCells[this.index(p)]) return true;
        // Account for Mantine's outstretched fins and Lapras's long neck.
        return broad && !!this.lamp && Math.abs(p.x - this.lamp.x) <= 33 &&
            p.y >= this.lamp.y - 6 && p.y <= this.lamp.y + 43;
    }
    wideWater(p: Point) {
        return p.y >= 108 && p.y <= 190 && !this.atLamp(p, true) &&
            [-15, 0, 15].every(dx => [-8, 0, 8].every(dy => this.isWater({ x: p.x + dx, y: p.y + dy })));
    }
    private terrain(i: number, mode: Travel) {
        if (i < 0 || i >= this.count)
            return false;
        const c = this.map.grid[Math.floor(i / this.width)][i % this.width];
        if (mode === 'air')
            return true;
        if (c === '#' || this.lampCells[i])
            return false;
        if (mode === 'amphibious')
            return true;
        return mode === 'water' ? c === 'w' : c !== 'w' && c !== 's';
    }
    isWater(p: Point) {
        const [x, y, width, height] = this.map.deck;
        if (p.x >= x && p.x < x + width && p.y >= y && p.y < y + height)
            return false;
        const row = this.map.water[Math.round(p.y)];
        return !!row?.some(([a, b]) => p.x >= a && p.x <= b);
    }
    // The eastern meadow runs along the entire right edge of the lake.
    eastBank(p: Point) {
        const row = this.map.water[Math.round(p.y)];
        return !!this.crossing && !!row?.length && p.x > row[row.length - 1][1];
    }
    nearest(p: Point, mode: Travel): Point {
        const i = this.index(p);
        if (this.can(i, mode))
            return this.point(i);
        const list = this.points[mode];
        return list.reduce((best, q) => distance(q, p) < distance(best, p) ? q : best, list[0] ?? p);
    }
    near(p: Point, mode: Travel, rng: Random, radius: number): Point {
        for (let i = 0; i < 12; i++) {
            const a = rng.between(0, Math.PI * 2), r = rng.between(7, radius);
            const q = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
            if (this.can(this.index(q), mode))
                return this.point(this.index(q));
        }
        return this.nearest(p, mode);
    }
    route(start: Point, end: Destination, mode: Travel, clear?: ClearStep): Point[] {
        return this.trace(start, end, mode, false, clear);
    }
    outsideLake(p: Point) {
        return p.y >= this.lakeSouthLimit && this.isWater(p);
    }
    returnToLake(p: Point) {
        if (!this.outsideLake(p)) return [];
        const shore = this.nearest({ x: p.x, y: this.lakeSouthLimit - this.map.cell / 2 }, 'water');
        return this.trace(p, shore, 'water', true);
    }
    private trace(start: Point, end: Destination, mode: Travel, returning: boolean, clear?: ClearStep): Point[] {
        if (mode === 'air')
            return typeof end === 'function' ? [] : [{ ...end }];
        const can = (i: number) => returning ? this.terrain(i, mode) : this.can(i, mode);
        const a = this.index(start);
        let b = typeof end === 'function' ? -1 : this.index(end);
        if (!can(a) || a === b || typeof end !== 'function' && !this.can(b, mode))
            return [];
        const prev = new Int32Array(this.count).fill(-1), q = new Int32Array(this.count);
        q[0] = a;
        prev[a] = a;
        let read = 0, write = 1;
        const dirs = [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
        while (read < write && (b < 0 || prev[b] === -1)) {
            const idx = q[read++], x = idx % this.width, y = Math.floor(idx / this.width);
            for (const [dx, dy] of dirs) {
                const xx = x + dx, yy = y + dy;
                if (xx < 0 || xx >= this.width || yy < 0 || yy >= this.height)
                    continue;
                const n = yy * this.width + xx;
                if (prev[n] !== -1 || !can(n))
                    continue;
                if (dx && dy && (!can(y * this.width + xx) || !can(yy * this.width + x)))
                    continue;
                if (clear && !clear(idx === a ? start : this.point(idx), this.point(n))) continue;
                prev[n] = idx;
                q[write++] = n;
                if (typeof end === 'function' && end(this.point(n))) {
                    b = n;
                    break;
                }
            }
        }
        if (b < 0 || prev[b] === -1)
            return [];
        const path: Point[] = [];
        for (let p = b; p !== a; p = prev[p])
            path.push(this.point(p));
        return path.reverse();
    }
    clearNewPlot(p: Point, knownTrees: number): Point {
        if (knownTrees >= this.map.berries.length || this.can(this.index(p),'land') || this.isWater(p)) return p;
        const onNewPlot = this.map.berries.slice(knownTrees).some(([x,y]) =>
            Math.abs(p.x-x)<=14 && Math.abs(p.y-y)<=12);
        return onNewPlot ? this.nearest(p,'land') : p;
    }
    nearestPerch(p: Point, rng: Random) {
        const choices = this.map.perches.map(asPoint).filter(q => !this.atLamp(q)).sort((a, b) => distance(a, p) - distance(b, p));
        return rng.pick(choices.slice(0, 3));
    }
}
