import type { Action, Choreography } from './cozy-profiles.js';
import type { EffectKind } from './events.js';

export type GroupId = `G-${string}`;
export type MomentId = `P-${string}`;
export const extraordinarySignatures: Readonly<Record<number, string>> = {
    130: 'Channel refuge and staggered return', 144: 'Ice motes and a quiet witness',
    145: 'Yellow spark and a nearby response', 146: 'Warm embers and a quiet witness',
    151: 'A glance during the hover', 243: 'Yellow spark after the crossing',
    244: 'Warm embers along the path', 245: 'Blue glints and a quiet witness'
};
export const signatureId = (id: number) => 'S' + String(id).padStart(4, '0');

type Habit = { land: Action; water: Action; style: Choreography };
export const groups: Readonly<Record<GroupId, Habit>> = {
    'G-01': { land: 'twig', water: 'shoal', style: 'object' },
    'G-02': { land: 'gift', water: 'bank', style: 'gift' },
    'G-03': { land: 'watch', water: 'float', style: 'sentry' },
    'G-04': { land: 'circle', water: 'circle', style: 'greet' },
    'G-05': { land: 'sun', water: 'float', style: 'sun' },
    'G-06': { land: 'roots', water: 'wade', style: 'nap' },
    'G-07': { land: 'warm', water: 'bank', style: 'fire' },
    'G-08': { land: 'signal', water: 'bank', style: 'signals' },
    'G-09': { land: 'sing', water: 'float', style: 'lullaby' },
    'G-10': { land: 'flowers', water: 'bank', style: 'flowers' },
    'G-11': { land: 'watch', water: 'glide', style: 'air' },
    'G-12': { land: 'drift', water: 'drift', style: 'air' },
    'G-13': { land: 'watch', water: 'float', style: 'greet' },
    'G-14': { land: 'bank', water: 'glide', style: 'wake' },
    'G-15': { land: 'bank', water: 'glide', style: 'school' },
    'G-16': { land: 'bank', water: 'float', style: 'float' },
    'G-17': { land: 'bank', water: 'wade', style: 'ripples' },
    'G-18': { land: 'bank', water: 'glide', style: 'shore' },
    'G-19': { land: 'moon', water: 'signal', style: 'signals' },
    'G-20': { land: 'twig', water: 'bank', style: 'wood' },
    'G-21': { land: 'roots', water: 'float', style: 'nap' },
    'G-22': { land: 'stroll', water: 'float', style: 'affection' },
    'G-23': { land: 'warm', water: 'bank', style: 'fire' },
    'G-24': { land: 'forage', water: 'bank', style: 'gift' },
    'G-25': { land: 'hollow', water: 'bank', style: 'nap' },
    'G-26': { land: 'bank', water: 'wade', style: 'shore' },
    'G-27': { land: 'moon', water: 'float', style: 'moon' },
    'G-28': { land: 'circle', water: 'glide', style: 'object' },
    'G-29': { land: 'stroll', water: 'glide', style: 'affection' },
    'G-30': { land: 'watch', water: 'float', style: 'affection' }
};
type Identity = readonly [GroupId, ...GroupId[]];
// A creature has one signature ID and can use multiple related group patterns.
export const identities: Readonly<Partial<Record<number, Identity>>> = {
    1: ['G-05'], // Bulbasaur
    4: ['G-06', 'G-07'], // Charmander
    10: ['G-02', 'G-10'], // Caterpie
    25: ['G-02', 'G-08'], // Pikachu
    35: ['G-03', 'G-22'], // Clefairy
    37: ['G-07'], // Vulpix
    39: ['G-09'], // Jigglypuff
    43: ['G-05', 'G-06'], // Oddish
    58: ['G-04', 'G-03'], // Growlithe
    133: ['G-18'], // Eevee
    135: ['G-08'], // Jolteon
    136: ['G-07', 'G-06'], // Flareon
    152: ['G-05'], // Chikorita
    155: ['G-07', 'G-21'], // Cyndaquil
    161: ['G-03'], // Sentret
    172: ['G-08'], // Pichu
    175: ['G-22'], // Togepi
    179: ['G-08'], // Mareep
    196: ['G-06', 'G-05'], // Espeon
    197: ['G-19', 'G-18', 'G-22'], // Umbreon
    252: ['G-03'], // Treecko
    255: ['G-07'], // Torchic
    261: ['G-04'], // Poochyena
    263: ['G-01', 'G-02'], // Zigzagoon
    265: ['G-02', 'G-06'], // Wurmple
    273: ['G-01'], // Seedot
    280: ['G-22', 'G-21'], // Ralts
    285: ['G-02', 'G-06'], // Shroomish
    287: ['G-03', 'G-09'], // Slakoth
    300: ['G-01', 'G-04'], // Skitty
    311: ['G-08'], // Plusle
    312: ['G-08', 'G-06'], // Minun
    387: ['G-05', 'G-18'], // Turtwig
    390: ['G-07', 'G-03', 'G-04'], // Chimchar
    399: ['G-20', 'G-21'], // Bidoof
    403: ['G-08'], // Shinx
    406: ['G-05', 'G-10'], // Budew
    417: ['G-02', 'G-08'], // Pachirisu
    427: ['G-04', 'G-20'], // Buneary
    446: ['G-02', 'G-09'], // Munchlax
    470: ['G-05', 'G-22'], // Leafeon
    471: ['G-05', 'G-18'], // Glaceon
    506: ['G-01', 'G-03', 'G-04'], // Lillipup
    509: ['G-01', 'G-02'], // Purrloin
    517: ['G-09'], // Munna
    540: ['G-02', 'G-22'], // Sewaddle
    543: ['G-01', 'G-21'], // Venipede
    546: ['G-12', 'G-06'], // Cottonee
    548: ['G-05', 'G-02', 'G-22'], // Petilil
    557: ['G-20'], // Dwebble
    585: ['G-05', 'G-12', 'G-21'], // Deerling
    590: ['G-01', 'G-06'], // Foongus
    595: ['G-08', 'G-18'], // Joltik
    610: ['G-20', 'G-02'], // Axew
    650: ['G-02'], // Chespin
    653: ['G-07', 'G-20'], // Fennekin
    659: ['G-20', 'G-06'], // Bunnelby
    664: ['G-02', 'G-06'], // Scatterbug
    672: ['G-05', 'G-04'], // Skiddo
    674: ['G-22', 'G-04'], // Pancham
    677: ['G-01', 'G-22'], // Espurr
    700: ['G-22', 'G-21'], // Sylveon
    736: ['G-02', 'G-08'], // Grubbin
    744: ['G-04', 'G-03'], // Rockruff
    753: ['G-05'], // Fomantis
    755: ['G-09', 'G-06'], // Morelull
    827: ['G-02'], // Nickit
    831: ['G-04', 'G-03'], // Wooloo
    840: ['G-01', 'G-13'], // Applin
    7: ['G-17'], // Squirtle
    54: ['G-18', 'G-22'], // Psyduck
    60: ['G-17', 'G-18'], // Poliwag
    79: ['G-18'], // Slowpoke
    86: ['G-16', 'G-18'], // Seel
    134: ['G-16', 'G-18'], // Vaporeon
    158: ['G-17', 'G-20'], // Totodile
    183: ['G-14', 'G-16'], // Marill
    186: ['G-17', 'G-18'], // Politoed
    194: ['G-06', 'G-14', 'G-18'], // Wooper
    258: ['G-06', 'G-14', 'G-18'], // Mudkip
    270: ['G-14', 'G-18'], // Lotad
    271: ['G-17', 'G-18'], // Lombre
    272: ['G-17', 'G-22'], // Ludicolo
    341: ['G-20'], // Corphish
    363: ['G-16', 'G-04'], // Spheal
    393: ['G-16', 'G-17', 'G-22'], // Piplup
    400: ['G-20', 'G-18'], // Bibarel
    501: ['G-20'], // Oshawott
    580: ['G-16'], // Ducklett
    656: ['G-17'], // Froakie
    704: ['G-06', 'G-18'], // Goomy
    751: ['G-17', 'G-18'], // Dewpider
    767: ['G-01', 'G-20', 'G-21'], // Wimpod
    90: ['G-16', 'G-18'], // Shellder
    116: ['G-14', 'G-15'], // Horsea
    118: ['G-14', 'G-15'], // Goldeen
    120: ['G-19'], // Staryu
    129: ['G-14', 'G-15'], // Magikarp
    131: ['G-15', 'G-18'], // Lapras
    147: ['G-16', 'G-14'], // Dratini
    170: ['G-19'], // Chinchou
    171: ['G-16', 'G-19'], // Lanturn
    223: ['G-15', 'G-17'], // Remoraid
    226: ['G-15', 'G-14'], // Mantine
    370: ['G-15', 'G-22'], // Luvdisc
    456: ['G-19', 'G-15'], // Finneon
    458: ['G-14', 'G-15'], // Mantyke
    535: ['G-17', 'G-15'], // Tympole
    550: ['G-14', 'G-21'], // Basculin
    692: ['G-17'], // Clauncher
    746: ['G-15', 'G-19'], // Wishiwashi
    846: ['G-14', 'G-15'], // Arrokuda
    12: ['G-10', 'G-11'], // Butterfree
    16: ['G-11', 'G-13'], // Pidgey
    163: ['G-13'], // Hoothoot
    165: ['G-11', 'G-10'], // Ledyba
    176: ['G-22', 'G-13'], // Togetic
    187: ['G-12'], // Hoppip
    189: ['G-12', 'G-11'], // Jumpluff
    193: ['G-11', 'G-18'], // Yanma
    198: ['G-01', 'G-13'], // Murkrow
    267: ['G-10'], // Beautifly
    269: ['G-10', 'G-11'], // Dustox
    276: ['G-13', 'G-11'], // Taillow
    278: ['G-11', 'G-12'], // Wingull
    279: ['G-14', 'G-11', 'G-18'], // Pelipper
    313: ['G-11', 'G-19'], // Volbeat
    314: ['G-11', 'G-12'], // Illumise
    333: ['G-13', 'G-11'], // Swablu
    334: ['G-11', 'G-12'], // Altaria
    396: ['G-11', 'G-13'], // Starly
    415: ['G-10', 'G-11'], // Combee
    468: ['G-22', 'G-11'], // Togekiss
    519: ['G-13', 'G-11'], // Pidove
    527: ['G-11', 'G-13'], // Woobat
    661: ['G-13', 'G-11'], // Fletchling
    666: ['G-10', 'G-12'], // Vivillon
    669: ['G-10', 'G-12'], // Flabébé
    714: ['G-13', 'G-11'], // Noibat
    722: ['G-13'], // Rowlet
    742: ['G-10', 'G-22'], // Cutiefly
    821: ['G-11', 'G-13'], // Rookidee
};

