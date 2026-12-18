import type { Landscape } from './landscape.js';
import { Daylight, daylight, mask } from './daylight.js';
import { Random } from './random.js';
import { clamp, type MapData } from './types.js';
import type { World } from './world.js';
type Ctx = CanvasRenderingContext2D;
function dots(c: Ctx, col: string, x: number, y: number, w = 1, h = 1) {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), w, h);
}
const keys = [
    [0, 51, 83, 129, .69], [4, 52, 86, 136, .69], [5.3, 96, 98, 148, .66], [6.5, 222, 160, 156, .46],
    [8, 255, 222, 174, .22], [11, 255, 252, 226, .05], [14, 255, 248, 213, .07],
    [16.5, 255, 223, 164, .21], [18.1, 241, 165, 127, .42], [19.4, 166, 135, 172, .56], [21, 79, 96, 152, .66], [24, 51, 83, 129, .69]
];
// Stagger nearby lights so a dark pause for one insect can coincide
// with a neighbor's flash. A smaller glint breaks up each long pulse.
export function fireflyGlow(t: number, phase: number, i: number) {
    const beat = t * (1.68 + Math.floor(i / 3) % 4 * .2) + i * 2.4;
    const wave = Math.sin(beat + .64 * Math.sin(t * .67 + phase));
    const u = clamp((wave + .68) / 1.36, 0, 1);
    const glint = .78 + .22 * Math.sin(beat * 2 + t * .6 + phase);
    return u * u * (3 - 2 * u) * glint;
}

