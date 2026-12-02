export const EFFECT_LIMIT = 72;
export class Effects {
    items = [];
    add(kind, p, life, scale = 1, phase = 0) {
        if (this.items.length >= EFFECT_LIMIT)
            return;
        this.items.push({ kind, x: p.x, y: p.y, age: 0, life, scale, phase });
    }
    step(dt) {
        for (let i = this.items.length - 1; i >= 0; i--) {
            this.items[i].age += dt;
            if (this.items[i].age >= this.items[i].life)
                this.items.splice(i, 1);
        }
    }
}
const occasions = [
    { id: 'petals', when: (h, w) => h > 6 && h < 20 && ['breeze', 'clear', 'partly-cloudy'].includes(w), weight: 3 },
    { id: 'fireflies', when: (h, w) => (h > 18.5 || h < 5.4) && w !== 'rain', weight: 4 },
    { id: 'meteor', when: (h, w) => (h > 20 || h < 5) && ['clear', 'breeze', 'partly-cloudy'].includes(w), weight: .65 },
    { id: 'flock', when: (_h, w) => !['rain', 'mist'].includes(w), weight: 2 },
    { id: 'leap', when: (_h, w) => w !== 'mist', weight: 2 }, { id: 'pair', when: () => true, weight: 2 }
];
export function occasion(rng, hour, w) {
    return rng.weighted(occasions.filter(e => e.when(hour, w)), e => e.weight)?.id;
}
