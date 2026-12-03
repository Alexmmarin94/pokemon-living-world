import type { MapData } from './types.js';
// Visual coverage is finer than the navigation grid; the two never modify each other.
export class WaterMask {
    readonly pixels: Uint8Array;
    readonly depth: Uint8Array;
    readonly spans: [
        number,
        number,
        number
    ][] = [];
    constructor(readonly map: MapData) {
        const { width, height } = map;
        this.pixels = new Uint8Array(width * height);
        this.depth = new Uint8Array(width * height);
        const [dx, dy, dw, dh] = map.deck;
        const [fx, fy, fw, fh] = map.waterfall;
        for (let y = 0; y < height; y++)
            for (const [a, b] of map.water[y] ?? [])
                for (let x = a; x <= b; x++) {
                    if (x >= dx - 2 && x <= dx + dw + 2 && y >= dy - 1 && y <= dy + dh + 2)
                        continue;
                    if (x >= fx - fw / 2 - 1 && x <= fx + fw / 2 + 1 && y >= fy && y <= fy + fh)
                        continue;
                    // North-facing bank faces remain part of the authored ground.
                    if (y >= 4 && !map.water[y - 4]?.some(([l, r]) => x >= l && x <= r))
                        continue;
                    if (map.props.some(p => p.k === 'rock' && Math.abs(x - p.x) <= 7 && y >= p.y - 10 && y <= p.y + 1))
                        continue;
                    this.pixels[y * width + x] = 1;
                }
        // Bounded Manhattan distance transform, calculated once rather than per draw.
        for (let y = 0; y < height; y++)
            for (let x = 0; x < width; x++) {
                const i = y * width + x;
                if (this.pixels[i])
                    this.depth[i] = 1 + Math.min(63, x ? this.depth[i - 1] : 0, y ? this.depth[i - width] : 0);
            }
        for (let y = height - 1; y >= 0; y--)
            for (let x = width - 1; x >= 0; x--) {
                const i = y * width + x;
                if (this.pixels[i])
                    this.depth[i] = Math.min(this.depth[i], 1 + Math.min(63, x < width - 1 ? this.depth[i + 1] : 0, y < height - 1 ? this.depth[i + width] : 0));
            }
        for (let y = 0; y < height; y++) {
            let start = -1;
            for (let x = 0; x <= width; x++) {
                if (x < width && this.pixels[y * width + x]) {
                    if (start < 0)
                        start = x;
                }
                else if (start >= 0) {
                    this.spans.push([start, y, x - start]);
                    start = -1;
                }
            }
        }
    }
    has(x: number, y: number) { return x >= 0 && y >= 0 && x < this.map.width && y < this.map.height && this.pixels[Math.floor(y) * this.map.width + Math.floor(x)] === 1; }
    at(x: number, y: number) { return this.has(x, y) ? this.depth[Math.floor(y) * this.map.width + Math.floor(x)] : 0; }
}
