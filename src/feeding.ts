import type { Resident } from './behaviour.js';
import type { Drawing } from './assets.js';
import { branches } from './orchard.js';
import { clamp, type MapData, type Point } from './types.js';

type Style = 'paws' | 'gnaw' | 'peck' | 'muzzle' | 'graze' | 'nip' | 'gulp' | 'tail' | 'claws' | 'native';
// Offsets are measured in original sheet pixels from the foot anchor. Zero reach
// uses the front row. Beats are seconds from the start of the pickup.
// A positive reach uses the profile facing the branch.
type Bite = [style: Style, beats: number[], reach: number, height: number, chewFrame?: number, rise?: number, extend?: number];
export const bites: Partial<Record<number, Bite>> = {
    1: ['graze', [1.07, 1.71], 9, 4, 1, -1],                 // Bulbasaur
    4: ['paws', [.96, 1.49], 0, 9, 1, -1],                   // Charmander
    7: ['paws', [1.04, 1.62], 0, 7, 3, 1],                   // Squirtle
    10: ['nip', [.94, 1.29, 1.7], 9, 5, 1, -1],              // Caterpie
    25: ['native', [.94, 1.56], 0, 8],                       // Pikachu
    35: ['paws', [1.08, 1.6], 0, 5],                         // Clefairy
    37: ['muzzle', [.98, 1.57], 8, 7, 1, -1],                // Vulpix
    39: ['gulp', [1.39], 0, 4, 1, 1],                        // Jigglypuff
    43: ['nip', [.95, 1.4], 0, 4, 1],                        // Oddish
    54: ['paws', [1.11, 1.76], 0, 6, 1],                     // Psyduck
    58: ['muzzle', [1.04, 1.55], 11, 12, 1, 1],              // Growlithe
    60: ['gulp', [1.19], 0, 7, 1],                           // Poliwag
    79: ['muzzle', [1.18, 1.78], 11, 5, 1, -1],              // Slowpoke
    86: ['muzzle', [1.12, 1.68], 10, 6, 1, 1],               // Seel
    133: ['muzzle', [.93, 1.53], 9, 6, 1],                   // Eevee
    134: ['muzzle', [1.04, 1.63], 11, 11, 1],                // Vaporeon
    135: ['muzzle', [.86, 1.26, 1.67], 12, 11, 1, -2],       // Jolteon
    136: ['tail', [.99, 1.54], 10, 8, 1],                    // Flareon
    152: ['graze', [1.05, 1.69], 8, 6, 3, -1],               // Chikorita
    155: ['muzzle', [.94, 1.6], 8, 11, 1, -2],               // Cyndaquil
    158: ['gulp', [1.06], 0, 7, 1],                          // Totodile
    161: ['paws', [.89, 1.32, 1.69], 0, 16, 2],              // Sentret
    172: ['gnaw', [.84, 1.14, 1.5], 0, 5, 1],                // Pichu
    175: ['paws', [1.09, 1.65], 0, 6, 1, 1],                 // Togepi
    179: ['graze', [1.13, 1.73], 9, 4, 4, -1],               // Mareep
    183: ['paws', [1.01, 1.5], 0, 8, 1],                     // Marill
    186: ['gulp', [1.32], 0, 10],                            // Politoed
    194: ['gulp', [1.35], 0, 7, 1, 2],                       // Wooper
    196: ['tail', [1.02, 1.58], 11, 11, 1],                  // Espeon
    197: ['muzzle', [1.08, 1.67], 11, 9, 1],                 // Umbreon
    252: ['paws', [.92, 1.42], 0, 9, 1],                     // Treecko
    255: ['peck', [.81, 1.19, 1.61], 7, 7, 4, 1],            // Torchic
    258: ['gulp', [1.23], 0, 4, 1],                          // Mudkip
    261: ['muzzle', [.88, 1.47], 9, 11, 1, -1],              // Poochyena
    263: ['tail', [.84, 1.2, 1.58], 10, 5],                  // Zigzagoon
    265: ['nip', [.91, 1.33, 1.68], 10, 5, 1, -2],           // Wurmple
    270: ['peck', [1.1, 1.7], 5, 4],                         // Lotad
    271: ['paws', [.96, 1.58], 0, 6, 1],                     // Lombre
    272: ['gulp', [1.15], 0, 8, 1, 1],                       // Ludicolo
    273: ['nip', [1, 1.47], 0, 4, 1],                        // Seedot
    280: ['paws', [1.12, 1.69], 0, 5, 1],                    // Ralts
    285: ['nip', [1.13, 1.65], 0, 4, 1, -1],                 // Shroomish
    287: ['graze', [1.2, 1.79], 11, 10, 1],                  // Slakoth
    300: ['tail', [.93, 1.46], 8, 4, 1, -1],                 // Skitty
    311: ['gnaw', [.85, 1.18, 1.59], 0, 4, 1, 1],            // Plusle
    312: ['gnaw', [.91, 1.26, 1.56], 0, 4, 1],               // Minun
    341: ['claws', [.94, 1.67], 0, 4, 1, 2],                 // Corphish
    363: ['gulp', [1.36], 0, 3, 1],                          // Spheal
    387: ['graze', [1.16, 1.74], 10, 5, 1],                  // Turtwig
    390: ['paws', [.9, 1.24, 1.66], 0, 8],                   // Chimchar
    393: ['peck', [.93, 1.35, 1.73], 6, 10, 1, -1],          // Piplup
    399: ['gnaw', [.89, 1.19, 1.53], 0, 4, 1],               // Bidoof
    400: ['gnaw', [.92, 1.28, 1.62], 0, 5, 1, 1],            // Bibarel
    403: ['muzzle', [.98, 1.49], 10, 7, 1],                  // Shinx
    406: ['nip', [.99, 1.44], 0, 4, 1],                      // Budew
    417: ['gnaw', [.8, 1.1, 1.45], 0, 6, 1],                 // Pachirisu
    427: ['paws', [.96, 1.55], 0, 8, 1],                     // Buneary
    446: ['gulp', [1.02], 0, 7, 1],                          // Munchlax
    470: ['tail', [1.08, 1.71], 10, 9, 1],                   // Leafeon
    471: ['muzzle', [1.09, 1.66], 11, 10, 1],                // Glaceon
    501: ['paws', [1.03, 1.61], 0, 9, 1],                    // Oshawott
    506: ['muzzle', [.86, 1.23, 1.58], 7, 6],                // Lillipup
    509: ['paws', [1.06, 1.65], 0, 6, 1, 1],                 // Purrloin
    517: ['nip', [1.07, 1.65], 7, 5, 1],                     // Munna
    540: ['nip', [.87, 1.3, 1.63], 9, 4, 1, -1],             // Sewaddle
    543: ['nip', [.94, 1.22, 1.61], 10, 3, 1],               // Venipede
    546: ['nip', [.98, 1.41], 0, 4, 1, 1],                   // Cottonee
    548: ['nip', [1.09, 1.61], 0, 5, 1],                     // Petilil
    557: ['claws', [1.06, 1.75], 0, 5, 1],                   // Dwebble
    580: ['peck', [.88, 1.29, 1.74], 8, 14, 1, 1],           // Ducklett
    585: ['graze', [1.12, 1.72], 9, 10, 1, -2],              // Deerling
    590: ['nip', [1.1, 1.57], 0, 3, 1],                      // Foongus
    595: ['nip', [.83, 1.14, 1.48], 6, 3, 1],                // Joltik
    610: ['paws', [1.04, 1.52], 0, 6],                       // Axew
    650: ['paws', [.92, 1.31, 1.62], 0, 8, 1],               // Chespin
    653: ['native', [.97, 1.59], 0, 8],                      // Fennekin
    656: ['gulp', [1.16], 0, 6, 1],                          // Froakie
    659: ['gnaw', [.88, 1.21, 1.54], 0, 5, 1],               // Bunnelby
    664: ['nip', [.9, 1.28, 1.68], 0, 5, 1],                 // Scatterbug
    672: ['graze', [1.07, 1.68], 11, 6, 1, -1],              // Skiddo
    674: ['paws', [1.12, 1.63], 0, 9, 1],                    // Pancham
    677: ['paws', [1.13, 1.7], 0, 5, 1],                     // Espurr
    700: ['tail', [1.03, 1.6], 9, 9, 1, -1],                 // Sylveon
    704: ['gulp', [1.42], 0, 4, 1, 2],                       // Goomy
    736: ['nip', [.85, 1.2, 1.52], 10, 4, 1],                // Grubbin
    744: ['muzzle', [.9, 1.44], 10, 7, 1, 1],                // Rockruff
    751: ['nip', [1.06, 1.56], 0, 8, 1],                     // Dewpider
    753: ['claws', [1.02, 1.72], 0, 7, 1],                   // Fomantis
    755: ['nip', [1.09, 1.67], 0, 4, 1],                     // Morelull
    767: ['nip', [.84, 1.17, 1.5], 9, 4, 1],                 // Wimpod
    827: ['tail', [.9, 1.51], 9, 7, 1],                      // Nickit
    831: ['graze', [1.16, 1.78], 10, 4, 4, -1],              // Wooloo
    840: ['nip', [1.08, 1.63], 0, 6, 1, 2]                   // Applin
};

