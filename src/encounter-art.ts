import type { Scene } from './cozy-scenes.js';
import { clamp, type Point } from './types.js';

type Ctx = CanvasRenderingContext2D;
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const progress = (t: number, start: number, end: number) => clamp((t - start) / (end - start), 0, 1);
function pixel(c: Ctx, x: number, y: number, color: string, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
}

// Draw in the ground pass so the next set of paws or fins covers the trail.
export function drawTracks(c: Ctx, scene: Scene, reduced: boolean) {
    const prints = scene.id === 'P-37';
    for (const [role, player] of scene.players.entries()) {
        const path = player.tracks;
        if (!path) continue;
        for (const [i, p] of path.entries()) {
            const age = scene.age - p.at;
            const fade = 1 - progress(age, prints ? 4 : 1.8, prints ? 7.5 : 4.8);
            if (!fade) continue;
            c.globalAlpha = fade * (reduced ? .35 : .72) * Math.min(1, scene.seconds - scene.age);
            if (prints) {
                const y = p.y + (i % 2 ? -1 : 2);
                pixel(c, p.x - 1, y, '#705d43', 3, 2);
                for (const dx of [-2, 0, 2]) pixel(c, p.x + dx, y - 2, '#705d43');
            } else {
                pixel(c, p.x - 1, p.y, role ? '#9aebf4' : '#ffaad4', 3, 2);
                if (!reduced && i % 3 === 0) pixel(c, p.x, p.y + 3, '#ffefdf');
            }
        }
    }
    c.globalAlpha = 1;
}

function tuft(c: Ctx, x: number, y: number) {
    pixel(c, x - 3, y - 1, '#87947e', 7, 3);
    pixel(c, x - 2, y + 2, '#b4c29b', 5);
    pixel(c, x - 2, y - 2, '#fff3cd', 5, 4);
    pixel(c, x - 1, y - 3, '#fffbe4', 2, 3);
    pixel(c, x + 1, y, '#e5d8ab', 2, 2);
}

function bubbles(c: Ctx, a: Point, b: Point, t: number, reduced: boolean) {
    for (let i = 0; i < (reduced ? 1 : 3); i++) {
        const u = (t - 1 - i * .72) / 4;
        if (u < 0 || u >= 1.14) continue;
        const x = mix(a.x, b.x, Math.min(1, u));
        const y = mix(a.y, b.y, Math.min(1, u)) - Math.sin(Math.PI * u) * (reduced ? 5 : 14 + i * 3);
        const r = i === 1 ? 2 : 3;
        if (u < 1) {
            c.globalAlpha = Math.min(1, u * 6) * (reduced ? .6 : .88);
            for (const sign of [-1, 1]) {
                pixel(c, x - r + 2, y + sign * r, '#9de3f7', 2 * r - 3);
                pixel(c, x + sign * r, y - r + 2, '#9de3f7', 1, 2 * r - 3);
                pixel(c, x - r + 1, y + sign * (r - 1), '#e6fbff');
                pixel(c, x + r - 1, y + sign * (r - 1), '#bcdcf8');
            }
            pixel(c, x - 1, y - r + 1, '#fffde8', 2);
        } else if (!reduced) {
            c.globalAlpha = .8 * (1 - (u - 1) / .14);
            const d = 3 + (u - 1) * 32;
            for (const dx of [-1, 1]) pixel(c, x + dx * d, y - d * 1.5, '#dff9ff', 2);
            pixel(c, x, y - d * 2, '#bdebf4');
        }
    }
}

function ice(c: Ctx, a: Point, b: Point, t: number, reduced: boolean) {
    for (let i = 0; i < (reduced ? 3 : 8); i++) {
        const u = (t - 1 - i * .6) / 5;
        if (u <= 0 || u >= 1) continue;
        const x = mix(a.x, b.x, u) + Math.sin(u * 5 + i) * (reduced ? 2 : 6);
        const y = mix(a.y, b.y, u) - Math.sin(u * Math.PI) * (11 + i % 4 * 3) + i % 3 * 3;
        c.globalAlpha = Math.sin(u * Math.PI) * (reduced ? .48 : .88);
        pixel(c, x - 1, y, '#73bdde', 3);
        pixel(c, x, y - 2, '#c6efff', 1, 5);
        pixel(c, x, y, '#fffce1');
    }
}

