export class Random {
    state: number;
    constructor(seed: number) {
        this.state = seed >>> 0;
    }
    next(): number {
        this.state = (this.state + 0x6d2b79f5) >>> 0;
        let x = this.state;
        x = Math.imul(x ^ x >>> 15, x | 1);
        x ^= x + Math.imul(x ^ x >>> 7, x | 61);
        return ((x ^ x >>> 14) >>> 0) / 4294967296;
    }
    between(a: number, b: number) {
        return a + (b - a) * this.next();
    }
    int(n: number) {
        return Math.floor(this.next() * n);
    }
    pick<T>(items: readonly T[]): T {
        return items[this.int(items.length)];
    }
    wait(mean: number) {
        return -Math.log(Math.max(0.000001, 1 - this.next())) * mean;
    }
    weighted<T>(items: readonly T[], weight: (item: T) => number): T | undefined {
        const weights = items.map(x => Math.max(0, weight(x)));
        const sum = weights.reduce((a, b) => a + b, 0);
        if (!sum)
            return undefined;
        let roll = this.next() * sum;
        for (let i = 0; i < items.length; i++) {
            roll -= weights[i];
            if (roll < 0)
                return items[i];
        }
        return items[items.length - 1];
    }
}
