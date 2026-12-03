import { periodWeight, weatherWeight } from './environment.js';
export const RATES = { common: 65, uncommon: 25, rare: 8, 'very-rare': 1.8, exceptional: .2 };
export function rarityRates(raw) {
    const rates = { ...RATES };
    if (!raw || typeof raw !== 'object')
        return rates;
    for (const key of Object.keys(rates)) {
        const value = raw[key];
        if (typeof value === 'number' && Number.isFinite(value) && value >= 0)
            rates[key] = value;
    }
    return rates;
}
export function fits(s, lane) {
    return lane === 'air' ? s.abilities.includes('fly') : lane === 'water' ? s.abilities.includes('swim') : s.abilities.includes('walk');
}
export class Spawner {
    species;
    rates;
    recent = [];
    last = new Map();
    constructor(species, rates = RATES) {
        this.species = species;
        this.rates = rates;
    }
    record(s, t) {
        this.last.set(s.id, t);
        this.recent.push(s.id);
        if (this.recent.length > 14)
            this.recent.shift();
    }
    pick(rng, lane, hour, w, time, active, habitat, bias) {
        const eligible = this.species.filter(s => s.special !== 'mythic' && s.appearance !== 'extraordinary' && fits(s, lane) && (!habitat || s.habitats.includes(habitat)) && periodWeight(s.period, hour) > 0 && time - (this.last.get(s.id) ?? -Infinity) >= s.cooldown);
        const groups = new Map();
        for (const s of eligible) {
            const group = groups.get(s.rarity) ?? [];
            group.push(s);
            groups.set(s.rarity, group);
        }
        const tier = rng.weighted([...groups.keys()], r => this.rates[r]);
        if (!tier)
            return;
        return rng.weighted(groups.get(tier), s => {
            const seen = this.recent.lastIndexOf(s.id);
            const diversity = seen < 0 ? 1 : Math.max(.09, (this.recent.length - seen) / 15);
            const copies = active.filter(a => a.species.id === s.id).length;
            const neighbors = active.some(a => a.lane === lane && a.species.special === s.special);
            return (bias?.(s) ?? 1) * periodWeight(s.period, hour) * weatherWeight(s.weather, w) * diversity / (1 + copies * 5) * (neighbors ? 1 + .2 * s.social : 1);
        });
    }
}