function warmth(c: Ctx, a: Point, b: Point, t: number, reduced: boolean) {
    for (let i = 0; i < (reduced ? 2 : 4); i++) {
        const u = (t - 1 - i * 2.6) / 4.6;
        if (u < 0 || u > 1) continue;
        const x = mix(a.x, b.x, i % 2 ? .59 : .32);
        const y = mix(a.y, b.y, .35) - 13 * u;
        c.globalAlpha = Math.sin(u * Math.PI) * (reduced ? .36 : .74);
        for (let j = 0; j < 8; j++)
            pixel(c, x + Math.sin(j * .76 + u * 4) * 1.5, y - j, j < 4 ? '#f5ae69' : '#fff0bd', 2);
    }
}

// Both halves reach the seam before the heart floats up.
const half = ['.###.', '#rrr#', '#phrr', '#prrr', '.#prr', '..#pr', '...#p', '....#'];
function heart(c: Ctx, a: Point, b: Point, t: number, reduced: boolean) {
    const top = Math.min(a.y, b.y) - 18;
    for (const p of [a, b]) {
        const u = progress(t, p === a ? 3 : 5, 7.8);
        const side = (p === a) === (a.x <= b.x) ? -1 : 1;
        const x = mix(p.x, (a.x + b.x) / 2 + side * .5, u);
        const y = mix(p.y - 7, top, u) - progress(t, 7.8, 11) * (reduced ? 3 : 10);
        c.globalAlpha = Math.min(1, u * 4) * (1 - progress(t, 9.5, 11)) * (reduced ? .72 : 1);
        for (const [j, row] of half.entries()) for (let k = 0; k < row.length; k++) {
            const v = row[k];
            if (v !== '.') pixel(c, x + side * (4 - k), y + j,
                v === '#' ? '#753d49' : v === 'h' ? '#fff1be' : v === 'p' ? '#ffb2a1' : '#ee7377');
        }
    }
}

function sprig(c: Ctx, a: Point, b: Point, t: number) {
    const u = progress(t, 6, 11.6);
    const x = mix(a.x, b.x, u), y = mix(a.y, b.y, u) + Math.sin(u * 8) * 1.5;
    c.globalAlpha = progress(t, 5.7, 6.4) * (1 - progress(t, 11.7, 13));
    pixel(c, x - 5, y + 1, '#a3d8e1', 11);
    pixel(c, x - 3, y, '#346258', 7);
    pixel(c, x - 4, y - 2, '#78aa55', 4, 2);
    pixel(c, x + 1, y - 3, '#81bb6a', 3, 3);
    pixel(c, x + 2, y - 4, '#d6e686', 3);
    pixel(c, x - 4, y - 3, '#d6e686', 2);
    pixel(c, x, y - 1, '#def09c', 2);
}

function stitch(c: Ctx, a: Point, b: Point, t: number, reduced: boolean) {
    const u = progress(t, 8, 11.4);
    const x = mix((a.x + b.x) / 2, b.x, u), y = mix(a.y + 3, b.y, u) - Math.sin(Math.PI * u) * 4;
    c.globalAlpha = progress(t, 4.7, 5.5) * (1 - progress(t, 15, 17.8));
    pixel(c, x - 6, y, '#355741', 13, 3);
    pixel(c, x - 5, y - 2, '#528049', 11, 4);
    pixel(c, x - 4, y - 3, '#9cc65c', 8, 4);
    pixel(c, x - 2, y - 4, '#cde17e', 6);
    pixel(c, x - 6, y - 1, '#d9df87', 12);
    const done = progress(t, 5.4, 8);
    for (let i = 0; i < done * 4; i++) pixel(c, x - 4 + i * 3, y, '#fff3c6', 1, 2);
    if (reduced || t < 5.4 || t >= 8) return;
    const needle = x - 4 + done * 9;
    const length = Math.ceil(Math.hypot(needle - a.x, y - a.y));
    for (let i = 0; i < length; i++) {
        const f = i / length;
        pixel(c, mix(a.x, needle, f), mix(a.y, y, f) - Math.sin(f * Math.PI) *
            (2 + 1.5 * Math.sin(done * Math.PI * 8)), '#fff3c6');
    }
}

function pebble(c: Ctx, x: number, y: number) {
    pixel(c, x - 3, y - 2, '#584f60', 7, 3);
    pixel(c, x - 2, y - 4, '#584f60', 5, 3);
    pixel(c, x - 2, y - 2, '#938594', 5, 2);
    pixel(c, x - 1, y - 3, '#e3d4c2', 3, 2);
}

