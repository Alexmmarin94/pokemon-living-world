import { Random } from './random.js';
// Positions of the lowest pixel of each fruit, relative to the trunk.
export const branches = [[-7, -10], [6, -13], [0, -5]];
export const orchardTreeCount = 6;
export const cultivars = ['Oran', 'Pecha', 'Sitrus', 'Cheri'];
export function validCrop(c) {
    return !!c && Number.isInteger(c.kind) && c.kind >= 0 && c.kind < cultivars.length &&
        Number.isInteger(c.picked) && c.picked >= 0 && c.picked < branches.length &&
        Number.isInteger(c.round) && c.round >= 0 && c.round <= 0xffffffff;
}
export class Orchard {
    seed;
    neighbors;
    crops;
    growth;
    previewSeconds = 0;
    bites = 0;
    constructor(seed, growth, crops, count = 2, neighbors = [1, 0, 3, 2, 5, 4]) {
        this.seed = seed;
        this.neighbors = neighbors;
        const stagger = new Random((seed ^ 0xa53cd9e1) >>> 0);
        const start = [.86, 1, stagger.between(.35, .50), stagger.between(.62, .78), 1, stagger.between(.64, .79)];
        this.growth = Array.from({ length: count }, (_, i) => growth?.[i] ?? start[i] ?? .33);
        this.crops = this.growth.map((_, i) => {
            const c = crops?.[i];
            return validCrop(c) ? { ...c, picked: this.growth[i] === 1 ? c.picked : 0 } : { kind: i % cultivars.length, picked: 0, round: 0 };
        });
    }
    // A seeded duration of five to eight minutes; keep the same rate across reloads.
    duration(i) {
        const c = this.crops[i];
        return 300 + ((this.seed + i * 57 + c.kind * 43 + c.round * 71) % 181);
    }
    grow(seconds, rain = 0) {
        const dt = Math.min(seconds, this.previewSeconds);
        this.previewSeconds -= dt;
        for (let i = 0; i < this.growth.length; i++) {
            if (this.ready(i))
                continue;
            this.growth[i] = Math.min(1, this.growth[i] + dt / 9 + (seconds - dt) * (1 + .25 * rain) / this.duration(i));
        }
    }
    ready(i) {
        return this.growth[i] >= 1;
    }
    tile(i, slot) {
        const c = this.crops[i];
        if (slot < c.picked)
            return;
        // Stagger buds within each crown. All three reach full size at maturity.
        const g = this.growth[i] - slot * .036 * (1 - this.growth[i]);
        if (g < .16)
            return;
        if (g < .28)
            return 'bud';
        if (g < .44)
            return 'blossom';
        if (g < .54)
            return 'fruitlet';
        if (g < .68)
            return 'green';
        if (g < .82)
            return 'tint' + c.kind;
        if (g < 1)
            return 'young' + c.kind;
        return 'ripe' + c.kind;
    }
    pick(i, position) {
        if (!this.ready(i))
            return;
        const c = this.crops[i];
        const snack = { tree: i, slot: c.picked++, kind: c.kind };
        if (position) {
            const [dx, dy] = branches[snack.slot];
            snack.origin = { x: position[0] + dx, y: position[1] + dy };
        }
        this.bites++;
        if (c.picked === branches.length) {
            this.growth[i] = 0;
            c.picked = 0;
            c.round = (c.round + 1) >>> 0;
            // The new crop always differs from the last one and from its neighbour.
            const r = new Random((this.seed ^ Math.imul(c.round, 0x85ebca77) ^ Math.imul(i, 0x9e3779b1)) >>> 0);
            const choices = cultivars.map((_, k) => k).filter(k => k !== c.kind && k !== this.crops[this.neighbors[i]]?.kind);
            c.kind = r.pick(choices);
        }
        return snack;
    }
}