const ease = (n: number) => { const p = clamp(n, 0, 1); return p * p * (3 - 2 * p); };
const pulse = (t: number, at: number, span: number) => Math.cos(clamp((t-at)/span, -1, 1) * Math.PI/2) ** 2;

// Keep the orchard transaction separate from the visible bites. The same
// choreography works for a branch, a dropped berry and a friend's offering.
export function feedingPose(a: Resident, map: MapData, t: number) {
    const snack = a.snack!;
    const [x,y] = map.berries[snack.tree], [bx,by] = branches[snack.slot];
    const origin = snack.origin ?? { x: x + bx, y: y + by };
    const [style, beats, reach, height, chew = 0, rise = 0, extend = 0] = bites[a.species.id] ?? ['paws', [.98, 1.53], 0, a.species.size * .4];
    const side = origin.x < a.x ? -1 : 1;
    const last = beats.at(-1)!;
    const count = beats.filter(b => b <= t).length;
    const bite = Math.max(...beats.map(b => pulse(t, b, beats.length === 3 ? .16 : .245)));
    const catchFruit = pulse(t, .54, .38);
    const swallow = pulse(t, last + .33, .29);
    const peck = style === 'peck', low = style === 'graze', paws = style === 'paws' || style === 'gnaw';
    const lean = reach ? side * ((peck ? 2 : 1) * bite + catchFruit) :
        style === 'claws' ? 1 - 2 * ease((t-1.08)/.36) : 0;
    const lift = (style === 'gulp' ? 2 : 1) * swallow - (peck ? 2 : 1) * bite - (low ? 2 : 1) * catchFruit;
    const frame = style === 'native' ? t < .92 ? 0 : t < 1.2 ? 1 : t < 1.52 ? 2 : t < 1.9 ? 3 : 0 :
        bite > .27 || (style === 'tail' && swallow > .4) ? chew : 0;
    const grip = Math.min(ease((t - .47) / .34), 1 - ease((t - last) / .28));
    const mouthX = side * (reach + (frame ? extend : 0));
    const mouthY = height + (frame ? rise : 0);
    const holding = 1 - bite;
    // A quick toss before a gulp, a low reach for grazing, and a slight
    // side-to-side transfer when taking alternate bites with both claws.
    const toss = style === 'gulp' ? 2 * pulse(t, last - .19, .23) : 0;
    const handX = style === 'claws' ? (count ? 4 : -4) : style === 'native' && a.species.id === 25 ? -1 :
        style === 'gnaw' ? side * (count % 2 ? 1 : -1) : 0;
    const dx = mouthX + holding * (reach ? side * (peck ? 1 : .45) : handX);
    const dy = mouthY + .5 + toss - holding * (peck || paws ? 1.5 : low ? .5 : .65) - (1 - grip) * (paws ? 2 : 0);
    return { origin, dir: reach ? side > 0 ? 2 : 6 : 0, frame, native: style === 'native', lean, lift,
        dx, dy, count, beats, age: t, side, kind: snack.kind };
}

