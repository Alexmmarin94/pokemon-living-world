import { blossom, hollows, lake, meadow, shore } from './cozy-sites.js';
import type { Resident } from './behaviour.js';
import type { Beat } from './signatures.js';
import { distance, type Point } from './types.js';
import type { World } from './world.js';

type Site = 'bank' | 'broad' | 'cascade' | 'current' | 'deep' | 'dock' | 'flower' | 'inlet' | 'leaf' | 'meadow' | 'mud' | 'orchard' | 'path' | 'root' | 'shade' | 'stone';
type Habit = 'bask' | 'breeze' | 'call' | 'cheer' | 'circle' | 'current' | 'dance' | 'dash' | 'dive' | 'dream' | 'drift' | 'echo' | 'flash' | 'follow' | 'forage' | 'glide' | 'guard' | 'inspect' | 'nibble' | 'pause' | 'peek' | 'perch' | 'pollinate' | 'push' | 'rally' | 'rest' | 'ripple' | 'settle' | 'shelter' | 'skim' | 'sleep' | 'track' | 'zigzag';

export const dailyHabits: Readonly<Record<number, readonly [Site, Habit]>> = {
    1: ['meadow', 'settle'], // Bulbasaur
    4: ['shade', 'shelter'], // Charmander
    10: ['leaf', 'nibble'], // Caterpie
    25: ['orchard', 'forage'], // Pikachu
    35: ['bank', 'dance'], // Clefairy
    37: ['shade', 'settle'], // Vulpix
    39: ['meadow', 'call'], // Jigglypuff
    43: ['flower', 'shelter'], // Oddish
    58: ['path', 'track'], // Growlithe
    133: ['shade', 'settle'], // Eevee
    135: ['path', 'dash'], // Jolteon
    136: ['shade', 'shelter'], // Flareon
    152: ['meadow', 'breeze'], // Chikorita
    155: ['root', 'peek'], // Cyndaquil
    161: ['path', 'guard'], // Sentret
    172: ['orchard', 'flash'], // Pichu
    175: ['meadow', 'circle'], // Togepi
    179: ['meadow', 'flash'], // Mareep
    196: ['shade', 'shelter'], // Espeon
    197: ['bank', 'flash'], // Umbreon
    252: ['root', 'inspect'], // Treecko
    255: ['shade', 'follow'], // Torchic
    261: ['path', 'follow'], // Poochyena
    263: ['orchard', 'zigzag'], // Zigzagoon
    265: ['leaf', 'settle'], // Wurmple
    273: ['root', 'peek'], // Seedot
    280: ['meadow', 'follow'], // Ralts
    285: ['mud', 'settle'], // Shroomish
    287: ['shade', 'sleep'], // Slakoth
    300: ['leaf', 'circle'], // Skitty
    311: ['meadow', 'cheer'], // Plusle
    312: ['path', 'cheer'], // Minun
    387: ['mud', 'bask'], // Turtwig
    390: ['meadow', 'rest'], // Chimchar
    399: ['bank', 'push'], // Bidoof
    403: ['path', 'dash'], // Shinx
    406: ['flower', 'guard'], // Budew
    417: ['orchard', 'forage'], // Pachirisu
    427: ['path', 'pause'], // Buneary
    446: ['orchard', 'forage'], // Munchlax
    470: ['meadow', 'bask'], // Leafeon
    471: ['shade', 'settle'], // Glaceon
    506: ['path', 'track'], // Lillipup
    509: ['stone', 'circle'], // Purrloin
    517: ['shade', 'dream'], // Munna
    540: ['leaf', 'nibble'], // Sewaddle
    543: ['path', 'guard'], // Venipede
    546: ['meadow', 'breeze'], // Cottonee
    548: ['flower', 'bask'], // Petilil
    557: ['stone', 'inspect'], // Dwebble
    585: ['flower', 'track'], // Deerling
    590: ['mud', 'peek'], // Foongus
    595: ['root', 'follow'], // Joltik
    610: ['orchard', 'forage'], // Axew
    650: ['orchard', 'forage'], // Chespin
    653: ['root', 'inspect'], // Fennekin
    659: ['root', 'push'], // Bunnelby
    664: ['leaf', 'peek'], // Scatterbug
    672: ['meadow', 'bask'], // Skiddo
    674: ['leaf', 'inspect'], // Pancham
    677: ['leaf', 'guard'], // Espurr
    700: ['shade', 'follow'], // Sylveon
    736: ['root', 'inspect'], // Grubbin
    744: ['path', 'track'], // Rockruff
    753: ['meadow', 'bask'], // Fomantis
    755: ['shade', 'flash'], // Morelull
    827: ['orchard', 'forage'], // Nickit
    831: ['meadow', 'circle'], // Wooloo
    840: ['orchard', 'peek'], // Applin
    7: ['bank', 'peek'], // Squirtle
    54: ['bank', 'guard'], // Psyduck
    60: ['bank', 'pause'], // Poliwag
    79: ['inlet', 'pause'], // Slowpoke
    86: ['broad', 'circle'], // Seel
    134: ['inlet', 'dive'], // Vaporeon
    158: ['bank', 'inspect'], // Totodile
    183: ['inlet', 'drift'], // Marill
    186: ['bank', 'call'], // Politoed
    194: ['inlet', 'settle'], // Wooper
    258: ['mud', 'guard'], // Mudkip
    270: ['inlet', 'drift'], // Lotad
    271: ['inlet', 'peek'], // Lombre
    272: ['bank', 'call'], // Ludicolo
    341: ['stone', 'push'], // Corphish
    363: ['bank', 'cheer'], // Spheal
    393: ['bank', 'dash'], // Piplup
    400: ['bank', 'push'], // Bibarel
    501: ['stone', 'inspect'], // Oshawott
    580: ['inlet', 'nibble'], // Ducklett
    656: ['bank', 'ripple'], // Froakie
    704: ['mud', 'shelter'], // Goomy
    751: ['inlet', 'rally'], // Dewpider
    767: ['bank', 'peek'], // Wimpod
    90: ['inlet', 'settle'], // Shellder
    116: ['inlet', 'zigzag'], // Horsea
    118: ['current', 'current'], // Goldeen
    120: ['broad', 'flash'], // Staryu
    129: ['current', 'current'], // Magikarp
    131: ['broad', 'call'], // Lapras
    147: ['cascade', 'dive'], // Dratini
    170: ['deep', 'flash'], // Chinchou
    171: ['deep', 'flash'], // Lanturn
    223: ['broad', 'follow'], // Remoraid
    226: ['broad', 'circle'], // Mantine
    370: ['inlet', 'rally'], // Luvdisc
    456: ['deep', 'flash'], // Finneon
    458: ['broad', 'follow'], // Mantyke
    535: ['inlet', 'ripple'], // Tympole
    550: ['current', 'dash'], // Basculin
    692: ['bank', 'ripple'], // Clauncher
    746: ['broad', 'rally'], // Wishiwashi
    846: ['current', 'dash'], // Arrokuda
    12: ['flower', 'pollinate'], // Butterfree
    16: ['root', 'perch'], // Pidgey
    163: ['root', 'call'], // Hoothoot
    165: ['meadow', 'pause'], // Ledyba
    176: ['meadow', 'circle'], // Togetic
    187: ['meadow', 'breeze'], // Hoppip
    189: ['meadow', 'breeze'], // Jumpluff
    193: ['broad', 'skim'], // Yanma
    198: ['stone', 'perch'], // Murkrow
    267: ['flower', 'pollinate'], // Beautifly
    269: ['dock', 'circle'], // Dustox
    276: ['path', 'call'], // Taillow
    278: ['broad', 'breeze'], // Wingull
    279: ['broad', 'skim'], // Pelipper
    313: ['deep', 'flash'], // Volbeat
    314: ['deep', 'circle'], // Illumise
    333: ['bank', 'perch'], // Swablu
    334: ['meadow', 'glide'], // Altaria
    396: ['path', 'follow'], // Starly
    415: ['flower', 'pollinate'], // Combee
    468: ['meadow', 'glide'], // Togekiss
    519: ['path', 'perch'], // Pidove
    527: ['root', 'circle'], // Woobat
    661: ['root', 'call'], // Fletchling
    666: ['flower', 'pollinate'], // Vivillon
    669: ['flower', 'pause'], // Flabébé
    714: ['orchard', 'echo'], // Noibat
    722: ['root', 'perch'], // Rowlet
    742: ['flower', 'pollinate'], // Cutiefly
    821: ['root', 'guard'], // Rookidee
};

