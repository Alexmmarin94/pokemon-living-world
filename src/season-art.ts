import { Random } from './random.js';
import type { Season } from './seasons.js';
import type { MapData } from './types.js';
import type { World } from './world.js';

type Ctx = CanvasRenderingContext2D;
// Remap only the authored landscape inks. Preserve the walking surfaces,
// transparent leaf contours, wood, outlines, water, fruit and resident palettes.
const meadow = [0x8bb997, 0x739e85, 0x74a785, 0xaec6a2, 0x58906e, 0x91b38c, 0x59734f];
const blades = [0x315e4b, 0x3c7353, 0x508a5f, 0x89ab72, 0x6fa27c, 0xa5bb81];
const crown = [0x304c43, 0x405d4b, 0x557c57, 0x78985d, 0xa2b579, 0xbdc390];
const seasonal = {
    spring: {
        meadow: [0x9aca8a, 0x79ab7e, 0x83b67e, 0xc3d993, 0x649966, 0x96be7d, 0x54835e],
        blades: [0x37634a, 0x458151, 0x6ca550, 0xaccc72, 0x99c57a, 0xc4d982],
        crown: [0x32564a, 0x446950, 0x5d915a, 0x8bb65e, 0xb9d582, 0xd5e49b],
        accent: [0x644356, 0x834f62, 0xb76e81, 0xe59a9d, 0xffc7bb, 0xffe6d3]
    },
    autumn: {
        meadow: [0xa4b68a, 0x849b78, 0x90a17c, 0xc6cb96, 0x6a8566, 0xa4ad7e, 0x656e53],
        blades: [0x415948, 0x596f50, 0x788856, 0xb1af6d, 0x9fa65e, 0xd2c687],
        crown: [0x464c47, 0x636348, 0x90804f, 0xbda05b, 0xdfbb75, 0xebd499],
        accent: [0x4b444a, 0x6e5150, 0x965e50, 0xbc7958, 0xde986a, 0xf1ba85]
    },
    winter: {
        meadow: [0xc1d6dc, 0x9bb7c8, 0xaec7d3, 0xe0eaec, 0x90adbb, 0xb3cad1, 0x829cab],
        blades: [0x445f6c, 0x527783, 0x68939b, 0xd4e5e6, 0xb0cad4, 0xf3f4ea],
        crown: [0x33485b, 0x415c6b, 0x5f8388, 0x93b0ba, 0xd3e3ed, 0xf8f8ef],
        accent: [0x35485a, 0x405e67, 0x577d80, 0x709a9e, 0xc3dce6, 0xf2f5ef]
    }
};

export function recolor(image: CanvasImageSource, width: number, height: number, season: Season, accent = false) {
    const result = document.createElement('canvas');
    result.width = width;
    result.height = height;
    const c = result.getContext('2d')!;
    c.drawImage(image, 0, 0);
    if (season === 'summer') return result;
    const palette = seasonal[season], inks = new Map<number, number>();
    const replace = (keys: number[], colors: number[]) => keys.forEach((key, i) => inks.set(key, colors[i]));
    replace(meadow, palette.meadow);
    replace(blades, palette.blades);
    replace(crown, accent ? palette.accent : palette.crown);
    if (season === 'winter') {
        replace([0xd9c99a, 0xc5b581, 0xe9dcb6, 0xdeb4a4, 0xc29281], [0xccbdac, 0xb2a193, 0xeee1cb, 0xe4e8e4, 0xaa9291]);
        replace([0x37602a, 0x318b43, 0x76bc52, 0x377635], [0x426674, 0x6499a0, 0xbcdcd7, 0x5c8793]);
        replace([0x9cb4de, 0xbdcde6], [0xbbd8e6, 0xf0f6f7]);
    }
    const pixels = c.getImageData(0, 0, width, height), d = pixels.data;
    for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        const key = d[i] << 16 | d[i + 1] << 8 | d[i + 2];
        let value = inks.get(key);
        if (value === undefined) continue;
        // Snow catches first along the upper silhouette of each tuft of foliage.
        if (season === 'winter' && crown.includes(key) && (!d[i - width * 8 + 3] || !d[i - width * 4 + 3]))
            value = key === 0x405d4b ? 0x92adbd : 0xe3eff0;
        d[i] = value >> 16;
        d[i + 1] = (value >> 8) & 255;
        d[i + 2] = value & 255;
    }
    c.putImageData(pixels, 0, 0);
    return result;
}

export function accentTree(x: number, y: number) {
    return (x * 17 + y * 31 + Math.floor(x / 8)) % 11 < 4;
}

// Bake the litter below the feet and the trunks, never on a resident.
export function seasonFloor(c: Ctx, map: MapData, seed: number, season: Season) {
    if (season === 'summer' || season === 'winter') return;
    const rng = new Random(seed ^ 0x12d09), pink = season === 'spring';
    for (const tree of map.props) {
        if (tree.k !== 'tree' || (pink && !accentTree(tree.x, tree.y))) continue;
        for (let i = 0; i < (pink ? 14 : 9); i++) {
            const x = tree.x + rng.int(47) - 23, y = tree.y + rng.int(20) - 6;
            if (map.grid[Math.floor(y / map.cell)]?.[Math.floor(x / map.cell)] !== 'g') continue;
            c.fillStyle = pink ? '#da9390' : '#897651';
            c.fillRect(x, y, 2, 1);
            c.fillStyle = pink ? '#ffdbcc' : i % 2 ? '#e5b967' : '#c17f55';
            c.fillRect(x + i % 2, y - 1, pink ? 1 : 2, 1);
        }
    }
}

export function seasonalAir(c: Ctx, w: World, t: number, reduced: boolean) {
    if (w.cfg.ambient <= 0 || reduced) return;
    const { from, to, mix } = w.env.season.blend;
    const { cloud, rain } = w.env.current;
    for (const [season, amount] of [[from, 1 - mix], [to, mix]] as const) {
        if (!amount || season === 'summer') continue;
        const snow = season === 'winter', petals = season === 'spring';
        const n = snow ? 34 : petals ? 13 : 10;
        const wind = w.env.windDistance;
        const visibility = snow ? .45 + cloud * .4 : .82 - rain * .54;
        for (let i = 0; i < n; i++) {
            const u = (t / (snow ? 22 + i % 10 : 10 + i % 7) + i * .618) % 1;
            const fall = u * (snow ? 320 : 67);
            const wave = Math.sin(i * 3.7 + t * (snow ? .62 : 1.15));
            const x = Math.round(((i * 181 + 37 + wind * 1.8 + (snow ? 0 : u * 35) + wave * 6) % 534) - 11);
            const y = Math.round((snow ? -10 : (i * 107) % 255 - 6) + fall + (snow ? 0 : Math.cos(t * 2 + i)));
            c.globalAlpha = visibility * amount * Math.min(1, u * 6, (1 - u) * 5) * (w.cfg.rest ? .65 : 1);
            c.fillStyle = snow ? '#f5fcff' : petals ? '#ffe4d5' : '#e5b267';
            c.fillRect(x, y, snow && i % 4 ? 1 : 2, 1);
            if (snow && i % 4) continue;
            c.fillStyle = snow ? '#cce4fa' : petals ? '#f69aa9' : i % 2 ? '#b67553' : '#ae8850';
            c.fillRect(x + (wave > 0 ? 1 : 0), y + 1, snow || petals ? 1 : 2, 1);
        }
    }
    c.globalAlpha = 1;
}
