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
export function drawTrail(c, w, sky, f, night) {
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
        const fade = Math.max(0, 1 - age / duration) ** .8;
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
export function drawCozyGround(c, w, t, night) {
    for (const g of w.cozy.gifts) {
        c.globalAlpha = Math.min(1, g.left / 5);
        const holder = g.carrying ? w.residents.find(a => a.uid === g.owner) : undefined;
        const x = g.x + (holder ? 8 : 0), y = g.y - (holder ? 8 : 0);
        dot(c, x - 1, y - 1, '#5e5c4c', 4, 3);
        dot(c, x, y - 2, berries[g.kind], 3, 3);
        dot(c, x + 1, y - 3, '#92ad65', 2);
    }
    for (const p of [...w.cozy.traces, ...w.cozy.objects]) {
        c.globalAlpha = .92;
        if (p.kind === 'leaf') {
            dot(c, p.x - 2, p.y, '#899f69', 5, 2);
            dot(c, p.x - 1, p.y - 1, '#bac38b', 3, 1);
        }
        else {
            dot(c, p.x - 2, p.y, '#8e8170', p.kind === 'twig' ? 5 : 4);
            dot(c, p.x, p.y - 1, '#b7a982', 2);
        }
    }
    const e = w.cozy.event;
    if (e?.fire && e.fire.warmth > 0) {
        const { x, y } = e.origin;
        const fade = e.fire.warmth;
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
        for (let i = 0; i < 4; i++) {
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
export function drawCozyAir(c, w, t) {
    const event = w.cozy.event;
    const season = w.env.season.blend.from;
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
    const petal = event?.id === 'C-E01';
    const swarm = event?.id === 'C-E02';
    const leaves = season === 'autumn' && t % 75 < 18;
    const flurries = season === 'winter' && t % 216 < 13 && w.env.current.cloud > .3;
    if (petal || swarm || leaves || flurries) {
        const n = petal || swarm ? 17 : 6;
        for (let i = 0; i < n; i++) {
            const phase = i * 2.4 + (event?.seed ?? 0);
            const age = (t * (swarm ? .16 : .085) + i * .381) % 1;
            const flowerIndex = (i * 13 + 5) % w.map.flowers.length;
            if (petal && blossom(w, flowerIndex) !== 'open')
                continue;
            const flower = petal ? w.map.flowers[flowerIndex] : undefined;
            const x = swarm ? (i < 13 ? 387 : 246) + Math.sin(phase + t * .35) * (38 + age * 34) :
                (flower?.[0] ?? 83 + i * 139 % 319) + Math.sin(phase + t * .55) * 6 + age * 41;
            let y = swarm ? (i < 13 ? 141 : 201) + Math.cos(phase + t * .27) * 44 :
                (flower?.[1] ?? 54 + i * 161 % 181) + Math.min(.82, age) * 31;
            if (!swarm && w.nav.isWater({ x, y }))
                y += Math.sin(t * 1.1 + i) * .7;
            c.globalAlpha = Math.sin(Math.PI * age) * (swarm ? .7 : .57) *
                (event ? Math.min(1, event.age / 3, (event.duration - event.age) / 3) : 1);
            dot(c, x, y, swarm ? '#f0d998' : leaves ? '#c09760' : flurries ? '#e6efeb' : '#ecc4b7', swarm || flurries ? 1 : 2);
            if (swarm && i % 5 === 0) {
                c.globalAlpha *= .36;
                dot(c, x - 1, y, '#f3e3b8', 3);
            }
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
    const e = w.cozy.event;
    if (!e?.fire || e.fire.warmth <= 0)
        return;
    const { x, y } = e.origin, flame = e.fire.warmth;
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
    for (let dy = -7; dy <= 7; dy++) {
        const half = Math.round(14 * Math.sqrt(1 - (dy / 8) ** 2));
        glow(-half, dy, '#ecaa63', half * 2, flame * (.04 + night * .12));
    }
    const burning = w.cozy.scene?.id === 'C-E06';
    glow(-4, 0, '#e58b48', 9, flame * .93);
    if (burning) {
        const high = Math.max(1, Math.round(flame * (8 + Math.sin(t * 7))));
        for (let i = 1; i <= high; i++) {
            const half = Math.max(0, Math.round(4 * (1 - i / high)));
            const lean = i > high * .65 ? Math.round(Math.sin(t * 4.5)) : 0;
            glow(lean - half, -i, '#f9a34f', half * 2 + 1, flame);
            if (i < high * .76)
                glow(-Math.min(half, 1), -i, i < high * .45 ? '#fff1c1' : '#ffce77', Math.min(half, 1) * 2 + 1, flame);
        }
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