export function habitSite(w: World, a: Resident): Point {
    const site = dailyHabits[a.species.id]?.[0];
    const nearest = (points: Point[]) => points.reduce((p, q) => distance(a, p) < distance(a, q) ? p : q);
    const dry = !w.nav.isWater(a);
    switch (site) {
        case 'orchard': return nearest(w.map.berries.map(([x, y]) => ({x: x + 7, y: y + 11})));
        case 'root': case 'shade': case 'leaf': {
            const h = nearest(hollows);
            return {x: h.x + (site === 'shade' ? 10 : 18), y: h.y + (site === 'leaf' ? 13 : 7)};
        }
        case 'flower': {
            const beds = w.map.flowers.flatMap(([x,y], i) => blossom(w,i) === 'open' ? [{x: x + 3,y: y + 6}] : []);
            if (!beds.length) return a;
            if (a.species.id === 585) {
                const index = ['spring','summer','autumn','winter'].indexOf(w.env.season.blend.from);
                return beds[Math.max(0, index) * 7 % beds.length];
            }
            return nearest(beds);
        }
        case 'stone': return dry ? {x: 306, y: 170} : {x: 347, y: 173};
        case 'path': return nearest([{x: 243, y: 151}, {x: 224, y: 215}, {x: 190, y: 115}]);
        case 'bank': case 'dock': return dry ? shore : {x: 348,y: 161};
        case 'mud': case 'inlet': return dry ? {x: 313, y: 183} : {x: 352,y: 177};
        case 'broad': return lake;
        case 'deep': return {x: 403,y: 143};
        case 'cascade': return {x: 399,y: 116};
        case 'current': return {x: 394,y: Math.min(196, w.nav.lakeSouthLimit - 14)};
        default: return meadow;
    }
}

