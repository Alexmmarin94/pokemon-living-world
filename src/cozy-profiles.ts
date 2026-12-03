// Species-specific decisions. Each ordinary addition has two actions and a partner scene.
export type Action = 'warm' | 'roots' | 'sun' | 'flowers' | 'signal' | 'sleep' | 'zigzag' | 'gift' |
    'circle' | 'hollow' | 'watch' | 'dust' | 'greet' | 'dance' | 'moon' | 'sing' | 'skip' |
    'twig' | 'bank' | 'forage' | 'frost' | 'stroll' | 'drift' | 'glide' | 'wade' |
    'float' | 'dive' | 'shoal' | 'cruise' | 'perch' | 'hover' | 'coast' | 'skim' |
    'airglow' | 'soar' | 'airnote' | 'lamplight' | 'airheart';
export type Choreography = 'fire' | 'sun' | 'nap' | 'gift' | 'object' | 'signals' | 'dance' |
    'lullaby' | 'affection' | 'cheer' | 'wood' | 'frost' | 'greet' | 'flowers' | 'sentry' |
    'moon' | 'ripples' | 'float' | 'lotus' | 'chorus' | 'shore' | 'rhythm' | 'school' |
    'rays' | 'wake' | 'air' | 'fireflies';
export type CozyProfile = readonly [Action, Action, Choreography, readonly number[]];
export const profiles: Readonly<Partial<Record<number, CozyProfile>>> = {
    4: ['warm', 'roots', 'fire', [255, 136]], // Charmander
    152: ['sun', 'flowers', 'sun', [387, 1]], // Chikorita
    179: ['signal', 'sleep', 'nap', [831]], // Mareep
    263: ['zigzag', 'gift', 'gift', [417, 650]], // Zigzagoon
    300: ['circle', 'hollow', 'object', [509, 827]], // Skitty
    403: ['signal', 'watch', 'signals', [403, 25]], // Shinx
    659: ['dust', 'roots', 'object', [557]], // Bunnelby
    172: ['signal', 'greet', 'signals', [172, 25]], // Pichu
    35: ['dance', 'moon', 'dance', [35, 197]], // Clefairy
    39: ['sing', 'sleep', 'lullaby', [517, 446]], // Jigglypuff
    175: ['greet', 'skip', 'affection', [176, 468]], // Togepi
    311: ['signal', 'greet', 'cheer', [312]], // Plusle
    312: ['signal', 'watch', 'cheer', [311]], // Minun
    390: ['skip', 'sleep', 'fire', [4, 255]], // Chimchar
    399: ['twig', 'bank', 'wood', [400]], // Bidoof
    446: ['forage', 'gift', 'gift', [300, 417]], // Munchlax
    135: ['signal', 'zigzag', 'signals', [133, 172]], // Jolteon
    136: ['warm', 'forage', 'fire', [133, 37]], // Flareon
    471: ['frost', 'sleep', 'frost', [363, 133]], // Glaceon
    700: ['greet', 'stroll', 'affection', [133, 280]], // Sylveon
    37: ['roots', 'warm', 'fire', [653, 58]], // Vulpix
    155: ['roots', 'warm', 'fire', [4, 255]], // Cyndaquil
    280: ['watch', 'greet', 'affection', [700, 133]], // Ralts
    650: ['forage', 'gift', 'gift', [417, 263]], // Chespin
    827: ['twig', 'hollow', 'object', [300, 509]], // Nickit
    546: ['drift', 'roots', 'flowers', [187, 406]], // Cottonee
    161: ['watch', 'roots', 'sentry', [161]], // Sentret
    261: ['forage', 'twig', 'object', [58, 506]], // Poochyena
    273: ['roots', 'twig', 'object', [43, 540]], // Seedot
    287: ['sleep', 'stroll', 'nap', [470, 831]], // Slakoth
    265: ['flowers', 'roots', 'flowers', [10]], // Wurmple
    387: ['sun', 'bank', 'sun', [152, 470]], // Turtwig
    417: ['gift', 'hollow', 'gift', [417, 650, 25]], // Pachirisu
    427: ['sleep', 'skip', 'greet', [659, 831]], // Buneary
    406: ['flowers', 'sun', 'flowers', [267, 415]], // Budew
    196: ['drift', 'sun', 'sun', [133, 197]], // Espeon
    197: ['signal', 'moon', 'moon', [133, 196]], // Umbreon
    470: ['sun', 'roots', 'sun', [133, 152]], // Leafeon
    7: ['glide', 'bank', 'ripples', [258, 393]], // Squirtle
    158: ['twig', 'wade', 'ripples', [656, 393]], // Totodile
    183: ['float', 'dive', 'float', [194, 258]], // Marill
    270: ['glide', 'float', 'lotus', [271, 272, 595]], // Lotad
    363: ['float', 'bank', 'frost', [471, 86]], // Spheal
    393: ['dive', 'bank', 'ripples', [7, 158]], // Piplup
    60: ['glide', 'shoal', 'chorus', [186]], // Poliwag
    79: ['bank', 'wade', 'shore', [90]], // Slowpoke
    134: ['glide', 'wade', 'shore', [133, 183]], // Vaporeon
    271: ['bank', 'wade', 'rhythm', [270, 272]], // Lombre
    272: ['sing', 'wade', 'rhythm', [271, 270]], // Ludicolo
    341: ['shoal', 'twig', 'object', [258, 557]], // Corphish
    86: ['float', 'glide', 'float', [363]], // Seel
    400: ['twig', 'wade', 'wood', [399]], // Bibarel
    186: ['sing', 'wade', 'chorus', [60, 186]], // Politoed
    116: ['glide', 'circle', 'school', [116]], // Horsea
    118: ['glide', 'float', 'school', [456, 746]], // Goldeen
    170: ['signal', 'dive', 'signals', [170, 171]], // Chinchou
    370: ['circle', 'float', 'school', [370, 116]], // Luvdisc
    456: ['glide', 'signal', 'school', [118, 170]], // Finneon
    90: ['glide', 'shoal', 'shore', [79]], // Shellder
    223: ['glide', 'float', 'rays', [226, 458]], // Remoraid
    458: ['drift', 'float', 'rays', [223]], // Mantyke
    226: ['glide', 'float', 'rays', [223, 458]], // Mantine
    131: ['glide', 'sing', 'wake', [147, 194]], // Lapras
    120: ['float', 'signal', 'signals', [120, 170]], // Staryu
    171: ['dive', 'signal', 'signals', [170]], // Lanturn
    16: ['cruise', 'perch', 'air', [276, 396]], // Pidgey
    267: ['hover', 'coast', 'flowers', [415, 742]], // Beautifly
    333: ['skim', 'perch', 'air', [334]], // Swablu
    396: ['cruise', 'perch', 'air', [16, 276]], // Starly
    415: ['hover', 'coast', 'flowers', [267, 742, 406]], // Combee
    313: ['airglow', 'hover', 'fireflies', [314]], // Volbeat
    314: ['coast', 'airglow', 'fireflies', [313]], // Illumise
    334: ['soar', 'airnote', 'air', [333]], // Altaria
    187: ['drift', 'coast', 'air', [187, 189]], // Hoppip
    189: ['drift', 'coast', 'air', [187]], // Jumpluff
    165: ['coast', 'hover', 'air', [165]], // Ledyba
    198: ['perch', 'airglow', 'object', [509, 827]], // Murkrow
    269: ['lamplight', 'hover', 'air', [267, 313]], // Dustox
    279: ['skim', 'coast', 'air', [278]], // Pelipper
    468: ['soar', 'airheart', 'affection', [176, 175]], // Togekiss
    176: ['airheart', 'hover', 'affection', [175, 468]], // Togetic
    193: ['skim', 'hover', 'shore', [751, 194]], // Yanma
};