export type Cue = 'look' | 'rest' | 'sleep' | 'surface' | 'dip' | 'dance' | 'step' | 'object' | 'eat' | 'ashore';
export type Beat = {
    at: number;
    role?: number;
    pose?: string;
    hold?: number;
    span?: number;
    effect?: EffectKind;
    cue?: Cue;
    motion?: 'near' | 'back' | 'side' | 'shore' | 'shelter' | 'current' | 'eddy' | 'cross' | 'turn' | 'trail' | 'rally' | 'spread' | 'touch' | 'veer' | 'prints';
    pace?: number;
    destination?: { x: number; y: number };
    face?: 'partner' | 'lake' | 'left' | 'right';
};
type Moment = {
    leads: number[];
    partners?: number[];
    // Close encounters need an unobstructed stretch of one habitat.
    reach?: number;
    action: Action;
    style: Choreography;
    length: number;
    solo: Beat[];
    scene?: Beat[];
    context?: 'dry' | 'night' | 'moon' | 'water' | 'rain';
};
const glance: Beat[] = [{at: 0, cue: 'look', face: 'partner'}, {at: 3, role: 1, cue: 'look', face: 'partner'},
    {at: 6, cue: 'step'}, {at: 10, role: 1, cue: 'rest'}];
const rippleReply: Beat[] = [{at: 0, effect: 'ripple', face: 'partner'}, {at: 2, role: 1, cue: 'surface', effect: 'ripple'},
    {at: 5, cue: 'step'}, {at: 8, role: 1, cue: 'step'}, {at: 12, cue: 'rest'}];
const follow: Beat[] = [{at: 0, cue: 'step'}, {at: 1.5, role: 1, cue: 'step'}, {at: 5, cue: 'step'},
    {at: 6.5, role: 1, cue: 'step'}, {at: 10, cue: 'surface', effect: 'ripple'}, {at: 12, role: 1, cue: 'surface'}];
const inspect: Beat[] = [{at: 0, cue: 'object'}, {at: 1.5, role: 1, face: 'partner'},
    {at: 5, role: 1, cue: 'object'}, {at: 8, cue: 'rest'}, {at: 10, role: 1, cue: 'rest'}];