export function habitBeats(w: World, a: Resident): Beat[] {
    const habit = dailyHabits[a.species.id]?.[1], wet = !a.flight && w.nav.isWater(a);
    const pause: Beat = {at: 8, cue: wet ? 'surface' : 'rest'};
    const walk = (at: number, motion: Beat['motion'], pace: number): Beat => ({at, cue: 'step', motion, pace});
    switch (habit) {
        case 'guard': case 'track': return [{at: 0, face: 'left', cue: 'look'}, walk(2,'side',.83), {at: 6, face: 'right', cue: 'look'}, pause];
        case 'dive': return [{at: 0, cue: 'surface'}, {at: 2, cue: 'dip', effect: 'ripple'}, {at: 6, cue:'surface'}, walk(9,'turn',.7)];
        case 'rest': case 'bask': case 'settle': case 'sleep': case 'shelter':
            return [{at: 0,cue: 'look',face: 'right'}, {at: 3,cue: habit === 'sleep' || habit === 'bask' ? 'sleep' : 'rest'}, {at: 11,cue: 'rest'}];
        case 'nibble': case 'inspect': case 'push':
            return [{at: 0,cue: 'object'}, walk(2,'touch',.65), {at: 4,cue: 'object'}, walk(7,habit === 'push' ? 'touch' : 'side',.70), {at: 10,cue: 'rest'}];
        case 'rally': case 'follow': return [walk(0,'near',.7), {at: 3, face:'partner'}, walk(5,'trail',.83), pause];
        case 'cheer': case 'peek': return [{at: 0, cue: 'look'}, walk(2,'back',.75), {at: 5, cue: 'look', face:'partner'}, pause];
        case 'dash': return [walk(0,'cross',1.22), {at: 3, cue:'look'}, pause];
        case 'flash': return [{at: 0,cue: 'look'}, {at: 2,effect: [135,172,179,403].includes(a.species.id) ? 'spark' : 'glow'}, pause];
        case 'current': return [walk(0,'current',1), {at: 4,cue:'surface'}, walk(7,'eddy',.43), {at: 11,cue:'surface'}];
        case 'drift': case 'glide': case 'breeze': case 'skim': return [walk(0,'veer',.62), walk(4,'turn',.66), pause];
        case 'circle': case 'zigzag': return [walk(0,'side',.87), walk(3,'turn',.84), walk(7,'spread',.66), {at:11,cue:'rest'}];
        case 'ripple': return [{at: 0,effect:'ripple'}, {at: 3,effect:'ripple'}, walk(6,'side',.76), pause];
        case 'call': return [{at: 0,effect:'note'}, {at: 3,effect:'note'}, pause];
        case 'dream': return [walk(0,'near',.55), {at: 4,cue: 'rest',effect:'dream'}, pause];
        case 'echo': return [walk(0,'veer',.8), {at: 1.4,effect:'sonar'}, walk(3,'turn',.8)];
        case 'perch': case 'pollinate': return [walk(0,'near',.6), {at: 2,cue: 'look'}, walk(4,'veer',.65)];
        case 'dance': return [{at: 0,cue:'look'}, {at: 3,cue: w.env.fullMoon ? 'dance' : 'rest'}, pause];
        case 'forage': return [{at: 0, cue:'look'}, {at: 5, cue:'rest'}];
        default: return [{at: 0,cue:'look'}, walk(3,'side',.6), pause];
    }
}