// Pin the middle of the fruit to a painted pixel of this exact drawing.
// Transparent padding, outstretched tails and ears are poor size estimates.
const grips = new WeakMap<HTMLImageElement, Map<number, Point>>();
export function berryGrip(art: Drawing, id: number, dir: number, frame: number, sole: number) {
    const { image, frame: sheet } = art;
    let frames = grips.get(image);
    if (!frames) grips.set(image, frames = new Map());
    const key = dir * sheet.frames + frame;
    const cached = frames.get(key);
    if (cached) return cached;
    const [, , reach, height] = bites[id] ?? ['paws', [], 0, 6];
    const sign = dir <= 3 ? 1 : -1;
    const back = dir >= 3 && dir <= 5;
    const side = dir === 0 ? 0 : back ? 1 : dir % 2 ? .75 : 1;
    const goal = {
        x: sheet.anchorX + Math.round(sign * side * (reach || Math.max(4, height * .74))),
        y: sole - height + (back ? -1 : 1)
    };
    const grip = { ...goal };
    const tile = document.createElement('canvas');
    tile.width = sheet.w;
    tile.height = sheet.h;
    const c = tile.getContext('2d');
    if (c) {
        c.drawImage(image, frame * sheet.w, dir * sheet.h, sheet.w, sheet.h, 0, 0, sheet.w, sheet.h);
        try {
            const pixels = c.getImageData(0, 0, sheet.w, sheet.h).data;
            let best = Infinity;
            for (let y = 0; y < sheet.h; y++) for (let x = 0; x < sheet.w; x++) {
                if (pixels[4 * (y * sheet.w + x) + 3] < 160) continue;
                // Seen from behind, only a little fruit should peek out
                // around the shoulder on the far side of the silhouette.
                const edge = back && pixels[4 * (y * sheet.w + x + sign) + 3] < 160;
                const d = (x - goal.x) ** 2 + 2 * (y - goal.y) ** 2 + (back && !edge ? 48 : 0);
                if (d < best) { best = d; grip.x = x; grip.y = y; }
            }
        } catch { /* Restricted image access still leaves the species-specific grip. */ }
    }
    frames.set(key, grip);
    return grip;
}

