export const extraordinarySignatures = {
    130: 'Channel refuge and staggered return', 144: 'Ice motes and a quiet witness',
    145: 'Yellow spark and a nearby response', 146: 'Warm embers and a quiet witness',
    151: 'A glance during the hover', 243: 'Yellow spark after the crossing',
    244: 'Warm embers along the path', 245: 'Blue glints and a quiet witness'
};
export const signatureId = (id) => 'S' + String(id).padStart(4, '0');
export const groups = {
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
// A creature has one signature ID and can use multiple related group patterns.
export const identities = {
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
const glance = [{ at: 0, cue: 'look', face: 'partner' }, { at: 3, role: 1, cue: 'look', face: 'partner' },
    { at: 6, cue: 'step' }, { at: 10, role: 1, cue: 'rest' }];
const rippleReply = [{ at: 0, effect: 'ripple', face: 'partner' }, { at: 2, role: 1, cue: 'surface', effect: 'ripple' },
    { at: 5, cue: 'step' }, { at: 8, role: 1, cue: 'step' }, { at: 12, cue: 'rest' }];
const follow = [{ at: 0, cue: 'step' }, { at: 1.5, role: 1, cue: 'step' }, { at: 5, cue: 'step' },
    { at: 6.5, role: 1, cue: 'step' }, { at: 10, cue: 'surface', effect: 'ripple' }, { at: 12, role: 1, cue: 'surface' }];
const inspect = [{ at: 0, cue: 'object' }, { at: 1.5, role: 1, face: 'partner' },
    { at: 5, role: 1, cue: 'object' }, { at: 8, cue: 'rest' }, { at: 10, role: 1, cue: 'rest' }];
export const moments = {
    'P-01': { leads: [25], partners: [172, 25], action: 'gift', style: 'signals', length: 14, context: 'dry',
        solo: [{ at: 1, effect: 'spark' }, { at: 3, effect: 'spark' }, { at: 5, cue: 'eat', pose: 'Eat', span: 2.4 }],
        scene: [{ at: 0, effect: 'spark' }, { at: 1.6, role: 1, pose: 'Appeal', effect: 'spark' }, { at: 4, face: 'partner' }, { at: 5, cue: 'eat', pose: 'Eat', span: 2.4 }, { at: 6, role: 1, effect: 'spark' }] },
    'P-02': { leads: [311], partners: [312], action: 'greet', style: 'cheer', length: 14, context: 'dry',
        solo: [{ at: 0, pose: 'Pose', effect: 'spark' }, { at: 4, cue: 'rest' }],
        scene: [{ at: 0, pose: 'Pose', effect: 'spark' }, { at: 1.3, role: 1, pose: 'Pose', effect: 'spark' }, { at: 4, cue: 'step' },
            { at: 6, role: 1, pose: 'Pose' }, { at: 9, cue: 'rest' }] },
    'P-03': { leads: [314], partners: [313], action: 'watch', style: 'fireflies', context: 'night', length: 18,
        solo: [{ at: 0, effect: 'glow' }, { at: 2.6, effect: 'glow' }, { at: 5, effect: 'glow' }],
        scene: [{ at: 0, effect: 'glow' }, { at: 1.2, role: 1, effect: 'glow' }, { at: 4, effect: 'glow' }, { at: 5.2, role: 1, effect: 'glow' }] },
    'P-04': { leads: [840], partners: [714], action: 'roots', style: 'object', length: 17, context: 'dry',
        solo: [{ at: 0, pose: 'Special0', span: 10 }, { at: 10, pose: 'RearUp', span: 2.5 }, { at: 14, cue: 'look' }],
        scene: [{ at: 0, pose: 'Special0', span: 9 }, { at: 3, role: 1, effect: 'sonar' }, { at: 9, pose: 'RearUp' },
            { at: 11, role: 1, effect: 'question' }] },
    'P-05': { leads: [590], partners: [43, 280, 273, 152, 133, 285, 540], action: 'watch', style: 'object', length: 16,
        solo: [{ at: 0, pose: 'Shake', span: 9, hold: 3 }, { at: 11, cue: 'look' }],
        scene: [{ at: 0, pose: 'Shake', span: 9, hold: 3 }, { at: 2, role: 1, face: 'partner' }, { at: 8, role: 1, effect: 'question' },
            { at: 9, cue: 'look' }, { at: 11, role: 1, cue: 'rest' }] },
    'P-06': { leads: [161], partners: [161, 287, 831], action: 'watch', style: 'sentry', length: 22,
        solo: [{ at: 0, pose: 'RearUp', span: 7, hold: 5, face: 'left' }, { at: 8, pose: 'RearUp', span: 5, hold: 5, face: 'right' }, { at: 15, cue: 'sleep' }],
        scene: [{ at: 0, pose: 'RearUp', span: 8, hold: 5 }, { at: 2, role: 1, cue: 'sleep' }, { at: 10, cue: 'sleep' },
            { at: 11, role: 1, cue: 'look', pose: 'RearUp', span: 6, hold: 5 }] },
    'P-07': { leads: [79], partners: [90], action: 'bank', style: 'shore', length: 25,
        solo: [{ at: 0, face: 'left' }, { at: 5, effect: 'ripple' }, { at: 15, effect: 'ripple' }, { at: 20, face: 'lake' }],
        scene: [{ at: 0, face: 'left' }, { at: 3, role: 1, cue: 'step' }, { at: 6, role: 1, effect: 'ripple' },
            { at: 12, face: 'lake' }, { at: 15, role: 1, cue: 'step' }, { at: 19, cue: 'rest' }] },
    'P-08': { leads: [270], partners: [595, 10, 194, 271, 272], action: 'float', style: 'lotus', length: 18,
        solo: [{ at: 0, cue: 'surface' }, { at: 5, cue: 'step' }, { at: 12, effect: 'ripple' }], scene: follow },
    'P-09': { leads: [39, 517, 755], partners: [517, 446, 133, 25, 831, 152], action: 'sing', style: 'lullaby', length: 23,
        solo: [{ at: 0, pose: 'DeepBreath', effect: 'note' }, { at: 3, effect: 'note' }, { at: 9, cue: 'sleep' }],
        scene: [{ at: 0, pose: 'DeepBreath', effect: 'note' }, { at: 2, role: 1, face: 'partner' }, { at: 4, effect: 'note' },
            { at: 6, role: 1, cue: 'sleep' }, { at: 9, role: 2, effect: 'dream' }, { at: 13, cue: 'rest' }] },
    'P-10': { leads: [186], partners: [60, 186], action: 'bank', style: 'chorus', length: 17,
        solo: [{ at: 0, pose: 'RearUp', effect: 'note' }, { at: 5, pose: 'RearUp', effect: 'note' }, { at: 10, face: 'lake' }],
        scene: [{ at: 0, pose: 'RearUp', effect: 'note' }, { at: 2, role: 1, effect: 'ripple', cue: 'step' }, { at: 6, pose: 'RearUp', effect: 'note' },
            { at: 8, role: 1, cue: 'surface', effect: 'ripple' }] },
    'P-11': { leads: [272], partners: [271, 270, 186], action: 'bank', style: 'rhythm', length: 18,
        solo: [{ at: 0, pose: 'Emit', effect: 'note' }, { at: 4, pose: 'Emit', face: 'left' }, { at: 8, pose: 'Emit', face: 'right' }, { at: 13, cue: 'rest' }],
        scene: [{ at: 0, pose: 'Emit', effect: 'note' }, { at: 2, role: 1, effect: 'ripple' }, { at: 5, pose: 'Emit', face: 'left' },
            { at: 7, role: 2, effect: 'ripple' }, { at: 10, pose: 'Emit', face: 'right' }, { at: 13, cue: 'rest' }] },
    'P-12': { leads: [393], partners: [311, 312, 7, 158], action: 'bank', style: 'cheer', length: 13,
        solo: [{ at: 0, pose: 'Trip', span: 3, hold: 4 }, { at: 3, pose: 'Wake', span: 1.6 }, { at: 5, pose: 'Pose', span: 3 }, { at: 9, cue: 'step' }],
        scene: [{ at: 0, pose: 'Trip', span: 3, hold: 4 }, { at: 2, role: 1, effect: 'spark' }, { at: 3, pose: 'Wake', span: 1.6 }, { at: 5, pose: 'Pose', span: 3 }] },
    'P-13': { leads: [751], partners: [751], action: 'shoal', style: 'ripples', length: 15,
        solo: [{ at: 0, cue: 'surface' }, { at: 2, effect: 'ripple' }, { at: 7, cue: 'step' }], scene: rippleReply },
    'P-14': { leads: [831, 363], partners: [179, 363, 831, 86], action: 'circle', style: 'greet', length: 16,
        solo: [{ at: 0, pose: 'Tumble', span: 2.2, face: 'right' }, { at: 4, pose: 'RearUp' }, { at: 8, cue: 'rest' }],
        scene: [{ at: 0, pose: 'Tumble', span: 2.2, face: 'right' }, { at: 3, role: 1, pose: 'RearUp' }, { at: 6, cue: 'rest' }, { at: 8, role: 1, cue: 'rest' }] },
    'P-15': { leads: [226, 458, 131], partners: [223, 458, 147, 194], action: 'glide', style: 'rays', length: 23,
        solo: [{ at: 0, effect: 'ripple' }, { at: 4, cue: 'step' }, { at: 12, cue: 'surface', effect: 'ripple' }], scene: follow },
    'P-16': { leads: [196], partners: [133, 152, 252, 197], action: 'roots', style: 'sun', length: 24, context: 'rain',
        solo: [{ at: 0, face: 'right' }, { at: 3, cue: 'step' }, { at: 7, cue: 'sleep' }], scene: glance },
    'P-17': { leads: [333], partners: [334], action: 'watch', style: 'air', length: 14,
        solo: [{ at: 0, pose: 'DeepBreath' }, { at: 2, effect: 'leaf' }, { at: 7, face: 'lake' }], scene: glance },
    'P-18': { leads: [399], partners: [400], action: 'twig', style: 'wood', length: 18, solo: inspect, scene: inspect },
    'P-19': { leads: [767, 509, 827, 198], partners: [198, 509, 827, 767], action: 'twig', style: 'object', length: 17, solo: inspect, scene: inspect },
    'P-20': { leads: [134], partners: [133, 183], action: 'wade', style: 'shore', length: 16,
        solo: [{ at: 0, cue: 'dip', effect: 'ripple', span: 4 }, { at: 4, cue: 'surface' }, { at: 7, cue: 'step' }, { at: 11, effect: 'ripple' }],
        scene: [{ at: 0, cue: 'dip', effect: 'ripple', span: 4 }, { at: 2, role: 1, face: 'lake' }, { at: 4, cue: 'surface' }, { at: 7, cue: 'step' }, { at: 9, role: 1, face: 'partner' }] },
    'P-21': { leads: [595, 736], partners: [179, 403, 25], action: 'greet', style: 'signals', length: 14, context: 'dry',
        solo: [{ at: 0, face: 'right' }, { at: 4, cue: 'step' }],
        scene: [{ at: 0, face: 'partner' }, { at: 2, role: 1, effect: 'spark' }, { at: 5, cue: 'step' }, { at: 8, cue: 'rest' }] },
    'P-22': { leads: [163], partners: [722], action: 'watch', style: 'air', length: 12,
        solo: [{ at: 0, effect: 'note' }, { at: 2, effect: 'note' }, { at: 4, effect: 'note' }],
        scene: [{ at: 0, effect: 'note' }, { at: 2, effect: 'note' }, { at: 4, role: 1, pose: 'Shake', face: 'partner' }] },
    'P-23': { leads: [280, 700], partners: [700, 280, 133, 152], action: 'stroll', style: 'affection', length: 18, solo: glance, scene: glance },
    'P-24': { leads: [273], partners: [16, 43], action: 'roots', style: 'object', length: 15,
        solo: [{ at: 0, pose: 'Withdraw', span: 8, hold: 2 }, { at: 9, cue: 'look' }],
        scene: [{ at: 0, pose: 'Withdraw', span: 8, hold: 2 }, { at: 3, role: 1, face: 'partner' }, { at: 9, effect: 'question' }] },
    'P-25': { leads: [197], partners: [170, 171, 456, 120, 196, 133], action: 'moon', style: 'moon', context: 'night', length: 22,
        solo: [{ at: 0, pose: 'Emit', span: 4 }, { at: 8, pose: 'Emit', span: 4 }, { at: 15, cue: 'rest' }],
        scene: [{ at: 0, pose: 'Emit', span: 4 }, { at: 3, role: 1, effect: 'glow' }, { at: 8, pose: 'Emit' }, { at: 11, role: 1, effect: 'ripple' }, { at: 15, cue: 'rest' }] },
    'P-26': { leads: [7, 656, 692], partners: [393, 656, 7, 692, 258], action: 'bank', style: 'ripples', length: 14,
        solo: [{ at: 0, pose: 'Withdraw', span: 4 }, { at: 4, face: 'lake' }, { at: 6, effect: 'ripple' }],
        scene: [{ at: 0, pose: 'Withdraw', span: 4 }, { at: 2, role: 1, effect: 'ripple' },
            { at: 5, cue: 'step' }, { at: 8, role: 1, cue: 'step' }, { at: 12, cue: 'rest' }] },
    'P-27': { leads: [501], partners: [341, 258], action: 'twig', style: 'object', length: 15,
        solo: [{ at: 0, cue: 'object' }, { at: 3, pose: 'Pose', effect: 'glow' }, { at: 8, cue: 'object' }],
        scene: [{ at: 0, cue: 'object' }, { at: 2, role: 1, effect: 'ripple' }, { at: 3, pose: 'Pose', effect: 'glow' },
            { at: 8, cue: 'object' }, { at: 10, role: 1, cue: 'surface' }] },
    'P-28': { leads: [35], partners: [35, 197, 133], action: 'dance', style: 'dance', context: 'moon', length: 23,
        solo: [{ at: 0, cue: 'dance' }, { at: 12, cue: 'look', face: 'lake' }, { at: 17, cue: 'sleep' }],
        scene: [{ at: 0, cue: 'dance' }, { at: 5, cue: 'look' }, { at: 6, role: 1, cue: 'dance' }, { at: 12, role: 1, cue: 'look' }, { at: 16, cue: 'sleep' }, { at: 18, role: 1, cue: 'sleep' }] },
    'P-29': { leads: [334], partners: [333], action: 'watch', style: 'air', length: 15,
        solo: [{ at: 0, effect: 'note' }, { at: 7, effect: 'note' }], scene: glance },
    'P-30': { leads: [746], partners: [746, 118, 456], action: 'glide', style: 'school', length: 17,
        solo: [{ at: 0, effect: 'glow' }, { at: 4, cue: 'step' }, { at: 9, cue: 'surface' }], scene: follow },
    'P-31': { leads: [129], partners: [129, 194, 118], action: 'glide', style: 'wake', length: 17,
        solo: [{ at: 0, cue: 'step', face: 'lake' }, { at: 5, cue: 'step', effect: 'ripple' }, { at: 10, cue: 'surface' }], scene: follow }
};
export const leadMoments = new Map();
for (const [id, moment] of Object.entries(moments))
    for (const lead of moment.leads) {
        const list = leadMoments.get(lead) ?? [];
        list.push(id);
        leadMoments.set(lead, list);
    }
export const groupBeats = {
    'object': inspect, 'wood': inspect, 'school': follow, 'rays': follow, 'wake': follow,
    'lotus': follow, 'ripples': rippleReply, 'float': rippleReply,
    'affection': glance, 'greet': glance, 'shore': glance, 'air': glance,
    'sentry': [{ at: 0, face: 'left' }, { at: 3, role: 1, cue: 'sleep' }, { at: 9, face: 'right' }, { at: 14, cue: 'sleep' }, { at: 16, role: 1, cue: 'look' }],
    'sun': [{ at: 0, cue: 'rest' }, { at: 4, role: 1, cue: 'sleep' }, { at: 10, cue: 'sleep' }, { at: 16, role: 1, cue: 'look' }],
    'nap': [{ at: 0, cue: 'rest' }, { at: 3, role: 1, cue: 'sleep' }, { at: 7, cue: 'sleep' }, { at: 22, role: 1, cue: 'look' }],
    'signals': [{ at: 0, effect: 'spark' }, { at: 1.4, role: 1, effect: 'spark' }, { at: 5, cue: 'rest' }],
    'flowers': [{ at: 0, effect: 'leaf' }, { at: 3, role: 1, face: 'partner' }, { at: 7, cue: 'step' }, { at: 10, role: 1, cue: 'step' }],
    'moon': [{ at: 0, face: 'lake' }, { at: 4, role: 1, face: 'lake' }, { at: 9, cue: 'rest' }]
};
export const soloPoses = {
    7: 'Withdraw', 37: 'RearUp', 54: 'Pose', 133: 'TailWhip', 172: 'Appeal', 255: 'Shake',
    406: 'Pose', 501: 'Pose', 653: 'Eat', 722: 'Shake'
};
