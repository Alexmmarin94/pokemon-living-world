import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { originalCasts } from '../dist/modules/original-casts.js';
import { dailyHabits } from '../dist/modules/daily-habits.js';
import { extraordinarySignatures, groups, identities, moments, signatureId } from '../dist/modules/signatures.js';

const root = new URL('../', import.meta.url);
const read = file => JSON.parse(fs.readFileSync(new URL(file, root)));
const species = read('public/art/species.json').sort((a,b) => a.id-b.id);
const gestures = read('public/local-assets/residents/gestures.json');
const pack = read('public/local-assets/residents/pack.json');
const base = 'https://pokemon-living-world.smokypanel7.chatgpt.site/';
const demo = key => '['+key+']('+base+'?preview=signature-pair&scene='+key+'&seed=5200'+')';
const list = (values, fn) => values.length ? values.map(fn).join(', ') : '—';
const named = ids => ids.map(id=>species.find(a=>a.id===id).name).join(', ');
const rows = [
    '# Species routines and shared scenes', '',
    'The tables describe the shipped art and simulation. The linked demonstrations arrange a cast in a separate world. The field observation report measures which scenes occurred during unattended sessions. [Field observations](LIVING_MEADOW_VALIDATION.md)', '',
    '## Resident catalog', '',
    'A species can take part as an initiator, specialist companion or incidental witness. A preferred site is a navigation goal. Occupied space, weather, the remaining visit and the available medium determine which movement is possible. The eight extraordinary visitors have their own arrival and recovery schedules.', '',
    '| Species | Preferred site and everyday action | Named scenes as initiator or neighbor | Shared groups | Optional native clips | Fallback in this medium |',
    '| --- | --- | --- | --- | --- | --- |'
];
for (const a of species) {
    const optional = Object.keys(gestures[a.id] ?? {}).sort();
    const sheet = pack[a.art];
    const valid = k => sheet?.[k] && sheet?.['shiny'+k[0].toUpperCase()+k.slice(1)];
    const p = Object.entries(moments).filter(([,v])=>[...v.leads,...v.partners].includes(a.id)).map(([k])=>k);
    const habit = dailyHabits[a.id]?.join(' · ') ?? extraordinarySignatures[a.id];
    const fallback = extraordinarySignatures[a.id] ? a.id===130 ? 'Lake emergence and retreat' : a.abilities.includes('fly') ? 'Full flight across the frame' : 'Continuous ground crossing' :
        a.abilities.includes('fly') ? 'Existing flight arc or branch pause' : a.abilities.includes('swim') ? (valid('swim') ? 'Approved swimming sheet with the normal waterline' : 'Ordinary water profile and surface spacing') +
        (a.abilities.includes('walk') ? ', dry ground turns ashore' : '') : 'Ground turn, pause and routed movement';
    rows.push('| '+signatureId(a.id)+' '+a.name+' | '+habit+' | '+list(p,demo)+' | '+list(identities[a.id]??[],demo)+' | '+list(optional,x=>'\u0060'+x+'\u0060')+' | '+fallback+' |');
}
rows.push('', '## Named moments', '',
    'Each named scene has a solo score and a response for a suitable neighbor. Any third role requires another available individual. Missing clips resolve to facing or resting. Sonar requires Noibat, the dream cloud requires Munna beside a sleeper, and terrestrial poses require dry footing or a suitable perch.', '',
    '| Live scene | Current initiators | Possible companions | Original exact cast (lead → reply) | Physical sequence visible in the clearing |',
    '| --- | --- | --- | --- | --- |');
