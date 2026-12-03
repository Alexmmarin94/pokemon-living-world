import type { Lane, Rarity, Species, Weather } from './types.js';
import { periodWeight, weatherWeight } from './environment.js';
import { Random } from './random.js';
export const RATES: Record<Rarity, number> = { common: 65, uncommon: 25, rare: 8, 'very-rare': 1.8, exceptional: .2 };
export function rarityRates(raw: unknown): Record<Rarity, number> {
    const rates = { ...RATES };
    if (!raw || typeof raw !== 'object')
        return rates;
    for (const key of Object.keys(rates) as Rarity[]) {
        const value = (raw as Record<string, unknown>)[key];
        if (typeof value === 'number' && Number.isFinite(value) && value >= 0)
            rates[key] = value;
    }
    return rates;
}
export function fits(s: Species, lane: Lane) {
    return lane === 'air' ? s.abilities.includes('fly') : lane === 'water' ? s.abilities.includes('swim') : s.abilities.includes('walk');
}
export type Population = {
    species: Species;
    lane: Lane;
};
export class Spawner {
    readonly recent: number[] = [];
    readonly last = new Map<number, number>();
    constructor(readonly species: Species[], readonly rates: Record<Rarity, number> = RATES) {
    }
    record(s: Species, t: number) {
        this.last.set(s.id, t);
        this.recent.push(s.id);
        if (this.recent.length > 14)
            this.recent.shift();
    }
    pick(rng: Random, lane: Lane, hour: number, w: Weather, time: number, active: Population[], habitat?: string, bias?: (s: Species) => number): Species | undefined {
        const eligible = this.species.filter(s => s.special !== 'mythic' && s.appearance !== 'extraordinary' && fits(s, lane) && (!habitat || s.habitats.includes(habitat)) && periodWeight(s.period, hour) > 0 && time - (this.last.get(s.id) ?? -Infinity) >= s.cooldown);
        const groups = new Map<Rarity, Species[]>();
        for (const s of eligible) {
            const group = groups.get(s.rarity) ?? [];
            group.push(s);
            groups.set(s.rarity, group);
        }
        const tier = rng.weighted([...groups.keys()], r => this.rates[r]);
        if (!tier)
            return;
        return rng.weighted(groups.get(tier)!, s => {
            const seen = this.recent.lastIndexOf(s.id);
            const diversity = seen < 0 ? 1 : Math.max(.09, (this.recent.length - seen) / 15);
            const copies = active.filter(a => a.species.id === s.id).length;
            const neighbors = active.some(a => a.lane === lane && a.species.special === s.special);
            return (bias?.(s) ?? 1) * periodWeight(s.period, hour) * weatherWeight(s.weather, w) * diversity / (1 + copies * 5) * (neighbors ? 1 + .2 * s.social : 1);
        });
    }
}
