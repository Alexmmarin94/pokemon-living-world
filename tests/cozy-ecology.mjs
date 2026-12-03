// Isolate the optional species weights and visit length bonuses while retaining
// the same roster, ordinary lane limits, scene rules and seeds.
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { residenceBonus } from '../dist/modules/cozy-profiles.js';
const at = p => JSON.parse(fs.readFileSync(new URL('../dist/' + p, import.meta.url)));
const map = at('art/map.json'), species = at('art/species.json'), shinies = new Set(species.map(s => s.id));
const rows = [];
for (const [label, hour, season, ids] of [
    ['Clear night', 22, 'summer', [197, 170, 171, 120, 313, 314]],
    ['Wet dusk', 18.5, 'summer', [270, 271, 272, 186]],
    ['Winter daylight', 13, 'winter', [86, 363, 471]]
]) {
    const totals = { control: {}, current: {} };
    for (const [variant, boost] of [['control', false], ['current', true]]) {
        const out = totals[variant];
        const stamp = 1796299200000;
        for (const seed of [5200, 6954, 5849, 5042, 6940, 7178]) {
            const w = new World(map, species, settings({ seed, time: 'fixed', hour, weather: label === 'Wet dusk' ? 'drizzle' : 'clear' }),
                stamp, shinies);
            w.residents.length = 0;
            w.spawner.last.clear();
            w.spawner.recent.length = 0;
            w.env.season.preview = season;
            if (!boost) {
                const pick = w.spawner.pick.bind(w.spawner);
                w.spawner.pick = (...args) => pick(...args.slice(0, 7));
                const spawn = w.spawn.bind(w);
                w.spawn = (...args) => {
                    const a = spawn(...args);
                    if (a && !a.flight) a.visitLeft /= residenceBonus(a.species.id);
                    return a;
                };
            }
            const counted = new Set();
            for (let t = 0; t < 3600 * 4; t += STEP) {
                w.step(STEP, stamp + t * 1000);
                if (t % 1) continue;
                for (const a of w.residents) {
                    const id = a.species.id;
                    if (!ids.includes(id)) continue;
                    const row = out[id] ??= { arrivals: 0, visibleSeconds: 0 };
                    if (!counted.has(a.uid)) {
                        row.arrivals++;
                        counted.add(a.uid);
                    }
                    if (a.x > 0 && a.x < 512 && a.y - a.altitude >= 0 && a.y <= 300 &&
                        a.depth < .86 && a.state !== 'hide' && (a.shelterAlpha ?? 1) > .3) row.visibleSeconds++;
                }
            }
        }
    }
    rows.push({ label, totals });
}
console.log(JSON.stringify(rows, null, 2));
