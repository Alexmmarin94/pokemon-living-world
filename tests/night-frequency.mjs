// Observe ordinary air traffic and on-screen scenes, without invitations or time overrides.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? '.', 'dist');
const hours = Number(process.argv[3] ?? 4);
if (!Number.isInteger(hours) || hours < 1 || hours > 100) throw Error('Expected 1 to 100 hours per seed.');
const load = name => import(pathToFileURL(resolve(root, 'modules', name + '.js')));
const [{ World, STEP }, { settings }] = await Promise.all([load('world'), load('settings')]);
const read = file => JSON.parse(readFileSync(resolve(root, 'art', file + '.json')));
const map = read('map'), species = read('species');
const create = seed => new World(map, species, settings({ preset: 'natural', seed }), 0, new Set(species.map(s => s.id)));
const seeds = [4101, 5200, 6954, 321, 42, 777];
const results = {
    hours: hours * seeds.length, flights: 0, eligible: 0, perched: 0, branchSeconds: 0,
    together: 0, namedPairs: {}, scenes: 0, soloAndPair: {}, insects: 0,
    sentret: { starts: 0, east: 0 }, naturalSentret: { starts: 0, east: 0 }
};
for (const seed of seeds) {
    const w = create(seed);
    const flights = new Set(), perched = new Set();
    const add = w.cozy.completed.add.bind(w.cozy.completed);
    w.cozy.completed.add = id => {
        if (id.startsWith('P-')) results.soloAndPair[id] = (results.soloAndPair[id] ?? 0) + 1;
        return add(id);
    };
    let last;
    for (let frame = 0; frame < hours * 3600 / STEP; frame++) {
        w.step(STEP, (frame + 1) * STEP * 1000);
        const scene = w.cozy.scene;
        if (scene !== last && scene?.cue >= 0) {
            results.scenes++;
            if (scene.players.length > 1) results.together++;
            if (scene.id.startsWith('P-')) results.namedPairs[scene.id] = (results.namedPairs[scene.id] ?? 0) + 1;
            last = scene;
        }
        for (const a of w.residents) {
            if (!a.flight || a.flight.mythical || a.species.appearance === 'extraordinary') continue;
            if (!flights.has(a.uid)) {
                results.flights++;
                if ([313,314].includes(a.species.id)) results.insects++;
                if (a.species.abilities.includes('perch')) results.eligible++;
                flights.add(a.uid);
            }
            if (a.state === 'perch' && !a.flight.hover) {
                results.branchSeconds += STEP;
                if (!perched.has(a.uid)) results.perched++;
                perched.add(a.uid);
            }
        }
    }
}
// Compare true initial populations and a separate controlled placement.
for (let seed = 1; seed <= 6000; seed++) {
    const w = create(seed);
    for (const a of w.residents) if (a.species.id === 161) {
        results.naturalSentret.starts++;
        if (w.nav.eastBank(a)) results.naturalSentret.east++;
    }
    if (seed > 1200) continue;
    w.residents.length = 0;
    const a = w.spawn('land', true, species.find(s => s.id === 161));
    if (a) {
        results.sentret.starts++;
        if (w.nav.eastBank(a)) results.sentret.east++;
    }
}
console.log(JSON.stringify(results, null, 2));