// Keep flying through the dark part of the pulse.
export function firefly(t: number, phase: number, i: number) {
    const s = t * (.64 + i % 5 * .06) + phase;
    return {
        x: Math.sin(s * .53) * 10 + Math.cos(s * 1.48) * 3,
        y: Math.cos(s * .87) * 6 + Math.sin(s * 1.92) * 1.6,
        glow: fireflyGlow(t, phase, i)
    };
}
export function light(hour: number) {
    const next = keys.findIndex(k => k[0] > hour), i = next < 0 ? keys.length - 2 : Math.max(0, next - 1);
    const a = keys[i], b = keys[i + 1];
    let t = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
    t = t * t * (3 - 2 * t);
    const rgb = a.slice(1, 4).map((v, j) => Math.round(v + (b[j + 1] - v) * t));
    return {
        rgb: 'rgb(' + rgb.join(',') + ')', amount: a[4] + (b[4] - a[4]) * t, night: clamp((Math.cos(hour * Math.PI / 12) + .05) * 1.3, 0, 1)
    };
}
export class Atmosphere {
    reducedMotion = false;
    private motes: {
        x: number;
        y: number;
        k: number;
    }[];
    private waves: {
        x: number;
        y: number;
        k: number;
    }[];
    private daylight: Daylight;
    private lamplight: HTMLCanvasElement;
    private moonlight: HTMLCanvasElement;
    constructor(_ctx: Ctx, map: MapData, seed: number, private landscape: Landscape) {
        const r = new Random((seed ^ 88213) >>> 0);
        this.motes = Array.from({ length: 64 }, () => ({ x: r.between(0, 512), y: r.between(0, 300), k: r.between(0, 100) }));
        this.waves = [];
        for (let i = 0; i < 2000 && this.waves.length < 115; i++) {
            const x = r.int(510), y = r.int(300);
            if (!(x >= map.deck[0] - 7 && x <= map.deck[0] + map.deck[2] && y >= map.deck[1] && y <= map.deck[1] + map.deck[3]) && map.water[y]?.some(([a, b]) => x > a + 5 && x < b - 9))
                this.waves.push({ x, y, k: r.between(0, 100) });
        }
        this.daylight = new Daylight(seed);
        this.lamplight = mask(66, 66, '#ffd38c', (x,y) => Math.max(0, 1-Math.hypot(x-33,y-33)/32)**2*.70);
        this.moonlight = mask(90, 42, '#b9c9de', (x,y) => Math.max(0, 1-((x-45)/44)**2-((y-21)/20)**2)*.18);
    }
    groundLight(c: Ctx, w: World, t: number) {
        this.daylight.ground(c, w, t);
        const night=light(w.env.hour).night, clear=(1-w.env.current.cloud)*(1-w.env.current.rain);
        if(night>0) {
            c.globalAlpha=night*clear;c.drawImage(this.moonlight,172,159);c.drawImage(this.moonlight,61,104);c.globalAlpha=1;
        }
    }
    surface(c: Ctx, w: World, t: number, night: number) {
        const amp = w.cfg.ambient * (this.reducedMotion ? .24 : 1);
        const env = w.env;
        const visible = .32 + .68 * amp;
        const { cloud, rain, fog } = env.current;
        const shine = daylight(env.hour, cloud, rain, fog, amp).sun;
        const strip = 365 + (env.hour - 12) * 7 + 6 * Math.sin(t * .068);
        c.save(); c.clip(this.landscape.clip);
        for (const q of this.waves) {
            const depth = this.landscape.water.at(q.x, q.y);
            const flow = q.y > 208 || q.y < 76;
            const s = Math.sin(t * (flow ? .75 : depth < 8 ? .36 : .47) + q.k + Math.sin(q.y * .036 + t * .09));
            if (s < .17)
                continue;
            c.globalAlpha = clamp((s - .12) * .48 * visible, 0, 1);
            const x = q.x + Math.round(Math.sin(t * .19 + q.k) * 2);
            dots(c, night > .35 ? '#acc5e6' : '#bdcde6', x, q.y, 2 + Math.floor(s * 4));
            if (s > .83)
                dots(c, '#e1ead5', x + 2, q.y - 1, 2);
            // A broken sun path on the water. Only crests catch the light.
            const distance = Math.abs(x - strip - (q.y - 150) * .27);
            if (shine > 0 && distance < 34 && s > .65) {
                c.globalAlpha = shine * (1 - distance / 53) * (s - .65) * 2.7;
                dots(c, '#ffe4a3', x - 1, q.y, 7);
                dots(c, '#fff9df', x + 1, q.y, 3);
                if (s > .94)
                    dots(c, '#fffff5', x + 2, q.y - 1, 1, 3);
            }
        }
        c.globalAlpha = 1;
        c.restore();
        const [fx, fy, fw, fh] = w.map.waterfall;
        for (let j = 0; j < fw; j++) {
            const px = fx + j - Math.floor(fw / 2), shift = (t * (4 + j % 3) + j * 5) % 11;
            if (j % 3 !== 0)
                dots(c, j % 2 ? '#8ba4de' : '#acc5e6', px, fy + 2, 1, fh - 3 - j % 3);
            dots(c, j % 3 ? '#dee6ee' : '#bdcde6', px, fy + shift + 2, 1, 3 + j % 3);
            dots(c, j % 2 ? '#dee6ee' : '#acc5e6', px, fy + fh - 1 + Math.sin(t * 1.6 + j) * 1.4, 2, 2);
        }
        c.save();c.clip(this.landscape.clip);
        if (night > .45 && env.current.cloud < .7) {
            for (let i = 0; i < 10; i++) {
                const p = this.waves[i * 3];
                const glint = Math.sin(t * .39 + p.k);
                if (glint > .7) {
                    c.globalAlpha = (glint - .68) * night;
                    dots(c, '#e7e9be', p.x, p.y, 3);
                    dots(c, '#d7ebd8', p.x + 1, p.y - 1, 1, 3);
                }
            }
            c.globalAlpha = 1;
        }
        if (night > .15) for (const p of this.waves) {
            const distance=Math.abs(p.x-389-(p.y-150)*.12),crest=Math.sin(t*.47+p.k+Math.sin(p.y*.036+t*.09));
            if(distance<18 && crest>.3){c.globalAlpha=night*(1-cloud)*(1-rain)*(1-fog)*(crest-.3)*.65;dots(c,'#d0dce5',p.x,p.y,5);}
        }
        c.restore();
    }
    finish(c: Ctx, w: World, t: number, l: ReturnType<typeof light>, clock = w.time) {
        const e = w.env, ambient = w.cfg.ambient * (this.reducedMotion ? .24 : 1), rain = e.current.rain, wind = e.wind();
        const { from, to, mix } = e.season.blend;
        const summer = (from === 'summer' ? 1 - mix : 0) + (to === 'summer' ? mix : 0);
        const winter = (from === 'winter' ? 1 - mix : 0) + (to === 'winter' ? mix : 0);
        const drift = this.reducedMotion ? 0 : e.windDistance + (t - e.animationTime) * wind;
        c.globalCompositeOperation = 'multiply';
        c.globalAlpha = l.amount;
        c.fillStyle = l.rgb;
        c.fillRect(0, 0, 512, 300);
        c.globalAlpha = .12 * e.current.cloud + .10 * rain;
        c.fillStyle = '#849ab3';
        c.fillRect(0, 0, 512, 300);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        if (l.night > .1) {
            c.globalAlpha = .105 * l.night;
            c.fillStyle = '#293d6a';
            c.fillRect(0, 0, 512, 300);
            c.globalAlpha = 1;
        }
        this.daylight.draw(c, w, t, drift);
        const gloaming = Math.max(0, 1 - Math.min(Math.abs(e.hour - 6), Math.abs(e.hour - 18.6)) / 1.8);
        if (gloaming > 0) {
            c.fillStyle = '#ffa080';
            c.globalAlpha = .135 * gloaming;
            c.fillRect(0, 0, 512, 300);
            c.globalAlpha = 1;
        }
        const lamp = clamp(l.night * 2.4, 0, 1);
        if (lamp > 0) {
            c.globalAlpha = lamp * (.94 + .06 * Math.sin(t * .93));
            c.drawImage(this.lamplight, 292, 96);
            dots(c, '#ffecae', 324, 128, 3, 3);
            c.save();c.clip(this.landscape.clip);
            for (let i = 0; i < 12; i++) {
                c.globalAlpha = lamp * (.60 - i * .04) * (1-rain*.5);
                dots(c, '#ffd390', 324 + Math.sin(t * .47 + i * .29) * 2, 158 + 2 * i, 3 + i % 2);
            }
            c.restore();c.globalAlpha = 1;
        }
        const flightTime = clock * (this.reducedMotion ? .28 : 1);
        const night = l.night > .2;
        const count = night ? 16 + summer * 6 - winter * 7 : 16 + summer * 13 - winter * 12;
        for (let i = 0; i < Math.floor(count * ambient); i++) {
            const p = this.motes[i];
            if (night) {
                const bug = firefly(flightTime, p.k, i);
                if (!bug.glow) continue;
                // Stagger the home patches across the pond, path and woods
                // even in winter, when there are fewer insects.
                const fx = 35 + (i * 3 % 5 + p.x / 512) * 88 + bug.x;
                const fy = 36 + (i % 3 + p.y / 300) * 76 + bug.y;
                const pulse = bug.glow * l.night * (1 - rain * .74);
                c.globalAlpha = pulse ** 2 * .23;
                dots(c, '#e4ee84', fx - 2, fy, 5, 1);
                dots(c, '#e4ee84', fx, fy - 2, 1, 5);
                c.globalAlpha = pulse * .43;
                dots(c, '#cadb86', fx - 1, fy - 1, 3, 3);
                c.globalAlpha = pulse;
                dots(c, '#fff8bc', fx, fy);
                continue;
            }
            const phase = t * (.15 + (i % 4) * .03) + p.k;
            const x = (p.x + Math.sin(phase * .42) * 6 + t * .23 + drift * .12) % 512, y = p.y + Math.sin(phase * .53) * 3;
            const glow = Math.sin(phase * .87);
            if (rain < .1 && glow > .48) {
                c.globalAlpha = (glow - .4) * .65;
                dots(c, i % 5 ? '#f4e3a9' : '#bdad6b', x, y, i % 5 ? 1 : 2);
            }
        }
        c.globalAlpha = 1;
        if (summer && ambient > 0 && rain < .6) {
            const branches = [[37, 87], [118, 46], [99, 90], [245, 254], [461, 242], [272, 55]];
            for (let i = 0; i < branches.length; i++) {
                const span = 38 + i * 3, age = (t + i * 17.3) % span;
                if (age > 6.5)
                    continue;
                const u = age / 6.5, [bx, by] = branches[i];
                const xx = bx + u * (8 + 10 * wind) + Math.sin(age * 2 + i) * 3, yy = by + u * 18;
                c.globalAlpha = Math.min(1, Math.min(u * 8, (1 - u) * 7)) * .84 * summer;
                dots(c, '#849659', xx, yy, 2, 1);
                dots(c, '#b3b76d', xx + (Math.sin(age * 3) > 0 ? 1 : 0), yy - 1, 2);
            }
            c.globalAlpha = 1;
        }
        if (ambient > 0 && rain > .04) {
            for (let i = 0; i < Math.min(62, Math.round(rain * 46 * ambient)); i++) {
                const p = this.motes[i], speed = 96 + i % 7 * 4;
                const x = (p.x + t * 16 + drift * 5) % 514, y = (p.y + t * speed) % 306 - 5;
                c.globalAlpha = (.30 + .19 * rain) * (1 - winter);
                dots(c, '#d5e7ff', x, y, 1, 3);
                dots(c, '#d5e7ff', x - 1, y - 3, 1, 3);
                if (winter) {
                    c.globalAlpha = winter * .75;
                    dots(c, '#f2f7ff', (p.x + drift * 2 + Math.sin(t * .7 + i) * 5) % 512,
                        (p.y + t * (10 + i % 4)) % 302, i % 3 ? 1 : 2, 1);
                }
            }
            c.save();c.clip(this.landscape.clip);
            for (let i = 0; i < Math.ceil(rain * 11 * ambient); i++) {
                const p = this.waves[i * 5], f = (t * .65 + p.k) % 1;
                if (f > .65)
                    continue;
                c.globalAlpha = (.65 - f) * .64 * (1 - winter);
                this.ring(c, p.x, p.y, 1 + f * 7, '#c9e5d7');
            }
            c.restore();
        }
        c.globalAlpha = 1;
    }
    ring(c: Ctx, x: number, y: number, r: number, col: string) {
        r = Math.max(1, Math.round(r));
        const hy = Math.max(1, Math.round(r * .35)), hw = Math.max(1, Math.round(r * .46));
        dots(c, col, x - hw, y - hy, hw * 2 + 1);
        dots(c, col, x - hw, y + hy, hw * 2 + 1);
        dots(c, col, x - r, y, 2);
        dots(c, col, x + r - 1, y, 2);
        if (hy > 1) {
            dots(c, col, x - r + 2, y - hy + 1, 2);
            dots(c, col, x + r - 3, y + hy - 1, 2);
        }
    }
    effects(c: Ctx, w: World, front: boolean, fraction = 0) {
        c.save();if(!front)c.clip(this.landscape.clip);
        for (const v of w.fx.items) {
            const f = Math.min(1, (v.age + fraction * .125) / v.life), x = v.x, y = v.y;
            if (this.reducedMotion && ['fireflies','meteor','petals'].includes(v.kind)) continue;
            const water = v.kind === 'ripple' || v.kind === 'splash';
            if (water === front)
                continue;
            if (v.kind === 'ripple') {
                c.globalAlpha = (1 - f) * .70;
                this.ring(c, x, y, 1 + f * 9 * v.scale, '#cce8d9');
                if (f > .36)
                    this.ring(c, x, y, (f - .36) * 6 * v.scale, '#9ccfc4');
            }
            else if (v.kind === 'splash') {
                c.globalAlpha = 1 - f;
                for (let i = 0; i < 5; i++) {
                    const a = i * .68 + .1;
                    dots(c, '#d8e8d2', x + Math.cos(a) * f * 13 - 5, y - Math.sin(a) * Math.sin(f * Math.PI) * 9, 1, 2);
                }
            }
            else if (v.kind === 'petals' || v.kind === 'fireflies' || v.kind === 'rustle') {
                const fire = v.kind === 'fireflies', r = v.kind === 'rustle';
                const count = r ? 7 : fire ? 8 : 19;
                for (let i = 0; i < count; i++) {
                    const a = i * 2.39 + v.phase, spread = r ? 8 : 32;
                    const bug = fire && firefly(v.age, a, i);
                    const xx = x + Math.sin(a + v.age * .26) * spread + (bug ? bug.x : f * 26);
                    const yy = y + Math.cos(a * 2 + v.age * .2) * spread * .48 + (bug ? bug.y : r ? -f * 4 : f * 17);
                    c.globalAlpha = Math.max(0, Math.sin(f * Math.PI)) *
                        (bug ? bug.glow : .4 + .42 * Math.abs(Math.sin(v.age + i)));
                    dots(c, fire ? '#f8eca8' : r ? '#8da15a' : i % 2 ? '#e6b2ab' : '#f1d4b8', xx, yy, fire ? 1 : 2);
                }
            }
            else if (v.kind === 'glow' || v.kind === 'snow' || v.kind === 'leaf') {
                const snow = v.kind === 'snow', leaf = v.kind === 'leaf';
                for (let i = 0; i < (snow ? 4 : leaf ? 3 : 2); i++) {
                    c.globalAlpha = Math.sin(f * Math.PI) * (snow ? .68 : leaf ? .50 : .57) * (this.reducedMotion ? .42 : 1);
                    const color = snow ? '#d9f1f0' : leaf ? '#c1c995' : v.phase ? '#c4e6d3' : '#f5da99';
                    dots(c, color, x + Math.sin(i * 3.14 + v.age) * (i + 1) * 2.5,
                        y + (snow ? f * 7 : -f * 3) + i * 2, i === 0 ? 2 : 1);
                }
            }
            else if (v.kind === 'spark' || v.kind === 'dream' || v.kind === 'sonar') {
                const spark = v.kind === 'spark', echo = v.kind === 'sonar';
                c.globalAlpha = Math.sin(f * Math.PI) * (this.reducedMotion ? .3 : .68);
                if (echo) {
                    const d = 2 + f * 5;
                    dots(c, '#dad9ba', x - d, y - 2, 1, 4);
                    dots(c, '#dad9ba', x + d, y - 2, 1, 4);
                } else {
                    const color = spark ? '#f6df91' : '#cbbde1';
                    dots(c, color, x - 4 - f * 5, y + 2 - f * 3, 2, 1);
                    dots(c, color, x + 3 + f * 4, y - f * 6, 1, 2);
                    dots(c, color, x, y - 2 - f * 5, 1);
                }
            }
            else if (v.kind === 'surprise') {
                // A small high-contrast bubble stays legible above ears and fins.
                c.globalAlpha = Math.min(1, f * 12, (1 - f) * 6);
                const left = Math.round(x) - 5, top = Math.round(y - 8 - f * 2);
                dots(c, '#40505b', left + 1, top, 9, 12);
                dots(c, '#40505b', left, top + 1, 11, 10);
                dots(c, '#fff5d5', left + 1, top + 1, 9, 10);
                dots(c, '#40505b', left + 5, top + 12, 2, 1);
                dots(c, '#40505b', left + 4, top + 3, 2, 4);
                dots(c, '#40505b', left + 4, top + 8, 2, 1);
            }
            else if (v.kind === 'meteor') {
                c.globalAlpha = Math.sin(f * Math.PI) * .8;
                for (let i = 0; i < 8; i++)
                    dots(c, '#dae9dc', x + f * 26 - i, y + f * 7 - i * .3, 1);
            }
            else {
                const icons: Record<string, string[]> = {
                    admire: ['00100','01110','11111','01110','00100'], farewell: ['01001','00110','00100','01010'],
                    surprise: ['1','1','1','0','1'], heart: ['0110110', '1111111', '0111110', '0011100', '0001000'], note: ['00111', '00101', '00100', '11100', '11000'], question: ['0110', '1001', '0010', '0100', '0000', '0100'], yawn: ['111', '010', '111']
                };
                const shape = icons[v.kind];
                if (shape) {
                    const paired = v.kind === 'heart' || v.kind === 'note';
                    c.globalAlpha = paired ? Math.min(1, f * 8, (1 - f) * 5) : Math.sin(f * Math.PI) * .86;
                    const left = Math.round(x - shape[0].length / 2), top = Math.round(y - f * 4);
                    shape.forEach((row, j) => {
                        for (let i = 0; i < row.length; i++) {
                            if (row[i] !== '1')
                                continue;
                            if (paired) {
                                const edge = '#563d55';
                                if (row[i - 1] !== '1')
                                    dots(c, edge, left + i - 1, top + j);
                                if (row[i + 1] !== '1')
                                    dots(c, edge, left + i + 1, top + j);
                                if (shape[j - 1]?.[i] !== '1')
                                    dots(c, edge, left + i, top + j - 1);
                                if (shape[j + 1]?.[i] !== '1')
                                    dots(c, edge, left + i, top + j + 1);
                            }
                            const color = v.kind === 'heart' ? (j === 1 && i === 1 ? '#fff4ee' : j < 3 ? '#ff8295' : '#e95772') : '#fff1bc';
                            dots(c, color, left + i, top + j);
                        }
                    });
                }
            }
            c.globalAlpha = 1;
        }
        c.restore();
    }
}
