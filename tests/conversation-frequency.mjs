// Count the conversations a viewer sees, including their duration and subjects.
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
const results = { hours: hours * seeds.length, counts: [], chats: 0, visibleSeconds: 0, repeats: 0, topics: {}, pairs: {} };
for (const seed of seeds) {
    const w = create(seed);
    let last, chatting = false, previous, count = 0;
    for (let frame = 0; frame < hours * 3600 / STEP; frame++) {
        w.step(STEP, (frame + 1) * STEP * 1000);
        const scene = w.cozy.scene;
        if (scene !== last && scene?.cue >= 0 && scene.id.startsWith('P-') && scene.players.length > 1) {
            results.pairs[scene.id] = (results.pairs[scene.id] ?? 0) + 1;
            last = scene;
        }
        const a = w.residents.find(p => p.state === 'social' && p.uid < p.partner &&
            w.residents.some(q => q.uid === p.partner && q.state === 'social' && q.partner === p.uid));
        if (a) {
            results.visibleSeconds += STEP;
            if (!chatting) {
                count++;
                if (a.topic === previous) results.repeats++;
                previous = a.topic;
                results.topics[a.topic] = (results.topics[a.topic] ?? 0) + 1;
            }
        }
        chatting = Boolean(a);
    }
    results.counts.push(count);
    results.chats += count;
}
console.log(JSON.stringify(results, null, 2));
