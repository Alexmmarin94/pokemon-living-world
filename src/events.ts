import { Random } from './random.js';
import type { Point, Weather } from './types.js';
export type EffectKind = 'admire' | 'glow' | 'snow' | 'leaf' | 'farewell' | 'ripple' | 'splash' | 'rustle' | 'heart' | 'note' | 'surprise' | 'question' | 'yawn' | 'petals' | 'fireflies' | 'meteor' | 'spark' | 'dream' | 'sonar';
export type Effect = Point & {
    kind: EffectKind;
    age: number;
    life: number;
    scale: number;
    phase: number;
};
export const EFFECT_LIMIT = 72;
export class Effects {
    items: Effect[] = [];
    add(kind: EffectKind, p: Point, life: number, scale = 1, phase = 0) {
        if (this.items.length >= EFFECT_LIMIT)
            return;
        this.items.push({ kind, x: p.x, y: p.y, age: 0, life, scale, phase });
    }
    step(dt: number) {
        for (let i = this.items.length - 1; i >= 0; i--) {
            this.items[i].age += dt;
            if (this.items[i].age >= this.items[i].life)
                this.items.splice(i, 1);
        }
    }
}
export type Occasion = 'petals' | 'fireflies' | 'meteor' | 'flock' | 'leap' | 'pair';
const occasions: {
    id: Occasion;
    when: (hour: number, w: Weather) => boolean;
    weight: number;
}[] = [
    { id: 'petals', when: (h, w) => h > 6 && h < 20 && ['breeze', 'clear', 'partly-cloudy'].includes(w), weight: 3 },
    { id: 'fireflies', when: (h, w) => (h > 18.5 || h < 5.4) && w !== 'rain', weight: 4 },
    { id: 'meteor', when: (h, w) => (h > 20 || h < 5) && ['clear', 'breeze', 'partly-cloudy'].includes(w), weight: .65 },
    { id: 'flock', when: (_h, w) => !['rain', 'mist'].includes(w), weight: 2 },
    { id: 'leap', when: (_h, w) => w !== 'mist', weight: 2 }, { id: 'pair', when: () => true, weight: 2 }
];
export function occasion(rng: Random, hour: number, w: Weather) {
    return rng.weighted(occasions.filter(e => e.when(hour, w)), e => e.weight)?.id;
}
