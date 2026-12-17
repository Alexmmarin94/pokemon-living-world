import { periodWeight, weatherWeight } from './environment.js';
export const RATES = { common: 65, uncommon: 25, rare: 8, 'very-rare': 1.8, exceptional: .2 };
// National Pokédex numbers, including secondary types. A Grass-type swimmer
// such as Lotad stays in the clearing but never joins the puddle game.
export const grassTypes = new Set([1, 43, 152, 187, 189, 252, 270, 271, 272, 273, 285, 387, 406, 470,
    540, 546, 548, 585, 590, 650, 672, 722, 753, 755, 840]);
const iceTypes = new Set([131, 144, 363, 471]);
export const rainFriendly = (s) => s.abilities.includes('swim') || grassTypes.has(s.id);
export const puddlePlayer = (s) => s.abilities.includes('swim') && s.abilities.includes('walk') && !grassTypes.has(s.id);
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
    previous = {};
    last = new Map();
    constructor(species, rates = RATES) {
        this.species = species;
        this.rates = rates;
    }
    record(s, t, lane) {
        if (lane)
            this.previous[lane] = s.id;
        this.last.set(s.id, t);
        this.recent.push(s.id);
        if (this.recent.length > 14)
            this.recent.shift();
    }
    pick(rng, lane, hour, w, time, active, habitat, bias, conditions = {}) {
        const wet = lane === 'land' && conditions.showers;
        const pool = this.species.filter(s => s.special !== 'mythic' && s.appearance !== 'extraordinary' &&
            fits(s, lane) && (wet ? (conditions.replacement ? puddlePlayer(s) : rainFriendly(s)) :
            !habitat || s.habitats.includes(habitat)) && periodWeight(s.period, hour) > 0 &&
            time - (this.last.get(s.id) ?? -Infinity) >= s.cooldown && this.rates[s.rarity] > 0);
        const fresh = pool.filter(s => s.id !== this.previous[lane] && !active.some(a => a.species.id === s.id));
        const eligible = fresh.length ? fresh : pool.filter(s => s.id !== this.previous[lane]);
        if (!eligible.length)
            return;
        const groups = new Map();
        for (const s of eligible) {
            const group = groups.get(s.rarity) ?? [];
            group.push(s);
            groups.set(s.rarity, group);
        }
        const weight = (s) => {
            const seen = this.recent.lastIndexOf(s.id);
            const diversity = seen < 0 ? 1 : Math.max(.09, (this.recent.length - seen) / 15);
            const copies = active.filter(a => a.species.id === s.id).length;
            const neighbors = active.some(a => a.lane === lane && a.species.special === s.special);
            return (bias?.(s) ?? 1) * periodWeight(s.period, hour) * weatherWeight(s.weather, w) * diversity / (1 + copies * 5) * (neighbors ? 1 + .2 * s.social : 1);
        };
        // Work from the actual two-stage probability. Scaling only inside a
        // rarity tier would do nothing for an Ice type alone in its tier.
        if (conditions.snow && eligible.some(s => iceTypes.has(s.id))) {
            const odds = new Map();
            let ice = 0, total = 0;
            for (const [tier, group] of groups) {
                const weights = group.map(weight);
                const sum = weights.reduce((n, value) => n + value, 0);
                if (!sum)
                    continue;
                group.forEach((s, i) => {
                    const value = this.rates[tier] * weights[i] / sum;
                    odds.set(s, value);
                    total += value;
                    if (iceTypes.has(s.id))
                        ice += value;
                });
            }
            const target = Math.min(total, ice * (1 + .5 * conditions.snow));
            const other = total > ice ? (total - target) / (total - ice) : 0;
            return rng.weighted(eligible, s => (odds.get(s) ?? 0) *
                (iceTypes.has(s.id) && ice ? target / ice : other));
        }
        const tier = rng.weighted([...groups.keys()], r => this.rates[r]);
        if (tier)
            return rng.weighted(groups.get(tier), weight);
    }
}