export const moments: Readonly<Record<MomentId, Moment>> = {
    'P-01': { leads: [25], partners: [172, 25], action: 'gift', style: 'signals', length: 16, context: 'dry',
        solo: [
            { at: 0, cue: 'look' }, { at: 1, effect: 'spark' }, { at: 2.4, effect: 'spark' }, { at: 6, effect: 'spark' },
            { at: 7.5, cue: 'eat', pose: 'Eat', span: 2.4 }, { at: 13, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'look' }, { at: 1, effect: 'spark' }, { at: 2.4, effect: 'spark' },
            { at: 3, role: 1, face: 'partner' }, { at: 4.4, role: 1, pose: 'Appeal' }, { at: 6, effect: 'spark' },
            { at: 7.5, cue: 'eat', pose: 'Eat', span: 2.4 }, { at: 11, role: 1, cue: 'rest' }, { at: 13, cue: 'rest' }
        ]
    },
    'P-02': { leads: [311, 312], partners: [312, 311, 393], action: 'greet', style: 'cheer', length: 15, context: 'dry',
        solo: [
            { at: 0, face: 'partner', pose: 'Pose' }, { at: 6, cue: 'step', motion: 'side' },
            { at: 10, face: 'partner', cue: 'rest' }
        ],
        scene: [
            { at: 0, face: 'partner', pose: 'Pose' }, { at: 2, role: 1, face: 'partner', pose: 'Pose' },
            { at: 4, role: 2, face: 'partner', pose: 'Pose' }, { at: 6, cue: 'step', motion: 'side' },
            { at: 7.5, role: 1, cue: 'step', motion: 'side' }, { at: 10, face: 'partner', cue: 'rest' },
            { at: 12, role: 1, cue: 'rest' }
        ]
    },
    'P-03': { leads: [314, 313], partners: [313, 314], action: 'watch', style: 'fireflies', length: 16, context: 'night',
        solo: [
            { at: 0, cue: 'step', motion: 'veer' }, { at: 2.8, effect: 'glow' }, { at: 5, cue: 'step', motion: 'turn' }
        ],
        scene: [
            { at: 0, cue: 'step', motion: 'veer' }, { at: 1.5, role: 1, effect: 'glow', cue: 'step', motion: 'trail' },
            { at: 3.8, role: 2, effect: 'glow', cue: 'step', motion: 'spread' }, { at: 5.5, cue: 'step', motion: 'turn' },
            { at: 6.9, role: 1, effect: 'glow', cue: 'step', motion: 'turn' },
            { at: 9, role: 1, cue: 'step', motion: 'spread' }, { at: 11, cue: 'step', motion: 'spread' }
        ]
    },
    'P-04': { leads: [840], partners: [714, 133, 43, 280], action: 'roots', style: 'object', length: 17, context: 'dry',
        solo: [
            { at: 0, pose: 'Special0', span: 8, hold: 0 }, { at: 7.5, pose: 'RearUp', span: 2.5, face: 'partner' },
            { at: 12, face: 'partner', cue: 'look' }
        ],
        scene: [
            { at: 0, pose: 'Special0', span: 8, hold: 0 }, { at: 2, role: 1, cue: 'step', motion: 'near' },
            { at: 4, role: 1, effect: 'sonar', face: 'partner' }, { at: 7.5, pose: 'RearUp', span: 2.5, face: 'partner' },
            { at: 10, role: 1, cue: 'step', motion: 'back' }, { at: 12, face: 'partner', cue: 'look' },
            { at: 13, role: 1, cue: 'rest' }
        ]
    },
    'P-05': { leads: [590], partners: [43, 280, 273, 152, 133, 285, 540], action: 'watch', style: 'object', length: 17,
        solo: [
            { at: 0, pose: 'Shake', span: 8, hold: 3 }, { at: 8, cue: 'look', face: 'partner' }, { at: 13, cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'Shake', span: 8, hold: 3 }, { at: 2, role: 1, cue: 'step', motion: 'near' },
            { at: 6, role: 1, cue: 'look', face: 'partner' }, { at: 8, cue: 'look', face: 'partner' },
            { at: 9, role: 1, cue: 'step', motion: 'back' }, { at: 12, role: 1, cue: 'rest', face: 'partner' },
            { at: 13, cue: 'rest' }
        ]
    },
    'P-06': { leads: [161], partners: [161, 287, 831], action: 'watch', style: 'sentry', length: 23,
        solo: [
            { at: 0, pose: 'RearUp', span: 9, hold: 5, face: 'left' },
            { at: 9, pose: 'RearUp', span: 4, hold: 5, face: 'right' }, { at: 16, cue: 'sleep' }
        ],
        scene: [
            { at: 0, pose: 'RearUp', span: 9, hold: 5, face: 'left' }, { at: 2.5, role: 1, cue: 'look', face: 'partner' },
            { at: 5, role: 1, cue: 'sleep' }, { at: 9, pose: 'RearUp', span: 4, hold: 5, face: 'right' },
            { at: 12, role: 1, cue: 'look', face: 'partner' }, { at: 14, role: 1, pose: 'RearUp', span: 8, hold: 5 },
            { at: 16, cue: 'sleep' }
        ]
    },
    'P-07': { leads: [79], partners: [90, 118, 60], action: 'bank', style: 'shore', length: 24,
        solo: [
            { at: 0, face: 'left' }, { at: 2, effect: 'ripple' }, { at: 14, face: 'lake', cue: 'look' },
            { at: 18, cue: 'rest' }
        ],
        scene: [
            { at: 0, face: 'left' }, { at: 2, effect: 'ripple' }, { at: 4, role: 1, cue: 'step', motion: 'near' },
            { at: 8, role: 1, cue: 'surface' }, { at: 11, role: 1, cue: 'step', motion: 'back' },
            { at: 14, face: 'lake', cue: 'look' }, { at: 18, cue: 'rest' }
        ]
    },
    'P-08': { leads: [270], partners: [595, 10, 194, 271, 272], action: 'float', style: 'lotus', length: 22,
        solo: [
            { at: 0, cue: 'step', motion: 'shore', pace: 0.32 }, { at: 3, cue: 'surface' }, { at: 10, effect: 'ripple' },
            { at: 17, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'step', motion: 'shore', pace: 0.32 }, { at: 3, cue: 'surface' },
            { at: 3.2, effect: 'ripple' }, { at: 4.2, role: 1, face: 'partner', cue: 'look' },
            { at: 5.3, role: 1, cue: 'step', motion: 'near', pace: 0.8 },
            { at: 9.5, role: 1, face: 'partner', cue: 'look' }, { at: 11, effect: 'ripple' },
            { at: 13, role: 1, cue: 'step', motion: 'side', pace: 0.66 }, { at: 17, cue: 'rest' },
            { at: 18, role: 1, face: 'partner', cue: 'rest' }
        ]
    },
    'P-09': { leads: [39, 755], partners: [446, 133, 25, 831, 152, 517], action: 'sing', style: 'lullaby', length: 25,
        solo: [
            { at: 0, pose: 'DeepBreath', span: 2 }, { at: 1.8, effect: 'note' }, { at: 7, effect: 'note' },
            { at: 17, cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'DeepBreath', span: 2 }, { at: 1.8, effect: 'note' },
            { at: 2.8, role: 1, face: 'partner', cue: 'look' },
            { at: 4, role: 1, cue: 'step', motion: 'near', pace: 0.78 }, { at: 7, effect: 'note' },
            { at: 9, role: 1, face: 'partner', cue: 'rest' }, { at: 11, role: 1, cue: 'sleep' },
            { at: 13, role: 2, effect: 'dream' }, { at: 17, cue: 'rest' }
        ]
    },
    'P-10': { leads: [186], partners: [60, 186], action: 'bank', style: 'chorus', length: 18,
        solo: [
            { at: 0, pose: 'RearUp', effect: 'note', face: 'lake' }, { at: 7, pose: 'RearUp', effect: 'note' },
            { at: 14, cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'RearUp', effect: 'note', face: 'lake' }, { at: 2, role: 1, cue: 'surface', effect: 'ripple' },
            { at: 4, role: 1, cue: 'step', motion: 'near' }, { at: 7, pose: 'RearUp', effect: 'note' },
            { at: 9, role: 1, face: 'partner', cue: 'surface' }, { at: 11, role: 2, effect: 'ripple' },
            { at: 14, cue: 'rest' }
        ]
    },
    'P-11': { leads: [272], partners: [271, 270, 186], action: 'bank', style: 'rhythm', length: 19,
        solo: [
            { at: 0, pose: 'Emit', effect: 'note', face: 'partner' }, { at: 6, pose: 'Emit', effect: 'note' },
            { at: 12, face: 'lake', cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'Emit', effect: 'note', face: 'partner' },
            { at: 2.5, role: 1, cue: 'surface', effect: 'ripple' }, { at: 6, pose: 'Emit', effect: 'note' },
            { at: 8, role: 2, cue: 'step', motion: 'side', effect: 'ripple' }, { at: 12, face: 'lake', cue: 'rest' },
            { at: 14, role: 1, cue: 'rest' }
        ]
    },
    'P-12': { leads: [393], partners: [311, 312, 7, 158, 133], action: 'bank', style: 'cheer', length: 17,
        solo: [
            { at: 0, pose: 'Trip', span: 3, hold: 4 }, { at: 3, pose: 'Wake', span: 1.6 },
            { at: 5, pose: 'Pose', span: 3 }, { at: 11, cue: 'step', motion: 'trail', pace: 0.87 },
            { at: 15, cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'Trip', span: 3, hold: 4 }, { at: 1.2, role: 1, face: 'partner', cue: 'look' },
            { at: 3, pose: 'Wake', span: 1.6 }, { at: 5, pose: 'Pose', span: 3 },
            { at: 7, role: 1, face: 'partner', effect: 'spark' },
            { at: 9, role: 1, cue: 'step', motion: 'side', pace: 0.75 },
            { at: 11, cue: 'step', motion: 'trail', pace: 0.87 }, { at: 15, cue: 'rest' }
        ]
    },
    'P-13': { leads: [751], partners: [751, 183, 258], action: 'shoal', style: 'ripples', length: 19,
        solo: [
            { at: 0, cue: 'surface' }, { at: 2, effect: 'glow' }, { at: 6, face: 'partner' },
            { at: 10, cue: 'step', motion: 'side' }, { at: 16, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'surface' }, { at: 2, effect: 'glow' },
            { at: 3.5, role: 1, cue: 'step', motion: 'near', pace: 0.8 }, { at: 6, face: 'partner' },
            { at: 8, role: 1, face: 'partner', cue: 'surface' }, { at: 10, cue: 'step', motion: 'side' },
            { at: 13, role: 1, cue: 'step', motion: 'cross' }, { at: 16, cue: 'rest' }
        ]
    },
    'P-14': { leads: [831, 363], partners: [179, 363, 831, 86], action: 'circle', style: 'greet', length: 17,
        solo: [
            { at: 0, pose: 'Tumble', span: 2.2, face: 'right' }, { at: 4, cue: 'rest' }, { at: 13, cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'Tumble', span: 2.2, face: 'right' }, { at: 2.8, role: 1, cue: 'step', motion: 'side' },
            { at: 4, cue: 'rest' }, { at: 5, role: 1, pose: 'RearUp', face: 'partner' },
            { at: 8, role: 1, cue: 'step', motion: 'near', pace: 0.55 }, { at: 12, role: 1, cue: 'rest' },
            { at: 13, cue: 'rest' }
        ]
    },
    'P-15': { leads: [226, 458, 131], partners: [223, 458, 147, 194], action: 'glide', style: 'rays', length: 23,
        solo: [
            { at: 0, cue: 'surface', effect: 'ripple' }, { at: 2, cue: 'step', motion: 'cross', pace: 0.88 },
            { at: 8, cue: 'step', motion: 'turn', pace: 0.85 }, { at: 16, cue: 'step', motion: 'cross', pace: 0.85 },
            { at: 20, cue: 'surface' }
        ],
        scene: [
            { at: 0, cue: 'surface', effect: 'ripple' }, { at: 2, cue: 'step', motion: 'cross', pace: 0.88 },
            { at: 4, role: 1, cue: 'step', motion: 'trail', pace: 0.9 },
            { at: 5, role: 2, cue: 'step', motion: 'trail', pace: 0.77 },
            { at: 8, cue: 'step', motion: 'turn', pace: 0.85 },
            { at: 10, role: 1, cue: 'step', motion: 'trail', pace: 0.9 },
            { at: 12, role: 2, cue: 'step', motion: 'trail', pace: 0.85 },
            { at: 16, cue: 'step', motion: 'cross', pace: 0.85 },
            { at: 18, role: 1, cue: 'step', motion: 'trail', pace: 0.85 }, { at: 20, cue: 'surface' }
        ]
    },
    'P-16': { leads: [196], partners: [133, 152, 252, 197], action: 'roots', style: 'sun', length: 24, context: 'rain',
        solo: [
            { at: 0, cue: 'look' }, { at: 2, cue: 'step', motion: 'shelter' }, { at: 8, face: 'partner', cue: 'rest' },
            { at: 18, cue: 'look' }
        ],
        scene: [
            { at: 0, cue: 'look' }, { at: 2, cue: 'step', motion: 'shelter' }, { at: 4, role: 1, face: 'partner' },
            { at: 5, role: 1, cue: 'step', motion: 'shelter' }, { at: 8, face: 'partner', cue: 'rest' },
            { at: 11, role: 1, cue: 'rest' }, { at: 18, cue: 'look' }
        ]
    },
    'P-17': { leads: [333], partners: [334, 333, 722], action: 'watch', style: 'air', length: 15,
        solo: [
            { at: 0, pose: 'DeepBreath', span: 3 }, { at: 2, effect: 'leaf' }, { at: 6, effect: 'leaf' },
            { at: 10, cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'DeepBreath', span: 3 }, { at: 2, effect: 'leaf' }, { at: 3, role: 1, face: 'partner' },
            { at: 6, effect: 'leaf' }, { at: 8, role: 1, cue: 'step', motion: 'veer' }, { at: 10, cue: 'rest' }
        ]
    },
    'P-18': { leads: [399], partners: [400, 399], action: 'twig', style: 'wood', length: 24,
        solo: [
            { at: 0, cue: 'object' }, { at: 2, cue: 'step', motion: 'touch' }, { at: 4, cue: 'object' },
            { at: 6, cue: 'step', motion: 'touch' }, { at: 8, cue: 'object' }, { at: 10, cue: 'step', motion: 'side' },
            { at: 20, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'object' }, { at: 2, cue: 'step', motion: 'touch' }, { at: 4, cue: 'object' },
            { at: 6, cue: 'step', motion: 'touch' }, { at: 8, cue: 'object' }, { at: 10, cue: 'step', motion: 'side' },
            { at: 12, role: 1, cue: 'step', motion: 'touch' }, { at: 15, role: 1, cue: 'object' },
            { at: 18, role: 1, cue: 'rest' }, { at: 20, cue: 'rest' }
        ]
    },
    'P-19': { leads: [767, 509, 827], partners: [198, 509, 827, 767], action: 'twig', style: 'object', length: 22,
        solo: [
            { at: 0, cue: 'object', effect: 'glow' }, { at: 2, cue: 'step', motion: 'touch' },
            { at: 6, face: 'partner', cue: 'look' }, { at: 8, cue: 'step', motion: 'back' }, { at: 19, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'object', effect: 'glow' }, { at: 2, cue: 'step', motion: 'touch' },
            { at: 4, role: 1, face: 'partner' }, { at: 6, face: 'partner', cue: 'look' },
            { at: 8, cue: 'step', motion: 'back' }, { at: 10, role: 1, cue: 'step', motion: 'touch' },
            { at: 13, role: 1, cue: 'object' }, { at: 16, role: 1, cue: 'rest' }, { at: 19, cue: 'rest' }
        ]
    },
    'P-20': { leads: [134], partners: [133, 183], action: 'wade', style: 'shore', length: 19,
        solo: [
            { at: 0, cue: 'dip', effect: 'ripple' }, { at: 1, cue: 'step', motion: 'cross', pace: 0.63 },
            { at: 5, cue: 'surface', effect: 'ripple' }, { at: 9, face: 'partner' }, { at: 15, cue: 'surface' }
        ],
        scene: [
            { at: 0, cue: 'dip', effect: 'ripple' }, { at: 1, cue: 'step', motion: 'cross', pace: 0.63 },
            { at: 2, role: 1, face: 'partner', cue: 'look' }, { at: 5, cue: 'surface', effect: 'ripple' },
            { at: 7, role: 1, cue: 'step', motion: 'near' }, { at: 9, face: 'partner' }, { at: 12, role: 1, cue: 'rest' },
            { at: 15, cue: 'surface' }
        ]
    },
    'P-21': { leads: [595, 736], partners: [179, 403, 25], action: 'greet', style: 'signals', length: 17, context: 'dry',
        solo: [
            { at: 0, cue: 'step', motion: 'near', pace: 0.73 }, { at: 3, face: 'partner', cue: 'look' },
            { at: 8, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'step', motion: 'near', pace: 0.73 }, { at: 3, face: 'partner', cue: 'look' },
            { at: 5, role: 1, face: 'partner', effect: 'spark' }, { at: 8, cue: 'rest' }, { at: 10, role: 1, cue: 'rest' }
        ]
    },
    'P-22': { leads: [163], partners: [722, 163], action: 'watch', style: 'air', length: 13,
        solo: [
            { at: 0, effect: 'note' }, { at: 2.8, effect: 'note' }, { at: 9, cue: 'look' }
        ],
        scene: [
            { at: 0, effect: 'note' }, { at: 2.8, effect: 'note' }, { at: 4.3, role: 1, pose: 'Shake', face: 'partner' },
            { at: 6, role: 1, cue: 'step', motion: 'veer' }, { at: 9, cue: 'look' }
        ]
    },
    'P-23': { leads: [280, 700], partners: [700, 280, 133, 152], action: 'stroll', style: 'affection', length: 21,
        solo: [
            { at: 0, face: 'partner' }, { at: 1.5, cue: 'step', motion: 'near', pace: 0.68 },
            { at: 9, cue: 'step', motion: 'trail', pace: 0.6 }, { at: 15, cue: 'rest' }
        ],
        scene: [
            { at: 0, face: 'partner' }, { at: 1.5, cue: 'step', motion: 'near', pace: 0.68 },
            { at: 4, role: 1, face: 'partner' }, { at: 6, role: 1, cue: 'step', motion: 'side', pace: 0.55 },
            { at: 9, cue: 'step', motion: 'trail', pace: 0.6 }, { at: 13, role: 1, cue: 'rest' }, { at: 15, cue: 'rest' }
        ]
    },
    'P-24': { leads: [273], partners: [16, 43, 133], action: 'roots', style: 'object', length: 18,
        solo: [
            { at: 0, pose: 'Withdraw', span: 8, hold: 2 }, { at: 8, cue: 'look', face: 'partner' },
            { at: 11, cue: 'step', motion: 'side' }
        ],
        scene: [
            { at: 0, pose: 'Withdraw', span: 8, hold: 2 }, { at: 2, role: 1, cue: 'step', motion: 'near' },
            { at: 5, role: 1, face: 'partner', cue: 'look' }, { at: 8, cue: 'look', face: 'partner' },
            { at: 9, role: 1, cue: 'step', motion: 'back' }, { at: 11, cue: 'step', motion: 'side' },
            { at: 14, role: 1, face: 'partner', cue: 'rest' }
        ]
    },
    'P-25': { leads: [197], partners: [170, 171, 456, 120, 196, 133], action: 'moon', style: 'moon', length: 22, context: 'night',
        solo: [
            { at: 0, pose: 'Emit', span: 3.5, face: 'lake' }, { at: 9, pose: 'Emit', span: 3 },
            { at: 15, face: 'lake', cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'Emit', span: 3.5, face: 'lake' }, { at: 3.8, role: 1, face: 'partner' },
            { at: 5, role: 1, effect: 'glow' }, { at: 9, pose: 'Emit', span: 3 },
            { at: 12, role: 1, cue: 'step', motion: 'near', pace: 0.6 }, { at: 15, face: 'lake', cue: 'rest' },
            { at: 17, role: 1, cue: 'look' }
        ]
    },
    'P-26': { leads: [7, 656, 692], partners: [393, 656, 7, 692, 258], action: 'bank', style: 'ripples', length: 17,
        solo: [
            { at: 0, pose: 'Withdraw', span: 3, face: 'lake' }, { at: 2, effect: 'ripple' },
            { at: 6, cue: 'step', motion: 'shore' }, { at: 11, effect: 'ripple' }, { at: 14, cue: 'rest' }
        ],
        scene: [
            { at: 0, pose: 'Withdraw', span: 3, face: 'lake' }, { at: 2, effect: 'ripple' },
            { at: 4, role: 1, face: 'partner', effect: 'ripple' }, { at: 6, cue: 'step', motion: 'shore' },
            { at: 8, role: 1, cue: 'step', motion: 'near' }, { at: 11, effect: 'ripple' }, { at: 14, cue: 'rest' }
        ]
    },
    'P-27': { leads: [501], partners: [341, 258], action: 'twig', style: 'object', length: 20,
        solo: [
            { at: 0, cue: 'object' }, { at: 2, face: 'partner', pose: 'Pose', effect: 'glow' },
            { at: 5, cue: 'step', motion: 'side' }, { at: 13, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'object' }, { at: 2, face: 'partner', pose: 'Pose', effect: 'glow' },
            { at: 5, cue: 'step', motion: 'side' }, { at: 7, role: 1, cue: 'step', motion: 'touch' },
            { at: 10, role: 1, face: 'partner', cue: 'surface' }, { at: 13, cue: 'rest' },
            { at: 16, role: 1, cue: 'rest' }
        ]
    },
    'P-28': { leads: [35], partners: [35, 197, 133], action: 'dance', style: 'dance', length: 24, context: 'moon',
        solo: [
            { at: 0, cue: 'dance' }, { at: 5, cue: 'look', face: 'partner' }, { at: 15, face: 'lake', cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'dance' }, { at: 5, cue: 'look', face: 'partner' },
            { at: 7, role: 1, cue: 'dance', face: 'partner' }, { at: 12, role: 1, cue: 'look', face: 'partner' },
            { at: 15, face: 'lake', cue: 'rest' }, { at: 18, role: 1, cue: 'rest' }
        ]
    },
    'P-29': { leads: [334], partners: [333], action: 'watch', style: 'air', length: 18,
        solo: [
            { at: 0, cue: 'step', motion: 'veer', effect: 'note' }, { at: 7, cue: 'step', motion: 'turn' },
            { at: 8.5, effect: 'note' }
        ],
        scene: [
            { at: 0, cue: 'step', motion: 'veer', effect: 'note' }, { at: 3, role: 1, cue: 'step', motion: 'near' },
            { at: 7, cue: 'step', motion: 'turn' }, { at: 8.5, effect: 'note' },
            { at: 10, role: 1, cue: 'step', motion: 'trail' }, { at: 14, role: 1, cue: 'step', motion: 'spread' }
        ]
    },
    'P-30': { leads: [746], partners: [746, 118, 456], action: 'glide', style: 'school', length: 23,
        solo: [
            { at: 0, cue: 'surface' }, { at: 1.2, effect: 'glow' }, { at: 8, cue: 'step', motion: 'turn' },
            { at: 13, cue: 'step', motion: 'spread', pace: 0.7 }, { at: 20, cue: 'surface' }
        ],
        scene: [
            { at: 0, cue: 'surface' }, { at: 1.2, effect: 'glow' },
            { at: 3, role: 1, cue: 'step', motion: 'rally', pace: 0.7 },
            { at: 4.5, role: 2, cue: 'step', motion: 'rally', pace: 0.7 }, { at: 8, cue: 'step', motion: 'turn' },
            { at: 9, role: 1, cue: 'step', motion: 'turn' }, { at: 10, role: 2, cue: 'step', motion: 'turn' },
            { at: 13, cue: 'step', motion: 'spread', pace: 0.7 },
            { at: 15, role: 1, cue: 'step', motion: 'spread', pace: 0.7 },
            { at: 17, role: 2, cue: 'step', motion: 'spread', pace: 0.7 }, { at: 20, cue: 'surface' }
        ]
    },
    'P-31': { leads: [129], partners: [129, 194, 118], action: 'glide', style: 'wake', length: 24,
        solo: [
            { at: 0, face: 'left' }, { at: 1, cue: 'step', motion: 'current' }, { at: 5, cue: 'surface' },
            { at: 7, cue: 'step', motion: 'eddy', pace: 0.35 }, { at: 15, cue: 'rest' }
        ],
        scene: [
            { at: 0, face: 'left' }, { at: 1, cue: 'step', motion: 'current' }, { at: 5, cue: 'surface' },
            { at: 7, cue: 'step', motion: 'eddy', pace: 0.35 }, { at: 8, role: 1, face: 'partner', cue: 'look' },
            { at: 13, role: 1, cue: 'step', motion: 'current' }, { at: 15, cue: 'rest' },
            { at: 18, role: 1, cue: 'step', motion: 'eddy', pace: 0.35 }, { at: 21, role: 1, cue: 'surface' }
        ]
    },
    // A little static gathers in Mareep's fleece. The reply is softer.
    'P-32': { leads: [179], partners: [25, 172, 403, 311, 312, 179], action: 'signal', style: 'signals', length: 14, context: 'dry',
        solo: [
            { at: 0, cue: 'rest' }, { at: 1.6, effect: 'glow' }, { at: 3.2, effect: 'spark', face: 'left' },
            { at: 5, cue: 'step', motion: 'side' }, { at: 9, cue: 'look', face: 'right', effect: 'glow' }
        ],
        scene: [
            { at: 0, cue: 'look', face: 'partner', effect: 'glow' }, { at: 1, role: 1, face: 'partner' },
            { at: 2, effect: 'spark' }, { at: 4.3, role: 1, effect: 'spark', pose: 'Appeal' },
            { at: 6, role: 1, cue: 'step', motion: 'near' }, { at: 8, role: 1, face: 'partner', effect: 'spark' },
            { at: 10.3, cue: 'look', face: 'partner', effect: 'glow' }, { at: 12, role: 1, cue: 'rest' }
        ]
    },
    // A scented leaf drifts to a neighbor who settles down beside it.
    'P-33': { leads: [152, 1, 406], partners: [1, 152, 406, 43, 387, 133, 831, 427, 285, 10, 161, 179, 287, 540, 585], action: 'roots', style: 'sun', length: 17, context: 'dry',
        solo: [
            { at: 0, cue: 'look', face: 'left' }, { at: 2, effect: 'leaf', face: 'right' },
            { at: 4.5, effect: 'petals' }, { at: 8, cue: 'rest' }, { at: 13, face: 'left' }
        ],
        scene: [
            { at: 0, cue: 'look', face: 'partner' }, { at: 1.5, effect: 'leaf' }, { at: 3, role: 1, face: 'partner' },
            { at: 5.5, role: 1, cue: 'step', motion: 'near', pace: .7 }, { at: 8, effect: 'petals' },
            { at: 10, role: 1, face: 'partner', cue: 'rest', effect: 'heart' }, { at: 12, cue: 'rest' }
        ]
    },
    // Mudkip feels a disturbance through its fin, then answers across the water.
    'P-34': { leads: [258], partners: [60, 118, 129, 158, 170, 183, 194, 270, 393, 535], action: 'float', style: 'ripples', length: 16, context: 'water',
        solo: [
            { at: 0, cue: 'surface', effect: 'ripple' }, { at: 2, face: 'right' }, { at: 4, face: 'left' },
            { at: 6, cue: 'step', motion: 'side', pace: .6 }, { at: 10, cue: 'surface', effect: 'ripple' }
        ],
        scene: [
            { at: 0, role: 1, cue: 'surface', effect: 'ripple' }, { at: 1.5, face: 'partner', cue: 'look' },
            { at: 3.2, effect: 'ripple' }, { at: 5, role: 1, face: 'partner' }, { at: 6.4, role: 1, effect: 'ripple' },
            { at: 8, cue: 'step', motion: 'side', pace: .65 }, { at: 10, role: 1, cue: 'step', motion: 'trail', pace: .7 },
            { at: 13.5, cue: 'surface', effect: 'ripple' }
        ]
    },
    // Ledyba dips towards a blossom and leaves a little pollen in the breeze.
    'P-35': { leads: [165], partners: [406, 43, 152, 1, 387, 548, 585, 540, 546], action: 'watch', style: 'flowers', length: 13, context: 'dry',
        solo: [
            { at: 0, cue: 'step', motion: 'veer' }, { at: 1.8, cue: 'step', motion: 'turn', effect: 'petals' },
            { at: 4, cue: 'step', motion: 'spread' }, { at: 6, effect: 'leaf' }
        ],
        scene: [
            { at: 0, role: 1, face: 'partner', cue: 'look' }, { at: 1.2, cue: 'step', motion: 'turn' },
            { at: 2.8, effect: 'petals' }, { at: 4.5, role: 1, face: 'partner', pose: 'Pose', effect: 'leaf' },
            { at: 6, cue: 'step', motion: 'veer' }, { at: 8, role: 1, face: 'partner', effect: 'heart' },
            { at: 10, role: 1, cue: 'rest' }
        ]
    },
    // The tuft slows at the second nose before the return puff.
    'P-36': { leads: [546], partners: [300,133,427,831,172,10,263,509,417,540,744,506,25,403,161],
        action: 'drift', style: 'greet', context: 'dry', reach: 68, length: 14,
        solo: [
            { at: 0, face: 'right' }, { at: 1, cue: 'step', motion: 'veer', pace: .7 },
            { at: 5, cue: 'look', effect: 'leaf', face: 'left' }, { at: 9, cue: 'rest' }
        ],
        scene: [
            { at: 0, face: 'partner' }, { at: 1.8, role: 1, face: 'partner', cue: 'look' },
            { at: 2.5, role: 1, cue: 'step', motion: 'near' }, { at: 5.5, role: 1, face: 'partner' },
            { at: 6, role: 1, pose: 'TailWhip' }, { at: 8, cue: 'step', motion: 'back', pace: .8 },
            { at: 10.5, face: 'partner', cue: 'look' }, { at: 12, role: 1, cue: 'rest' }
        ]
    },
    // A companion follows the actual prints instead of a fixed path through the map.
    'P-37': { leads: [263,506,744], partners: [506,744,58,261,133,25,427,403,263,827,300,161],
        action: 'zigzag', style: 'greet', context: 'dry', reach: 57, length: 17,
        solo: [
            { at: 0, cue: 'look' }, { at: 2, cue: 'step', motion: 'side' },
            { at: 5, cue: 'look', effect: 'rustle' }, { at: 7, cue: 'step', motion: 'veer' }, { at: 11, face: 'left' }
        ],
        scene: [
            { at: 0, face: 'partner' }, { at: .8, cue: 'step', motion: 'back', pace: 1.1 },
            { at: 1.8, role: 1, face: 'partner', cue: 'look' }, { at: 3, cue: 'step', motion: 'veer' },
            { at: 3.5, role: 1, cue: 'step', motion: 'prints', pace: 1.1 },
            { at: 6, cue: 'look', face: 'partner' }, { at: 8, role: 1, cue: 'look', face: 'partner', effect: 'rustle' },
            { at: 9, cue: 'step', motion: 'side' }, { at: 10.5, role: 1, cue: 'step', motion: 'near' },
            { at: 12.5, face: 'partner' }, { at: 12.75, role: 1, face: 'partner' },
            { at: 13, cue: 'rest' }, { at: 14, role: 1, cue: 'rest' }
        ]
    },
    'P-38': { leads: [116,7,656], partners: [183,194,60,158,270,258,118,129,370,393,501,86,535,751,456,580],
        action: 'float', style: 'float', context: 'water', reach: 71, length: 15,
        solo: [
            { at: 0, cue: 'surface', effect: 'ripple' }, { at: 2, face: 'right', effect: 'splash' },
            { at: 4, cue: 'step', motion: 'side' }, { at: 8, cue: 'surface', face: 'left' }
        ],
        scene: [
            { at: 0, cue: 'surface', face: 'partner' }, { at: 1.7, role: 1, cue: 'surface', face: 'partner' },
            { at: 5, role: 1, cue: 'dip', effect: 'ripple' }, { at: 6.8, role: 1, cue: 'surface', effect: 'splash' },
            { at: 8, cue: 'step', motion: 'side', pace: .8 }, { at: 10, role: 1, cue: 'step', motion: 'trail' },
            { at: 12.5, face: 'partner' }, { at: 13.5, role: 1, face: 'partner' }
        ]
    },
    'P-39': { leads: [471], partners: [133,427,37,300,831,179,161,417,744,25,363,86,585,506,403,470,175],
        action: 'watch', style: 'frost', context: 'dry', reach: 65, length: 15,
        solo: [
            { at: 0, cue: 'look' }, { at: 2, effect: 'snow', face: 'right' }, { at: 5, cue: 'step', motion: 'side' },
            { at: 8, effect: 'snow', face: 'left' }, { at: 11, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'look', face: 'partner' }, { at: 1, effect: 'snow' },
            { at: 2.5, role: 1, face: 'partner', cue: 'look' }, { at: 4, role: 1, cue: 'step', motion: 'near', pace: .85 },
            { at: 8, role: 1, face: 'partner', pose: 'TailWhip' }, { at: 9.5, role: 1, effect: 'snow' },
            { at: 11, cue: 'rest' }, { at: 12, role: 1, cue: 'rest' }
        ]
    },
    'P-40': { leads: [255,37,136,155,4], partners: [4,37,133,175,172,25,161,427,179,831,300,287,506,744,580,403,387,1,152],
        action: 'warm', style: 'nap', context: 'dry', reach: 57, length: 18,
        solo: [
            { at: 0, cue: 'look' }, { at: 1, pose: 'Shake' }, { at: 4, cue: 'rest' },
            { at: 7, cue: 'sleep' }, { at: 14, cue: 'look', pose: 'Shake' }
        ],
        scene: [
            { at: 0, face: 'partner', pose: 'Shake' }, { at: 1.5, role: 1, cue: 'look', face: 'partner' },
            { at: 2.6, role: 1, cue: 'step', motion: 'near', pace: .85 }, { at: 7.5, cue: 'rest', face: 'partner' },
            { at: 8.5, role: 1, cue: 'rest', face: 'partner' }, { at: 10, role: 1, cue: 'sleep' },
            { at: 12, cue: 'sleep' }
        ]
    },
    'P-41': { leads: [580], partners: [270,271,194,183,258,60,7,86,393,501,118,129,54,535,158,456],
        action: 'dive', style: 'lotus', context: 'water', reach: 67, length: 17,
        solo: [
            { at: 0, cue: 'surface' }, { at: 1, cue: 'dip', effect: 'ripple' },
            { at: 4.5, cue: 'surface', effect: 'splash' }, { at: 6.5, effect: 'leaf' }, { at: 9, cue: 'step', motion: 'side' }
        ],
        scene: [
            { at: 0, cue: 'surface', face: 'partner' }, { at: 1, cue: 'dip', effect: 'ripple' },
            { at: 2.5, role: 1, cue: 'look', face: 'partner' }, { at: 4.5, cue: 'surface', effect: 'splash' },
            { at: 6, face: 'partner' }, { at: 8, role: 1, cue: 'step', motion: 'near', pace: .8 },
            { at: 11.5, role: 1, cue: 'surface', face: 'partner', effect: 'ripple' },
            { at: 13, cue: 'step', motion: 'side', pace: .7 }, { at: 15.5, role: 1, face: 'partner' }
        ]
    },
    'P-42': { leads: [175,280,700], partners: [172,25,133,35,39,280,427,406,1,152,417,300,161,744,179,831,311,312,700],
        action: 'skip', style: 'affection', context: 'dry', reach: 62, length: 15,
        solo: [
            { at: 0, face: 'left' }, { at: 1, cue: 'step', motion: 'side' }, { at: 4, effect: 'heart', face: 'right' },
            { at: 7, cue: 'step', motion: 'veer' }, { at: 11, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'look', face: 'partner' }, { at: .8, cue: 'step', motion: 'near' },
            { at: 2, role: 1, cue: 'look', face: 'partner' }, { at: 4.5, face: 'partner' },
            { at: 5.5, role: 1, pose: 'Appeal', face: 'partner' }, { at: 9, role: 1, cue: 'rest' },
            { at: 11, cue: 'rest' }
        ]
    },
    'P-43': { leads: [540], partners: [10,265,427,133,287,1,43,406,387,152,546,548,172,285,175,590],
        action: 'watch', style: 'flowers', context: 'dry', reach: 54, length: 18,
        solo: [
            { at: 0, face: 'left', effect: 'leaf' }, { at: 2, cue: 'step', motion: 'near' },
            { at: 6, face: 'right', effect: 'leaf' }, { at: 9, cue: 'sleep' }
        ],
        scene: [
            { at: 0, face: 'partner', effect: 'leaf' }, { at: 1, role: 1, cue: 'look', face: 'partner' },
            { at: 1.5, role: 1, cue: 'step', motion: 'near' }, { at: 5.5, role: 1, face: 'partner', cue: 'rest' },
            { at: 6.5, cue: 'look', face: 'partner' }, { at: 11, role: 1, cue: 'sleep' },
            { at: 13.5, cue: 'rest' }
        ]
    },
    'P-44': { leads: [456], partners: [370,116,118,129,746,170,535,60,183,194,147,458,258,751,7,550,223],
        action: 'glide', style: 'wake', context: 'water', reach: 68, length: 18,
        solo: [
            { at: 0, cue: 'surface' }, { at: 1, cue: 'step', motion: 'veer' }, { at: 4, cue: 'step', motion: 'turn' },
            { at: 8, face: 'right', effect: 'glow' }, { at: 11, cue: 'step', motion: 'side' }
        ],
        scene: [
            { at: 0, face: 'partner', effect: 'glow' }, { at: 1, cue: 'step', motion: 'veer', pace: .75 },
            { at: 1.7, role: 1, face: 'partner', cue: 'surface' }, { at: 3, role: 1, cue: 'step', motion: 'veer', pace: .75 },
            { at: 5, cue: 'step', motion: 'near', pace: .74 }, { at: 7, role: 1, cue: 'step', motion: 'near', pace: .74 },
            { at: 10, cue: 'step', motion: 'back', pace: .72 }, { at: 11.5, role: 1, cue: 'step', motion: 'back', pace: .72 },
            { at: 14, face: 'partner', effect: 'ripple' }, { at: 15.5, role: 1, face: 'partner', effect: 'ripple' }
        ]
    },
    'P-45': { leads: [54], partners: [25,133,427,161,39,7,194,258,501,580,172,175,300,393,183,417,744,280],
        action: 'watch', style: 'greet', context: 'dry', reach: 59, length: 16,
        solo: [
            { at: 0, cue: 'look', face: 'lake' }, { at: 2, pose: 'Pose', hold: 3 },
            { at: 6, cue: 'step', motion: 'back' }, { at: 10, cue: 'rest' }
        ],
        scene: [
            { at: 0, face: 'partner' }, { at: 1, role: 1, cue: 'look', face: 'partner' },
            { at: 2.5, pose: 'Pose', hold: 4 }, { at: 4, role: 1, cue: 'step', motion: 'back' },
            { at: 6, role: 1, face: 'partner' }, { at: 9, cue: 'rest' },
            { at: 10, role: 1, cue: 'step', motion: 'near', pace: .8 }, { at: 13.5, role: 1, face: 'partner', effect: 'heart' }
        ]
    },
    'P-46': { leads: [417], partners: [172,25,179,311,312,300,403,509,744,133,427,161,831,263,506,595,175],
        action: 'signal', style: 'greet', context: 'dry', reach: 64, length: 15,
        solo: [
            { at: 0, cue: 'look', face: 'right' }, { at: 2, cue: 'step', motion: 'side' },
            { at: 5, face: 'left', effect: 'glow' }, { at: 8, cue: 'rest' }
        ],
        scene: [
            { at: 0, face: 'partner' }, { at: 1, role: 1, face: 'partner' },
            { at: 2, cue: 'step', motion: 'near', pace: .9 }, { at: 5, face: 'partner' },
            { at: 7, role: 1, face: 'partner', pose: 'Appeal', effect: 'spark' },
            { at: 10.5, cue: 'step', motion: 'back' }, { at: 12.5, face: 'partner' }
        ]
    },
    'P-47': { leads: [659], partners: [557,399,263,744,427,133,161,25,172,287,506,387,1,152,417],
        action: 'roots', style: 'greet', context: 'dry', reach: 57, length: 16,
        solo: [
            { at: 0, cue: 'look' }, { at: 1, cue: 'step', motion: 'side' },
            { at: 4, cue: 'rest' }, { at: 6, cue: 'step', motion: 'back' }
        ],
        scene: [
            { at: 0, face: 'partner' }, { at: .5, cue: 'step', motion: 'near' },
            { at: 3.5, cue: 'look', face: 'partner' }, { at: 5, role: 1, cue: 'look', face: 'partner' },
            { at: 7, cue: 'step', motion: 'back' }, { at: 9, face: 'partner' },
            { at: 9.5, role: 1, cue: 'step', motion: 'near', pace: .8 }, { at: 12.5, role: 1, cue: 'rest' }
        ]
    },
    'P-48': { leads: [535], partners: [60,194,183,258,270,271,186,7,118,129,370,116,456,393,751,656,501,170],
        action: 'float', style: 'float', context: 'water', reach: 68, length: 14,
        solo: [
            { at: 0, cue: 'surface', effect: 'ripple' }, { at: 1.5, effect: 'ripple' },
            { at: 5, cue: 'step', motion: 'veer' }, { at: 8, cue: 'surface' }
        ],
        scene: [
            { at: 0, face: 'partner', cue: 'surface' }, { at: 3.5, role: 1, face: 'partner', cue: 'surface' },
            { at: 5, role: 1, cue: 'step', motion: 'near', pace: .75 }, { at: 8, role: 1, face: 'partner' },
            { at: 10.5, cue: 'step', motion: 'side', pace: .7 }, { at: 12.5, role: 1, face: 'partner', effect: 'ripple' }
        ]
    },
    'P-49': { leads: [446], partners: [133,25,172,427,161,263,744,300,387,4,255,37,506,831,179,417,175,39,287,1],
        action: 'watch', style: 'greet', context: 'dry', reach: 53, length: 15,
        solo: [
            { at: 0, cue: 'look', face: 'left' }, { at: 3, face: 'right' },
            { at: 5, cue: 'step', motion: 'side' }, { at: 8, cue: 'sleep' }
        ],
        scene: [
            { at: 0, face: 'partner' }, { at: 1, cue: 'step', motion: 'near' }, { at: 3.5, face: 'partner' },
            { at: 5, role: 1, cue: 'look', face: 'partner' }, { at: 7, role: 1, pose: 'TailWhip' },
            { at: 9, role: 1, effect: 'heart' }, { at: 10, cue: 'rest' }, { at: 12, role: 1, cue: 'rest' }
        ]
    },
    'P-50': { leads: [131], partners: [223,458,258,183,194,60,118,129,170,270,535,7,456,116,370,393,86,501],
        action: 'sing', style: 'float', context: 'water', reach: 78, length: 18,
        solo: [
            { at: 0, cue: 'surface' }, { at: 2, effect: 'note' }, { at: 4, effect: 'note' },
            { at: 7, cue: 'step', motion: 'veer', pace: .7 }
        ],
        scene: [
            { at: 0, face: 'partner', cue: 'surface' }, { at: 2, role: 1, face: 'partner' },
            { at: 3, role: 1, cue: 'step', motion: 'near', pace: .8 }, { at: 7, role: 1, cue: 'surface', effect: 'ripple' },
            { at: 10, face: 'partner', effect: 'note' }, { at: 11.5, cue: 'step', motion: 'veer', pace: .7 },
            { at: 13, role: 1, cue: 'step', motion: 'trail', pace: .75 }, { at: 16.5, role: 1, effect: 'ripple' }
        ]
    },
    'P-51': { leads: [120], partners: [170,171,456], action: 'signal', style: 'float', context: 'water', reach: 78, length: 15,
        solo: [
            { at: 0, cue: 'surface' }, { at: 2, effect: 'glow' },
            { at: 6, cue: 'step', motion: 'side' }, { at: 10, effect: 'glow' }
        ],
        scene: [
            { at: 0, cue: 'surface', face: 'partner' }, { at: 2, role: 1, face: 'partner' },
            { at: 3, role: 1, cue: 'step', motion: 'near', pace: .7 }, { at: 6, role: 1, cue: 'surface' },
            { at: 8, face: 'partner' }, { at: 11.5, cue: 'step', motion: 'side' }, { at: 13.5, role: 1, face: 'partner' }
        ]
    },
    'P-52': { leads: [7,158,258,501,393,183,656], partners: [387,1,43,406,152,470,548,672,753,273,285,270,704,755],
        action: 'watch', style: 'greet', context: 'dry', reach: 66, length: 14,
        solo: [
            { at: 0, cue: 'look', face: 'partner' }, { at: 7.5, cue: 'look', face: 'partner' },
            { at: 10, pose: 'Withdraw' }, { at: 12.5, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'look', face: 'partner' }, { at: .75, role: 1, face: 'partner', cue: 'look' },
            { at: 6.5, role: 1, effect: 'leaf', pose: 'Pose' },
            { at: 8, role: 1, cue: 'step', motion: 'near', pace: .85 },
            { at: 10.5, role: 1, face: 'partner', effect: 'heart' }, { at: 12, cue: 'rest', face: 'partner' }
        ]
    },
    'P-53': { leads: [37], partners: [300,509,403,133,744,506,827,263,417,172,427,25,261,161,311,312,677,175,390],
        action: 'watch', style: 'greet', context: 'dry', reach: 68, length: 14,
        solo: [
            { at: 0, cue: 'look', face: 'right' }, { at: 9.5, pose: 'RearUp' },
            { at: 12, cue: 'rest' }
        ],
        scene: [
            { at: 0, cue: 'look', face: 'partner' }, { at: 1.5, role: 1, cue: 'look', face: 'partner' },
            { at: 3.75, role: 1, cue: 'step', motion: 'near', pace: 1.2 },
            { at: 5.75, role: 1, cue: 'look', face: 'partner' }, { at: 7.5, face: 'partner' },
            { at: 9.5, pose: 'RearUp', face: 'partner' }, { at: 10, role: 1, effect: 'heart' },
            { at: 11, role: 1, cue: 'step', motion: 'back' }, { at: 13, role: 1, face: 'partner' }
        ]
    }
};

