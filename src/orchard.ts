import { Random } from './random.js';
export type Crop = {
    kind: number;
    picked: number;
    round: number;
};
export type Snack = {
    tree: number;
    slot: number;
    origin?: { x: number; y: number };
    kind: number;
};
// Positions of the lowest pixel of each fruit, relative to the trunk.
export const branches = [[-7, -10], [6, -13], [0, -5]] as const;
export const orchardTreeCount = 6;
export const cultivars = ['Oran', 'Pecha', 'Sitrus', 'Cheri'] as const;
export function validCrop(c?: Crop): c is Crop {
    return !!c && Number.isInteger(c.kind) && c.kind >= 0 && c.kind < cultivars.length &&
        Number.isInteger(c.picked) && c.picked >= 0 && c.picked < branches.length &&
        Number.isInteger(c.round) && c.round >= 0 && c.round <= 0xffffffff;
}
export class Orchard {
    readonly crops: Crop[];
    readonly growth: number[];
    previewSeconds = 0;
    bites = 0;
    constructor(private readonly seed: number, growth?: number[], crops?: (Crop | undefined)[], count = 2,
                private readonly neighbors = [1, 0, 3, 2, 5, 4]) {
        const stagger = new Random((seed ^ 0xa53cd9e1) >>> 0);
        const start = [.86, 1, stagger.between(.35, .50), stagger.between(.62, .78), 1, stagger.between(.64, .79)];
        this.growth = Array.from({ length: count }, (_, i) => growth?.[i] ?? start[i] ?? .33);
        this.crops = this.growth.map((_, i) => {
            const c = crops?.[i];
            return validCrop(c) ? { ...c, picked: this.growth[i] === 1 ? c.picked : 0 } : { kind: i % cultivars.length, picked: 0, round: 0 };
        });
    }
    // A seeded duration of five to eight minutes; keep the same rate across reloads.
    duration(i: number) {
        const c = this.crops[i];
        return 300 + ((this.seed + i * 57 + c.kind * 43 + c.round * 71) % 181);
    }
    grow(seconds: number, rain = 0) {
        const dt = Math.min(seconds, this.previewSeconds);
        this.previewSeconds -= dt;
        for (let i = 0; i < this.growth.length; i++) {
            if (this.ready(i))
                continue;
            this.growth[i] = Math.min(1, this.growth[i] + dt / 9 + (seconds - dt) * (1 + .25 * rain) / this.duration(i));
        }
    }
    ready(i: number) {
        return this.growth[i] >= 1;
    }
    tile(i: number, slot: number): string | undefined {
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
    pick(i: number, position?: readonly [number, number]): Snack | undefined {
        if (!this.ready(i))
            return;
        const c = this.crops[i];
        const snack: Snack = { tree: i, slot: c.picked++, kind: c.kind };
        if (position) {
            const [dx,dy] = branches[snack.slot];
            snack.origin = {x: position[0]+dx, y: position[1]+dy};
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
