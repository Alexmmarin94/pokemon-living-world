import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(process.argv[2] ?? '.');
const hours = Number(process.argv[3] ?? 8);
if (!Number.isInteger(hours) || hours < 1 || hours > 100) throw Error('Provide one to 100 active hours per seed.');
const load = name => import(pathToFileURL(resolve(root, 'dist/modules', name + '.js')));
const [{ World, STEP }, { settings }, signatures, phases] = await Promise.all([
    load('world'), load('settings'), load('signatures').catch(() => undefined),
    load('signature-phases').catch(() => undefined)
]);
const read = p => JSON.parse(fs.readFileSync(resolve(root, 'dist', p)));
const map = read('art/map.json'), species = read('art/species.json');
const gestureManifest = signatures ? read('local-assets/residents/gestures.json') : {};
const ordinary = species.filter(s => s.appearance !== 'extraordinary');
const seeds = { 'ultra-chill': [4100, 5200, 321], natural: [4101, 5200, 6954, 321, 42, 777], lively: [4102, 5200, 321] };
const blocked = new Set(['arrive', 'depart', 'hide', 'eat', 'approach', 'social', 'leap', 'submerge']);
const quantile = (data, p) => data.slice().sort((a, b) => a - b)[Math.floor((data.length - 1) * p)] ?? null;
const increment = (record, key) => { record[key] = (record[key] ?? 0) + 1; };
const stats = gaps => ({ median: quantile(gaps, .5), p90: quantile(gaps, .90) });
const rows = [];
for (const [preset, samples] of Object.entries(seeds)) {
    for (const seed of samples) {
        const w = new World(map, species, settings({ preset, seed }), 0, new Set(species.map(s => s.id)));
        const completed = {}, scenes = {}, poses = {}, opportunities = {}, partnerOpportunities = {};
        const microGaps = [], sceneGaps = [];
        const seen = new Set(), seenPoses = new Map(), sceneWindows = new Set(), microWindows = new Set();
        let phase = null, lastMicro, lastScene, soloSeconds = 0, pairSeconds = 0, calmSeconds = 0;
        const add = w.cozy.completed.add.bind(w.cozy.completed);
        w.cozy.completed.add = id => {
            increment(completed, id);
            if (/^S\d{4}$/.test(id)) {
                if (lastMicro !== undefined) microGaps.push(w.time - lastMicro);
                lastMicro = w.time;
                microWindows.add(Math.floor(w.time / 600));
            }
            return add(id);
        };
        for (let frame = 0; frame < hours * 3600 / STEP; frame++) {
            w.step(STEP, (frame + 1) * STEP * 1000);
            const scene = w.cozy.scene;
            if (scene !== phase && scene?.cue >= 0) {
                phase = scene;
                increment(scenes, scene.id);
                if (lastScene !== undefined) sceneGaps.push(w.time - lastScene);
                lastScene = w.time;
                sceneWindows.add(Math.floor(w.time / 600));
            }
            if (frame % (1 / STEP)) continue;
            const visible = w.residents.filter(a => a.x > 14 && a.x < 498 && a.y >= 17 && a.y <= 284 &&
                a.depth < .56 && (a.flight ? a.visitLeft - a.age : a.visitLeft) > 4);
            for (const a of visible) {
                seen.add(a.species.id);
                if (a.gesture && a.gesture.started !== seenPoses.get(a.uid) &&
                    gestureManifest[a.species.id]?.[a.gesture.key]?.directions.includes(a.dir)) {
                    seenPoses.set(a.uid, a.gesture.started);
                    increment(poses, a.species.id + '/' + a.gesture.key);
                }
            }
            for (const uid of seenPoses.keys()) if (!w.residents.some(a => a.uid === uid)) seenPoses.delete(uid);
            const available = visible.filter(a => !blocked.has(a.state) && !w.cozy.owns(a) &&
                (a.flight || a.visitLeft > 21) && a.berry === undefined);
            if (available.length) soloSeconds++;
            if (available.some(a => available.some(b => a !== b && Math.hypot(a.x - b.x, a.y - b.y) <= 81))) pairSeconds++;
            if (!w.cozy.busy && !w.cozy.solos.size && !visible.some(a => a.gesture)) calmSeconds++;
            if (signatures && phases) {
                const leads = new Set(), pairs = new Set();
                for (const a of available) for (const id of signatures.leadMoments.get(a.species.id) ?? []) {
                    if (!phases.fits(w, id, a) || (!a.flight && a.path.length)) continue;
                    if (id === 'P-01' && !w.cozy.gifts.some(g => !g.owner) &&
                        !map.berries.some(([x, y], i) => w.env.orchard.ready(i) && Math.hypot(a.x - x, a.y - y) < 135)) continue;
                    leads.add(id);
                    if (available.some(b => b !== a && signatures.moments[id].partners?.includes(b.species.id) &&
                        Math.hypot(a.x - b.x, a.y - b.y) < (a.flight || b.flight ? 115 : 81))) pairs.add(id);
                }
                for (const id of leads) increment(opportunities, id);
                for (const id of pairs) increment(partnerOpportunities, id);
            }
        }
        const byId = list => Object.fromEntries(Object.entries(list).sort());
        const row = { preset, seed, hours, soloSeconds, pairSeconds, calmSeconds, speciesSeen: seen.size,
            microGaps: stats(microGaps), sceneGaps: stats(sceneGaps), microWindows: microWindows.size,
            sceneWindows: sceneWindows.size, poses: byId(poses), sceneStarts: byId(scenes),
            completed: byId(completed), opportunities: byId(opportunities), partnerOpportunities: byId(partnerOpportunities),
            visits: w.spawnCount, ordinaryConversations: w.meetings };
        rows.push(row);
        console.error(preset, seed, 'micro median', row.microGaps.median, 'scene median', row.sceneGaps.median);
    }
}
console.log(JSON.stringify({ hoursPerSeed: hours, ordinary: ordinary.length, rows }, null, 2));