export const leadMoments = new Map<number, MomentId[]>();
for (const [id, moment] of Object.entries(moments))
    for (const lead of moment.leads) {
        const list = leadMoments.get(lead) ?? [];
        list.push(id as MomentId);
        leadMoments.set(lead, list);
    }

export const groupBeats: Readonly<Partial<Record<Choreography, Beat[]>>> = {
    'object': inspect, 'wood':inspect, 'school':follow, 'rays':follow, 'wake':follow,
    'lotus':follow, 'ripples':rippleReply, 'float':rippleReply,
    'affection':glance, 'greet':glance, 'shore':glance, 'air':glance,
    'sentry':[{at:0,face:'left'},{at:3,role:1,cue:'sleep'},{at:9,face:'right'},{at:14,cue:'sleep'},{at:16,role:1,cue:'look'}],
    'sun':[{at:0,cue:'rest'},{at:4,role:1,cue:'sleep'},{at:10,cue:'sleep'},{at:16,role:1,cue:'look'}],
    'nap':[{at:0,cue:'rest'},{at:3,role:1,cue:'sleep'},{at:7,cue:'sleep'},{at:22,role:1,cue:'look'}],
    'signals':[{at:0,effect:'spark'},{at:1.4,role:1,effect:'spark'},{at:5,cue:'rest'}],
    'flowers':[{at:0,effect:'leaf'},{at:3,role:1,face:'partner'},{at:7,cue:'step'},{at:10,role:1,cue:'step'}],
    'moon':[{at:0,face:'lake'},{at:4,role:1,face:'lake'},{at:9,cue:'rest'}]
};

export const soloPoses: Readonly<Partial<Record<number, string>>> = {
    7:'Withdraw', 37:'RearUp', 54:'Pose', 133:'TailWhip', 172:'Appeal', 255:'Shake',
    406:'Pose', 501:'Pose', 653:'Eat', 722:'Shake'
};