export const habits: Readonly<Partial<Record<number, Action>>> = {
    133: 'roots', 194: 'float', 722: 'perch', 25: 'forage', 285: 'hollow',
    258: 'wade', 831: 'sun', 37: 'roots', 270: 'float', 79: 'bank',
    417: 'hollow', 470: 'sun', 197: 'moon', 287: 'roots'
};

export const priorityScenes = {
    'C-P01': { ids: [314, 313], style: 'fireflies' },
    'C-P02': { ids: [311, 312], style: 'cheer' },
    'C-P03': { ids: [226, 223], style: 'rays' },
    'C-P04': { ids: [270, 595], style: 'lotus' },
    'C-P05': { ids: [79, 90], style: 'shore' },
    'C-P06': { ids: [35, 35], style: 'dance' },
    'C-P07': { ids: [272, 271, 270], style: 'rhythm' },
    'C-P08': { ids: [186, 60], style: 'chorus' },
    'C-P09': { ids: [417, 650], style: 'gift' },
    'C-P10': { ids: [133, 134], style: 'affection' },
    'C-P11': { ids: [415, 406], style: 'flowers' },
    'C-P12': { ids: [399, 400], style: 'wood' },
    'C-P13': { ids: [831, 179], style: 'nap' },
    'C-P14': { ids: [39, 517], style: 'lullaby' },
    'C-P15': { ids: [116, 370], style: 'school' }
} as const satisfies Record<string, { ids: readonly number[]; style: Choreography }>;

export const largeSwimmer = (id: number) => id === 131 || id === 226;
export const cozyFlyer = (id: number) => profiles[id] && ['cruise', 'hover', 'skim', 'airglow', 'coast', 'soar', 'drift', 'perch', 'lamplight', 'airheart'].includes(profiles[id]![0]);

type Context = { hour: number; weather: string; habitat?: string; season?: string; berries?: boolean; fullMoon?: boolean; };
export function contextBias(id: number, c: Context, present: readonly number[]): number {
    const night = c.hour >= 20 || c.hour < 5.5;
    const dusk = c.hour >= 17 && c.hour < 21;
    const fair = ['clear', 'breeze', 'partly-cloudy'].includes(c.weather);
    let weight = 1;
    if ([313, 314].includes(id) && night && c.weather !== 'rain') weight = 1.4;
    if (id === 334 && fair) weight = 1.15;
    if (id === 270) weight = c.habitat === 'pond' ? 1.4 : .8;
    if (id === 35 && c.fullMoon && night && fair) weight = 1.3;
    if ([417, 650].includes(id) && c.berries) weight = 1.2;
    if ([133, 194, 722].includes(id)) weight = 1.15;
    if ([152, 470, 387, 287].includes(id) && fair) weight = 1.15;
    if ([4, 37, 136].includes(id) && dusk && fair) weight = 1.16;
    if ([271, 272, 186].includes(id) && (dusk || c.weather === 'drizzle')) weight = 1.25;
    if ([120, 170, 171, 197].includes(id) && night && c.weather !== 'rain') weight = 1.23;
    if ([86, 363, 471].includes(id) && c.season === 'winter') weight = 1.25;
    if ([311, 312, 116, 370, 456, 313, 314].includes(id) &&
        profiles[id]?.[3].some(partner => present.includes(partner))) weight *= 1.2;
    return Math.min(1.5, weight);
}
export function residenceBonus(id: number) {
    if ([270, 131, 226, 223, 458, 287].includes(id)) return 1.25;
    if ([86, 116, 133, 152, 170, 183, 194, 197, 271, 272, 313, 314, 370, 417, 456, 470, 650, 722].includes(id)) return 1.20;
    return profiles[id] ? 1.15 : 1;
}
