import { firefly } from './atmosphere.js';
import { drawBreath, drawCloseEncounter, drawTracks } from './encounter-art.js';
import { blossom } from './cozy-sites.js';
const fire = ['#9e6d5f', '#dc966c', '#f5cb91', '#fae5b3'];
const berries = ['#86a7cd', '#d999a1', '#d8bd74', '#ba795e'];
const blueTrail = ['#4c9fe8', '#a8ddff'];
const yellowTrail = ['#eab628', '#ffeb91'];
const redTrail = ['#d84b57', '#ffa1a8'];
const trails = {
    144: blueTrail, 245: blueTrail,
    145: yellowTrail, 243: yellowTrail,
    146: redTrail, 244: redTrail
};
function dot(c, x, y, color, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
}
export function drawTrail(c, w, sky, f, night, exposure) {
    const points = w.specials.trail;
    const duration = sky ? 1.05 : .92;
    const heightOffset = sky ? 14 : 2;
    for (const [i, p] of points.entries()) {
        if ((p.id < 200) !== sky)
            continue;
        const colors = trails[p.id];
        if (!colors)
            continue;
        const [tint, light] = colors;
        const age = p.age + f * .125;
        // A mark persists at its original position, including after the visitor leaves.
        const fade = Math.max(0, 1 - age / duration) ** .8 * (exposure?.(p.id, p.x, p.y) ?? 1);
        if (!fade)
            continue;
        const next = points[i + 1];
        const y = p.y - heightOffset;
        // Fill short steps between recorded positions. The soft ribbon follows
        // the route around bends, even when the sprite covers several pixels per tick.
        if (next?.id === p.id) {
            const dx = next.x - p.x, dy = next.y - p.y;
            const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
            const width = Math.abs(dx) >= Math.abs(dy) ? 5 : 3;
            for (let step = 0; step < steps; step++) {
                const x = p.x + dx * step / steps, yy = y + dy * step / steps;
                c.globalAlpha = fade * .28;
                dot(c, x - width / 2, yy - 1, tint, width, 3);
                c.globalAlpha = fade * .42;
                dot(c, x - 1, yy, tint, 3);
            }
        }
        const seed = p.x * 17 + p.y * 13 + p.id;
        const x = p.x + Math.sin(seed) * (2 + 4 * age);
        const yy = y + Math.cos(seed) * 3 - age * (sky ? 4 : 7);
        // Keep the glints small, with a warmer or cooler colored center.
        const bright = Math.sin(seed * .21) > .05;
        c.globalAlpha = fade * (.67 + night * .10);
        dot(c, x - 1, yy, tint, 3, 2);
        if (bright && fade > .2) {
            c.globalAlpha = fade * .82;
            dot(c, x - 1, yy, light, 3);
            if (p.id === 144 || p.id === 245)
                dot(c, x, yy - 2, light, 1, 4);
            else if (p.id === 145 || p.id === 243) {
                dot(c, x + 1, yy - 1, light, 2);
                dot(c, x - 2, yy + 1, light, 2);
            }
            else
                dot(c, x + 1, yy - 2, light);
        }
        else {
            dot(c, x, yy, light, 2);
        }
    }
    c.globalAlpha = 1;
}
export function drawCozyGround(c, w, t, night, fraction = 0, reduced = false) {
    if (w.cozy.scene?.players[0]?.tracks)
        drawTracks(c, w.cozy.scene, reduced);
    for (const p of [...w.cozy.traces, ...w.cozy.objects]) {
        c.globalAlpha = .92;
        if (p.kind === 'leaf') {
            const prev = p.previous;
            const x = prev ? prev.x + fraction * (p.x - prev.x) : p.x;
            const foot = prev ? prev.y + fraction * (p.y - prev.y) : p.y;
            const lift = prev ? prev.lift + fraction * ((p.lift ?? 0) - prev.lift) : p.lift ?? 0;
            const y = foot - lift, tilt = lift > .3 ? Math.round(Math.sin(t * 7)) : 0;
            const amber = w.env.season.blend.from === 'autumn';
            if (lift)
                dot(c, x - 2, foot + 1, '#697c57', 5);
            dot(c, x - 3, y, amber ? '#994d39' : '#778450', 6, 2);
            dot(c, x - 2, y - 1, amber ? '#eb9042' : '#b3bb6e', 5, 2);
            dot(c, x, y - 2 + tilt, amber ? '#ffd168' : '#d7c987', 3);
            dot(c, x + 3, y - 2 + tilt, amber ? '#985737' : '#7c7954');
        }
        else {
            dot(c, p.x - 2, p.y, '#8e8170', p.kind === 'twig' ? 5 : 4);
            dot(c, p.x, p.y - 1, '#b7a982', 2);
        }
    }
    const e = w.cozy.event, hearth = w.rest.hearth;
    if (hearth) {
        const u = (w.time - hearth.lit + .72) / .72;
        if (u > 0 && u < 1) {
            const a = hearth.host, target = hearth.origin;
            const x = a.x + (target.x - a.x) * (.35 + .65 * u);
            const y = a.y + (target.y - a.y) * u - (1 - u) * a.species.size * .5 - Math.sin(Math.PI * u) * 4;
            dot(c, x - 1, y - 1, '#eb8955', 3, 3);
            dot(c, x, y - 1, '#fff0aa', 1, 2);
        }
    }
    const fade = hearth?.warmth ?? e?.fire?.warmth ?? 0;
    const site = hearth?.origin ?? e?.origin;
    if (site && fade > 0) {
        const { x, y } = site;
        for (let dy = -9; dy <= 9; dy += 2) {
            const half = Math.round(Math.sqrt(Math.max(0, 1 - (dy / 11) ** 2)) * 20);
            c.globalAlpha = fade * (.06 + night * .07);
            dot(c, x - half, y + dy, '#efbc7c', half * 2, 2);
        }
        c.globalAlpha = fade;
        dot(c, x - 5, y, '#6d6c5a', 11, 3);
        dot(c, x - 4, y - 1, '#be9c76', 9, 2);
        dot(c, x - 3, y - Math.ceil(fade * 4), fire[0], 7, Math.ceil(fade * 4));
        if (fade > .36) {
            dot(c, x - 2, y - Math.ceil(fade * 6), fire[1], 5, Math.ceil(fade * 5));
            dot(c, x, y - Math.ceil(fade * (7 + Math.sin(t * 9))), fire[2], 2, Math.ceil(fade * 6));
            dot(c, x + 1, y - Math.ceil(fade * 4), fire[3], 1, Math.ceil(fade * 3));
        }
        for (let i = 0; i < (hearth ? 1 : 4); i++) {
            const p = (t * .86 + i / 4) % 1;
            c.globalAlpha = fade * (1 - p) * .55;
            dot(c, x + Math.sin(p * 4 + i) * (2 + p * 3), y - 6 - p * 10, fire[2]);
        }
    }
    if (w.env.season.blend.from === 'winter' && w.env.hour >= 5.3 && w.env.hour < 8.5) {
        c.globalAlpha = .26;
        for (let i = 0; i < 20; i++) {
            const x = 136 + i * 19 % 207, y = 188 + i * 37 % 77;
            if (w.nav.can(w.nav.index({ x, y }), 'land'))
                dot(c, x, y, '#d6e5d7', i % 3 + 1);
        }
    }
    c.globalAlpha = 1;
}
// A reply travels between the actual actors. Use their scene clock so a
// tap pauses both the drawings and the little signal between them.
function sharedSignals(c, w, f, reduced) {
    const scene = w.cozy.scene, program = scene?.program;
    if (!scene || !program || scene.cue < 0 || !scene.players[1])
        return;
    const id = program.id;
    const [a, b] = scene.players;
    const blend = scene.players.some(p => w.holding(p.a) || p.a.splash) ? 0 : f;
    const t = program.elapsed + blend * .125;
    if (!['P-03', 'P-32', 'P-33', 'P-34', 'P-35'].includes(id)) {
        drawCloseEncounter(c, scene, t, blend, reduced);
        return;
    }
    const point = ({ a }) => ({
        x: a.prev.x + (a.x - a.prev.x) * blend,
        y: a.prev.y + (a.y - a.prev.y) * blend - a.prevHeight - (a.altitude - a.prevHeight) * blend -
            (id === 'P-34' ? -2 : a.species.size * .62)
    });
    const start = point(a), end = point(b);
    if (Math.hypot(end.x - start.x, end.y - start.y) > 102)
        return;
    const send = (when, duration, reverse = false) => {
        const u = (t - when) / duration;
        if (u < 0 || u > 1)
            return;
        const life = Math.min(1, u * 6, (1 - u) * 6) * (reduced ? .55 : 1);
        const n = reduced ? 1 : id === 'P-34' ? 2 : 5;
        for (let i = 0; i < n; i++) {
            const v = u - i * .055;
            if (v < 0)
                continue;
            const k = reverse ? 1 - v : v, arc = Math.sin(v * Math.PI);
            const x = start.x + (end.x - start.x) * k;
            let y = start.y + (end.y - start.y) * k;
            c.globalAlpha = life * (1 - i * .14);
            if (id === 'P-34') {
                if (!w.nav.isWater({ x, y }))
                    continue;
                const width = 2 + Math.round(arc * 4);
                dot(c, x - width, y, '#a1dce9', 2);
                dot(c, x - 2, y + 1, '#daf8ed', 4);
                dot(c, x + width - 1, y, '#a1dce9', 2);
            }
            else if (id === 'P-32' || id === 'P-03') {
                y -= arc * (id === 'P-32' ? 11 + Math.sin(v * 23) * 2 : Math.sin(v * 7) * 9);
                dot(c, x, y, '#fffac2', 2);
                if (i === 0) {
                    dot(c, x, y - 2, '#fffac2', 1, 5);
                    c.globalAlpha *= .27;
                    dot(c, x - 2, y - 1, '#ffdf74', 6, 3);
                }
            }
            else {
                y -= arc * ((id === 'P-35' ? 4 : 12) + Math.sin(v * 10 + i) * 4);
                dot(c, x, y, i % 2 ? '#f5e381' : '#fff1c0', 2);
                if (id === 'P-33' && i === 0) {
                    dot(c, x - 2, y + 1, '#487755', 4);
                    dot(c, x - 1, y, '#a6cf65', 4);
                    dot(c, x + 1, y - 1, '#d7e98a', 2);
                }
            }
        }
    };
    if (id === 'P-03') {
        send(program.length * .11, program.length * .26, true);
        send(program.length * .48, program.length * .29);
    }
    else if (id === 'P-32') {
        send(2, 2.3);
        send(8, 2.3, true);
    }
    else if (id === 'P-33')
        send(1.5, 4);
    else if (id === 'P-34') {
        send(0, 3.2, true);
        send(3.2, 3.2);
    }
    else
        send(program.length * .14, program.length * .35);
    c.globalAlpha = 1;
}
export function drawCozyAir(c, w, t, f, reduced) {
    sharedSignals(c, w, f, reduced);
    for (const { a, program, bloom } of w.cozy.solos.values()) {
        if (program?.id !== 'P-52' && program?.id !== 'P-53')
            continue;
        const blend = w.holding(a) || a.splash ? 0 : f;
        drawBreath(c, program.id, a, bloom, program.elapsed + blend * .125, blend, reduced);
    }
    const event = w.cozy.event;
    if (event?.id === 'C-E05') {
        c.globalAlpha = Math.sin(Math.PI * event.age / event.duration) * .46;
        for (let i = 0; i <= 18; i++) {
            const a = i / 18 * Math.PI;
            const x = event.origin.x + Math.cos(a) * 15, y = event.origin.y - Math.sin(a) * 8;
            dot(c, x, y, '#d9ac8c', 2);
            dot(c, x, y + 1, '#dfc594', 2);
            dot(c, x, y + 2, '#96b5ae', 2);
        }
    }
    if (event?.id === 'C-E02') {
        const age = Math.min(event.duration, event.age + f * .125);
        const fade = Math.min(1, age / 5, (event.duration - age) / 5);
        for (let i = 0; i < (reduced ? 1 : 4); i++) {
            const phase = i * 2.4 + event.seed;
            const bug = firefly(age * (reduced ? .28 : 1) + event.seed, phase, i);
            c.globalAlpha = fade * bug.glow;
            dot(c, (i === 3 ? 246 : 387) + Math.sin(phase) * 47 + bug.x, (i === 3 ? 201 : 141) + Math.cos(phase) * 32 + bug.y, '#f0d998');
        }
    }
    else if (event?.id === 'C-E01') {
        for (let i = 0; i < 17; i++) {
            const phase = i * 2.4 + event.seed;
            const age = (t * .085 + i * .381) % 1;
            const flowerIndex = (i * 13 + 5) % w.map.flowers.length;
            if (blossom(w, flowerIndex) !== 'open')
                continue;
            const [fx, fy] = w.map.flowers[flowerIndex];
            const x = fx + Math.sin(phase + t * .55) * 6 + age * 41;
            let y = fy + Math.min(.82, age) * 31;
            if (w.nav.isWater({ x, y }))
                y += Math.sin(t * 1.1 + i) * .7;
            c.globalAlpha = Math.sin(Math.PI * age) * .57 * Math.min(1, event.age / 3, (event.duration - event.age) / 3);
            dot(c, x, y, '#ecc4b7', 2);
        }
    }
    const sun = w.env.hour;
    if ((sun >= 19.8 || sun < 5.6) && w.env.current.cloud < .44) {
        const pulse = .9 + .1 * Math.sin(t * .31);
        for (const [i, x] of [358, 371, 383, 399, 389].entries()) {
            const y = 101 + i * 15;
            if (!w.nav.isWater({ x, y }))
                continue;
            c.globalAlpha = pulse * (w.env.fullMoon ? .23 : .12) * (1 - w.env.current.cloud);
            dot(c, x + Math.sin(t * .37 + i) * 6, y, '#cddeed', 4 + i % 3 * 2);
        }
    }
    c.globalAlpha = 1;
}
// Add the hottest pixels after night grading. Reuse the depth order of the
// ground pass: a trunk, berry crown or seated visitor in front still occludes the flame.
export function firelight(c, w, t, night) {
    const e = w.cozy.event, hearth = w.rest.hearth;
    const site = hearth?.origin ?? e?.origin, flame = hearth?.warmth ?? e?.fire?.warmth;
    if (!site || !flame)
        return;
    const { x, y } = site;
    const inFront = w.residents.filter(a => a.y >= y && a.altitude < 12 && a.depth < .5 &&
        Math.abs(a.x - x) < 52 && a.y - y < a.species.size + 10);
    const props = w.map.props.filter(p => p.y >= y && p.y - y < 40 && Math.abs(p.x - x) < 39 &&
        ['tree', 'cedar', 'berry', 'trunk'].includes(p.k));
    const visible = (px, py) => !inFront.some(a => Math.abs(a.x - px) < a.species.size * .48 && py > a.y - a.species.size && py <= a.y + 1) &&
        !props.some(p => Math.abs(p.x - px) < (p.k === 'tree' ? 18 : 12) && py >= p.y - 29 && py <= p.y + 1);
    c.save();
    const glow = (dx, dy, color, width, alpha) => {
        c.globalAlpha = alpha;
        let start = 0;
        for (let i = 0; i <= width; i++) {
            if (i < width && visible(x + dx + i, y + dy))
                continue;
            if (i > start)
                dot(c, x + dx + start, y + dy, color, i - start);
            start = i + 1;
        }
    };
    const pulse = .96 + .04 * Math.sin(t * 3.2);
    for (let dy = -11; dy <= 11; dy++) {
        const half = Math.round(20 * Math.sqrt(1 - (dy / 12) ** 2));
        glow(-half, dy, '#ecaa63', half * 2, pulse * flame * (.03 + night * .13));
    }
    const burning = !!hearth || w.cozy.scene?.id === 'C-E06';
    // Two split logs at the base, with only the cut ends catching the light.
    for (const sign of [-1, 1]) {
        glow(sign * 4 - 2, 1, '#543d3a', 5, flame);
        glow(sign * 4 - 1, 2, '#aa6546', 3, flame);
        glow(sign * 4, 2, '#ffd386', 1, flame);
        glow(sign * 5 - 1, -1, '#99523b', 3, flame);
    }
    glow(-4, 0, '#e58b48', 9, flame * .93);
    if (burning) {
        const high = Math.max(1, Math.round(flame * (8 + Math.sin(t * 7))));
        for (const side of [-1, 1]) {
            const tip = Math.round(high * (.52 + side * .17 * Math.sin(t * 5)));
            for (let i = 1; i <= tip; i++)
                glow(side * (i < tip - 1 ? 3 : 4), -i, '#ed7748', i < tip ? 2 : 1, flame);
        }
        for (let i = 1; i <= high; i++) {
            const half = Math.max(0, Math.round(4 * (1 - i / high)));
            const lean = Math.round(Math.sin(t * 4.5 - i * .43) * i / high);
            glow(lean - half, -i, '#f9a34f', half * 2 + 1, flame);
            if (i < high * .76)
                glow(-Math.min(half, 1), -i, i < high * .45 ? '#fff1c1' : '#ffce77', Math.min(half, 1) * 2 + 1, flame);
        }
        const spark = (t / 2.8) % 1;
        if (spark < .7)
            glow(Math.round(Math.sin(t * 4) * 2), -high - 2 - Math.floor(spark * 11), '#ffe197', 1, flame * (.7 - spark));
    }
    else {
        glow(-3, -1, '#e69159', 3, flame * .9);
        glow(2, 0, '#ffd092', 2, flame);
    }
    // Warm grassy accents just outside the fire-facing foot. Leave sprite pixels alone.
    for (const a of inFront) {
        const dx = a.x - x;
        if (Math.abs(dx) < 9 || Math.abs(dx) > 27)
            continue;
        glow(Math.round(dx - Math.sign(dx) * (a.species.size * .46 + 2)), Math.round(a.y - y), '#e1ae79', 3, flame * (.3 + night * .2));
    }
    c.restore();
}