// Keep shadows and the dig site on the ground even as the witness steps back.
function stones(c: Ctx, origin: Point, t: number, reduced: boolean, digging: boolean) {
    const fade = progress(t, digging ? 3.5 : 1, digging ? 4 : 2) * (1 - progress(t, digging ? 12 : 10, digging ? 15 : 12));
    if (!fade) return;
    for (let i = -1; i <= 1; i++) {
        const x = origin.x + i * (digging ? 5 : 9), y = origin.y + 2 + i * i * 2;
        const age = t - .35 * i;
        c.globalAlpha = fade * .56;
        pixel(c, x - 3, y, '#51485a', 7, 2);
        c.globalAlpha = fade;
        if (digging) {
            pixel(c, x - 3, y - 1, '#915945', 6, 2);
            pixel(c, x - 2, y - 2, '#c38755', 4);
            const u = progress(age, 4, 5.2);
            if (u && u < 1 && !reduced) {
                pixel(c, x + 5 * i * u, y - 8 * Math.sin(Math.PI * u), '#9a6241', 2, 2);
                pixel(c, x + 8 * i * u, y - 5 * Math.sin(Math.PI * u), '#f3bd72', 2);
            }
            if (!i && t >= 5) pebble(c, x, y - 1 - (reduced ? 0 : 6 * Math.sin(Math.PI * progress(t, 5, 6))));
            continue;
        }
        const v = progress(age, 2.5, 4.7) * (1 - progress(age, 7.6, 9));
        const top = y - v * (reduced ? 8 : 18 + 2 * Math.sin(t * 2 + i));
        if (v > 0) {
            c.globalAlpha = .68 * fade * v;
            pixel(c, x - 4, top - 4, '#c49efb', 9, 6);
            pixel(c, x - 2, top - 6, '#f2dfff', 5, 2);
            c.globalAlpha = fade;
        }
        pebble(c, x, top);
    }
}

function staticBall(c: Ctx, a: Point, b: Point, t: number, reduced: boolean) {
    if (t <= 4 || t >= 10.6) return;
    const out = progress(t, 4.5, 6.8), back = progress(t, 7.8, 10.1);
    const x = mix(a.x, b.x, out - back), y = mix(a.y, b.y, out - back) - (reduced ? 1 : 5) * Math.abs(Math.sin(Math.PI * (out + back)));
    c.globalAlpha = Math.min(progress(t, 4, 4.5), 1 - progress(t, 10.1, 10.6));
    pixel(c, x - 4, y - 2, '#476697', 9, 5);
    pixel(c, x - 2, y - 4, '#476697', 5, 9);
    pixel(c, x - 3, y - 2, '#8fcde0', 7, 5);
    pixel(c, x - 2, y - 3, '#fffce1', 5, 5);
    pixel(c, x - 1 + Math.cos(out * 7 - back * 7) * 2, y, '#8fcde0', 2, 2);
    for (const side of [-1, 1]) {
        const h = reduced ? 0 : Math.sin(t * 5 + side);
        pixel(c, x + side * 4, y - 4 + h, '#ffef88', 2, 2);
        pixel(c, x + side * 5, y - 6 + h, '#fffac6', 1, 2);
    }
}

function crumbs(c: Ctx, a: Point, b: Point, t: number, reduced: boolean) {
    for (let i = 0; i < 3; i++) {
        const age = t - i * .42, u = progress(age, 4, 5.6), v = progress(age, 7, 7.8);
        if (!u || v === 1) continue;
        const f = (.38 + i * .21) * (u - v) + v;
        const x = mix(a.x, b.x, f), y = mix(a.y, b.y, f) + (u - v) * (7 + i % 2 * 3)
            - (reduced ? 0 : 6 * Math.abs(Math.sin(Math.PI * (u + v))));
        c.globalAlpha = Math.min(1, u * 5, (1 - v) * 4);
        pixel(c, x - 2, y - 1, '#864034', 4, 3);
        pixel(c, x - 1, y - 2, '#b9593b', 3, 3);
        pixel(c, x - 1, y - 1, '#ffc45d', 2, 2);
        pixel(c, x - 1, y - 1, '#fff4af');
    }
}