export function drawBites(c: CanvasRenderingContext2D, art: CanvasImageSource, map: MapData,
        pose: ReturnType<typeof feedingPose>, foot: Point) {
    const { origin, beats, age, dx, dy, side, count, kind } = pose;
    const [sx,sy,sw,sh] = map.atlas['ripe' + kind].base;
    const endX = foot.x + dx, endY = foot.y - dy;
    if (count < beats.length) {
        const u = ease((age - .06) / .54);
        const arc = Math.min(7, 2 + Math.hypot(endX-origin.x, endY-origin.y) * .19);
        const x = origin.x + (endX - origin.x) * u;
        const y = origin.y + (endY - origin.y + sh / 2) * u - arc * 4 * u * (1-u);
        // Leave the original skin and highlight intact on the uneaten side.
        // Recede toward the stem in single pixels rather than scaling the fruit.
        const cut = Math.floor(count * (sh - 1) / beats.length);
        // Bring the remaining piece back up to the lips after each bite.
        const raise = count ? cut / 2 * ease((age - beats[count - 1]) / .18) : 0;
        const left = Math.round(x - sw/2), top = Math.round(y - sh + 1 - raise);
        if (!cut) c.drawImage(art, sx, sy, sw, sh, left, top, sw, sh);
        else for (let i=0; i<sw; i++) {
            const notch = Math.min(sh - 1, cut + ((i + count) % 3 === 0 ? 1 : 0));
            c.drawImage(art, sx+i, sy+notch, 1, sh-notch, left+i, top+notch, 1, sh-notch);
        }
    }
    const alpha = c.globalAlpha;
    for (let i=0; i<count; i++) {
        const u = (age - beats[i]) / .41;
        if (u >= 1) continue;
        c.globalAlpha = alpha * (1-u);
        for (const sign of [-1,1]) {
            c.fillStyle = sign === side ? '#fff1be' : ['#7ba7e5','#f39997','#f6cd61','#df6c5a'][kind];
            c.fillRect(Math.round(endX + sign * (2+4*u)), Math.round(endY + 10*u*u - (sign === side ? 8 : 5)*u), 1, 1);
        }
    }
    c.globalAlpha = alpha;
}