const stories = [
    'Two cheek sparks precede a bite from a real owned berry. Pichu watches from the other side.',
    'The cheerers turn and pose in succession, then give the center back to the subject.',
    'Illumise opens the flight arc. Volbeat follows with delayed tail pulses and the flights separate.',
    'Applin waits by the orchard. A curious walker approaches or a passing Noibat sends sonar before the reveal.',
    'Foongus holds its disguise while a walker approaches, stops and backs away at the reveal.',
    'Sentret rises before its companion settles. A second Sentret can take the watch.',
    'Slowpoke waits by a ripple near the tail. A fish investigates, leaves and Slowpoke looks back.',
    'Lotad drifts a few pixels and floats. Its companion moves along the shore while the leaf stays in place.',
    'A listener turns at the first phrase, approaches the singer and settles to sleep after the second.',
    'Politoed calls from firm ground. The first Poliwag surfaces and moves in. A second can answer from farther away.',
    'Ludicolo plays two phrases. Lombre and Lotad answer in turn, or one companion takes both responses.',
    'Piplup trips, gets up and poses. Its companion waits and starts walking again before Piplup catches up.',
    'Bubble outlines align. One swimmer gives way before the other takes the open lane.',
    'Wooloo tumbles on dry ground and settles. Spheal can rise in reply, while Mareep gives the pair space.',
    'Mantine traverses wide water in two angled legs. Its escorts take adjacent lanes and change heading later.',
    'Espeon and a nearby companion take different sheltered spots. The automatic-weather demo starts before a genuine approaching shower.',
    'Swablu opens its wings on a real branch. On a flight without a perch it keeps its regular flight posture.',
    'Bidoof makes contact with the twig before each nudge. A companion can approach the same twig and move it again.',
    'A walker inspects a pebble and backs off. A second visitor approaches the abandoned spot.',
    'Vaporeon travels partly submerged and surfaces farther along. A companion follows from its own side of the water.',
    'The insect approaches the flank and waits for one pulse from a capable electric neighbor.',
    'Hoothoot gives two separated calls after an active world-hour boundary. A perched Rowlet can respond with Shake.',
    'A real recent startle opens this opportunity. The comforter approaches, then follows when the neighbor starts walking.',
    'Seedot waits at a root. A curious visitor approaches before Seedot uncurls and moves aside.',
    'Umbreon emits from the shore. Only a luminous aquatic companion returns the light. Others watch.',
    'The initiator creates a ripple from the bank. The companion answers from a second point before both settle.',
    'Oshawott inspects a fixed pebble and steps aside. A second visitor investigates the original contact point.',
    'On a clear full-moon night Clefairy dances and waits. A second Clefairy can answer while other species watch.',
    'Altaria glides through two separated phrases. Another flyer approaches laterally, follows a curve and splits off.',
    'Wishiwashi waits for its companions to converge. A shared turn is followed by a widening gap.',
    'Magikarp gains ground against the current, pauses and drifts backwards while still facing upstream.',
    'Static gathers in the fleece. A spark arcs to a neighbor and a second spark travels back.',
    'A leaf and a little pollen drift across the grass. The companion steps closer and settles.',
    'Mudkip feels an incoming ripple through its head fin and sends a wave back before moving aside.',
    'Ledyba dips towards a plant, dusts it with pollen and lifts away as the plant turns.',
    'Cottonee lets a tuft drift out. Its neighbor steps in to meet it, then Cottonee backs up as the tuft returns.',
    'The first walker leaves prints on its route. The second follows the trail to its first mark and investigates the grass.',
    'A string of bubbles arcs across the water. A swimmer dips under the last bubble and follows the sender.',
    'Glaceon cools the air. A companion approaches through the falling ice crystals. Eevee can flick its tail in reply.',
    'A warm visitor invites a neighbor closer. Small curls of heat rise between the two as they fall asleep in turn.',
    'Ducklett dives and brings back a sprig of pond moss. A companion swims over to meet it.',
    'One visitor approaches and its companion answers. The halves of a heart join and rise as both settle.',
    'A neighbor approaches. Sewaddle stitches a leaf and drapes it over the new sleeper.',
    'Finneon turns first. A second swimmer mirrors the turn, leaving two short wakes along their actual paths.',
    'Three stones lift off the ground. Eevee gives Psyduck some space, then returns as the stones settle.',
    'A ball of static-charged fur bounces to Pichu. A tiny spark sends it back.',
    'Bunnelby uncovers a little stone and steps aside. Dwebble comes over to inspect it.',
    'Two little pulses cross the water. Poliwag swims closer and sends a second pair back.',
    'A forgotten snack tumbles out of Munchlax’s fur. Eevee gets a taste before the pair settle down.',
    'A tune drifts across the pond. Remoraid answers with a shorter phrase and turns into the wake of Lapras.',
    'After dark, a red light on the water gets a golden reply. Watch the two reflections glow together.',
    'Squirtle sprinkles a nearby plant Pokémon. Drops bead on Turtwig’s earthen shell before the little shake.',
    'Vulpix steers a small wisp back and forth. A curious neighbor follows it, springs up and watches it drift away.'
];
for (const [i,[key,m]] of Object.entries(moments).entries()) {
    const original = originalCasts[key];
    const cast = original ? named(original.leads)+' → '+named(original.partners) : 'Added after v1.5';
    if (!stories[i]) throw Error('Missing description for '+key);
    rows.push('| '+demo(key)+' | '+named(m.leads)+' | '+named(m.partners)+' | '+cast+' | '+stories[i]+' |');
}
rows.push('', '## Shared group routes', '', 'A ground, water or flying visitor uses compatible base artwork when an optional gesture cannot be drawn in its current medium or direction.', '',
    '| Live group | Shared activity | Dry-land action | Water action |', '| --- | --- | --- | --- |');
for (const [key,g] of Object.entries(groups)) rows.push('| '+demo(key)+' | '+g.style+' | '+g.land+' | '+g.water+' |');
rows.push('', 'The executable catalog, scene scores, native clip manifest and extension guide describe how to add a capability. Regenerate this index with \u0060node scripts/catalog-routines.mjs\u0060 after building the modules. [Habit data](../src/daily-habits.ts) · [Scene scores](../src/signatures.ts) · [Bundled gesture manifest](../public/local-assets/residents/gestures.json) · [Extension guide](EXTENDING.md)', '');
fs.writeFileSync(fileURLToPath(new URL('docs/SPECIES_ROUTINES.md',root)),rows.join('\n'));