function echo(c: Ctx, a: Point, b: Point, t: number, reduced: boolean, song: boolean) {
    for (const reply of [false, true]) {
        const from = reply ? b : a, to = reply ? a : b;
        for (let i = 0; i < (reduced ? 1 : song && !reply ? 3 : 2); i++) {
            const u = progress(t - i * .66 - (reply ? 6.9 : 1), 0, 3.1);
            if (!u || u === 1) continue;
            const x = mix(from.x, to.x, u), y = mix(from.y, to.y, u);
            c.globalAlpha = Math.min(1, 6 * u, 6 * (1 - u));
            if (song) {
                const top = y - 14 - Math.sin(Math.PI * u) * (reduced ? 3 : 12 + i * 4);
                const color = reply ? '#ffe3a2' : '#f7ffff';
                pixel(c, x - 2, top - 1, '#39527b', 5, 4);
                pixel(c, x + 1, top - 6, '#39527b', 2, 6);
                pixel(c, x + 2, top - 6, '#39527b', 4, 3);
                pixel(c, x - 1, top, color, 3, 2);
                pixel(c, x + 1, top - 5, color, 4, 1);
            } else {
                const side = Math.sign(to.x - from.x);
                for (const sign of [-1, 1]) {
                    pixel(c, x, y + sign * 2, '#d3fcfa', 2, 2);
                    pixel(c, x - 2 * side, y + sign * 4, '#ffe7ae', 2);
                }
                pixel(c, x + side, y, '#f2ffdf', 2, 2);
            }
        }
    }
}

function starlight(c: Ctx, a: Point, b: Point, t: number, reduced: boolean) {
    for (const reply of [false, true]) {
        const p = reply ? b : a;
        const glow = (at: number) => Math.sin(progress(t, at, at + 3.6) * Math.PI) ** 2;
        const strength = glow(reply ? 4 : 1) + glow(reply ? 8.3 : 7.8);
        if (strength < .01) continue;
        const color = reply ? '#ffe385' : '#ff8889';
        const y = p.y - (reply ? 4 : 0);
        c.globalAlpha = strength * .28;
        pixel(c, p.x - 6, y - 3, color, 13, 7);
        pixel(c, p.x - 3, y - 6, color, 7, 13);
        c.globalAlpha = strength;
        pixel(c, p.x - 3, y, color, 7);
        pixel(c, p.x, y - 3, color, 1, 7);
        pixel(c, p.x - 1, y - 1, '#ffffdb', 3, 3);
        if (!reduced) for (let i = 0; i < 3; i++) {
            pixel(c, p.x - 3 + Math.sin(t * 2 + i) * 2, p.y + 11 + i * 2, color, 6 - i);
        }
    }
}

// Project the real actors at the same interpolation fraction as the sprites.
// Each prop uses the scene clock, including pauses for a tap or a puddle.
export function drawCloseEncounter(c: Ctx, scene: Scene, t: number, f: number, reduced: boolean) {
    const id = scene.id;
    if (!['P-36','P-38','P-39','P-40','P-41','P-42','P-43','P-45','P-46','P-47','P-48','P-49','P-50','P-51'].includes(id)) return;
    const [a, b] = scene.players.map(({a}) => ({
        x: mix(a.prev.x, a.x, f), y: mix(a.prev.y, a.y, f), size: a.species.size
    }));
    const gap = Math.hypot(b.x - a.x, b.y - a.y);
    const nose = (p: typeof a, q: typeof a) => ({
        x: p.x + (q.x - p.x) * Math.min(.25, p.size * .31 / Math.max(1, gap)),
        y: p.y - p.size * .45
    });
    const start = nose(a, b), end = nose(b, a);
    if (id === 'P-36') {
        const u = progress(t, 1, 6), back = progress(t, 6, 10.5);
        const x = mix(start.x, end.x, u - back);
        const y = mix(start.y, end.y, u - back) - Math.sin((u + back) * Math.PI) ** 2 * (reduced ? 4 : 15);
        c.globalAlpha = Math.min(1, u * 6, (1 - back) * 5);
        tuft(c, x, y);
    } else if (id === 'P-38') bubbles(c, start, end, t, reduced);
    else if (id === 'P-39') ice(c, start, end, t, reduced);
    else if (id === 'P-40') warmth(c, start, end, t, reduced);
    else if (id === 'P-41') sprig(c, {...start, y: a.y}, {...end, y: b.y}, t);
    else if (id === 'P-42') heart(c, start, end, t, reduced);
    else if (id === 'P-43' && gap < 34) stitch(c, start, {x: b.x, y: b.y - 2}, t, reduced);
    else if (id === 'P-45' || id === 'P-47') stones(c, scene.origin, t, reduced, id === 'P-47');
    else if (id === 'P-46') staticBall(c, start, end, t, reduced);
    else if (id === 'P-48' || id === 'P-50') echo(c, start, end, t, reduced, id === 'P-50');
    else if (id === 'P-49') crumbs(c, start, end, t, reduced);
    else if (id === 'P-51') starlight(c, {x: a.x, y: start.y}, end, t, reduced);
    c.globalAlpha = 1;
}
