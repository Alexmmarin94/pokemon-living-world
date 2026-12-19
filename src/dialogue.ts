import { lineFor, type SymbolKind } from './encounters.js';
import type { Resident } from './behaviour.js';
import type { Greeting } from './world.js';
import { clamp } from './types.js';
const symbols: Record<Exclude<SymbolKind, 'dots'>, string[]> = {
    chord: ['..rr....g', '..rpr...g', '..r.r...g', '..r...ggg', 'rrr..gyyg', 'rpr...gg.', 'rr.......'],
    tracks: ['.C.C.....', '.u.u.....', 'C...C....', 'u.C.u.E.E', '.CuC..u.u', '.CCC.E...', '.....u.E.', '......EuE', '......EEE'],
    flag: ['E.rrrr...', 'ErrWprrr.', 'ErpppWpr.', 'Errrrrpr.', 'E....rrr.', 'E........', 'E........', 'E........'],
    gift: ['..rr.rr..', '..rprpr..', 'ggggrgggg', 'gyyypyyyg', 'ggggrgggg', '.gWyryyg.', '.gyyryyg.', '.ggggggg.'],
    tree: ['...DDD...', '..DllLD..', '.DlmLLLD.', 'DlLLmmLLD', 'DmLLLmLmD', '.DDDgDDD.', '...ggg...', '..ggggg..'],
    acorn: ['.....gg..', '....g....', '..ggggg..', '.gEgggEg.', '.ggggggg.', '..gWyyg..', '..gyyyg..', '...gyg...', '....g....'],
    snow: ['.C..C..C.', '..C.C.C..', '...CuC...', 'CCCuWuCCC', '...CuC...', '..C.C.C..', '.C..C..C.'],
    snowman: ['..rrrr...', '..rpppr..', '.rrrrrrr.', '..CEWEC..', '..CWygC..', '.CrrrrrC.', '.CWWEWuC.', '.CuWEuuC.', '..CCCCC..'],
    rainbow: ['..rrrrr..', '.ryyyyyr.', 'ryLLLLLyr', 'yLuuuuuLy', 'LuCC.CCuL', 'uC.....Cu', 'C.......C'],
    pearl: ['...CCC...', '..CWWWC..', '.CWuuuuC.', '.CuWuupC.', '.CuupppC.', '..CpppC..', '.gCCCCCg.', '..ggggg..'],
    comet: ['......y.g', '.....yyg.', '...g.y...', '..gyg..y.', '.gyWyg...', '..gyg....', '...g.....'],
    heart: ['.rr.rr.', 'rWprppr', 'rpppppr', 'rpbbpbr', '.rbbbr.', '..rbr..', '...r...'],
    happy: ['.E...E.', 'E.E.E.E', '.......', 'B.....B', '.E...E.', '..EEE..'],
    yawn: ['E.E...E.E', '.E.....E.', '....E....', 'BB.ErE.BB', '...EpE...', '....E....'],
    note: ['..EEEEE', '..EuuEE', '..E...E', '..E...E', '.EE..EE', 'EuE.EuE', 'EE..EE.'],
    question: ['.EEE.', 'EE.EE', '...EE', '..EE.', '..E..', '.....', '..E..'],
    surprise: ['.rrr.', '.rpr.', '.rpr.', '.rrr.', '..r..', '.....', '..r..', '..r..'],
    berry: ['...gg.LL.', '....gLL..', '..rrgrr..', '.rWppppr.', '.rppppbr.', '.rpppbbr.', '..rbbbr..', '...rrr...'],
    bite: ['...gg.LL.', '....gLL..', '..rrgrr..', '.rWppy...', '.rpppyg..', '.rppbgy..', '..rbbbr..', '...rrr...'],
    leaf: ['.....DD', '...DLLD', '..DmlLD', '.DmlmD.', '.DlmD..', '.DD....', 'D......'],
    sprout: ['DD....DD.', 'DlD..DlLD', 'DmlDDmDD.', '.DDLD....', '...D.....', '...D.....', '..ggg....'],
    flower: ['...rrr...', '.rrppprr.', '.rpyWypr.', '..rpypr..', '..rrDrr..', '....D.LD.', '..DlDLD..', '...DDD...'],
    butterfly: ['CC.....CC', 'CuC.E.CuC', 'CuWE.EWuC', '.CCCECCC.', '..CuEuC..', '.CuCECuC.', '..C...C..'],
    mushroom: ['...rrr...', '..rppWr..', '.rWppppr.', 'rpppWWppr', 'rrrrrrrrr', '...gWg...', '...gWg...', '..ggggg..'],
    sun: ['...g...', '.g...g.', '..ggg..', 'g.gyg.g', '..ggg..', '.g...g.', '...g...'],
    cloud: ['...CCC...', '..CWWWC..', '.CCWWWCC.', 'CWWWWWWWC', 'CuuuuuuuC', '.CCCCCCC.'],
    drop: ['...C...', '..CuC..', '..CuC..', '.CWuuC.', 'CWuuuuC', 'CuuuuCC', '.CCCCC.'],
    wave: ['...CCCC..', '..CWWuC..', '.CWuCC...', '.CuC..CC.', 'CuuWCWuuC', '.CCCCCCC.'],
    fish: ['...CC....', '..CuuCC.C', '.CWEuuuCu', 'CuuuuuuCu', '.CCCCCC.C', '....C....'],
    shell: ['..ggggg..', '.gWyyWWg.', 'gWygygyWg', 'gyygygyyg', '.gyygyyg.', '..ggggg..', '..gyyyg..'],
    moon: ['..ggg..', '.gyg...', 'gWg....', 'gyg....', 'gyyg..g', '.gyyyg.', '..ggg..'],
    spark: ['...g...', '..gyg..', '.gyyyg.', 'gyyWyyg', '.gyyyg.', '..gyg..', '...g...']
};
const palette: Record<string, string> = {
    E: '#36475a', W: '#fff9dc', r: '#a54156', p: '#ff8393', b: '#f35a6f', B: '#ef9794',
    C: '#36567b', u: '#63bbd4', g: '#ab7038', y: '#ffca48', D: '#315b48', L: '#69a64e', l: '#b5db65', m: '#85ba53'
};
// Give the reply a physical beat. A listener leans in, then copies the
// speaker's hop, dips in a bow, or rocks to the answering note.
export function exchange(a: Resident, elapsed: number, reduced = false) {
    if (reduced) return { x: 0, lift: 0 };
    const first = a.uid < a.partner!;
    const pulse = (at: number, duration: number) =>
        Math.sin(Math.PI * clamp((elapsed - at * a.total) / duration, 0, 1)) ** 2;
    const nod = pulse(first ? .045 : .31, .75);
    const listen = pulse(first ? .32 : .055, 1.4);
    const when = first ? .565 : .69;
    const turn = pulse(when, .92);
    const play = a.interaction === 'play', bow = a.interaction === 'bow';
    const u = clamp((elapsed - when * a.total - .14) / .56, 0, 1);
    const hop = play ? 4 * u * (1 - u) : 0;
    const echo = pulse(first ? .79 : .83, .62);
    const sign = a.dir > 0 && a.dir < 4 ? 1 : a.dir > 4 ? -1 : 0;
    // Both sides use their shared conversation clock. Pausing to look at the
    // viewer freezes even the second half of a reply, without moving the feet.
    const topic = a.topic;
    if (topic === 'duet' || topic === 'chorus') {
        const u = clamp((elapsed / a.total - (first ? .12 : .34)) / (first ? .84 : .62), 0, 1);
        const sway = Math.sin(2 * Math.PI * u * (first ? 4 : 3)) * Math.sin(Math.PI * u);
        return { x: 2 * sign * sway, lift: 2 * sway ** 2 - nod };
    }
    if (topic === 'shade' || topic === 'lullaby') {
        const dip = pulse(first ? .57 : .68, 2.5);
        return { x: sign * (listen + dip), lift: -nod - 2 * dip };
    }
    const delighted = topic === 'race' || topic === 'snowball' || topic === 'surprise' || topic === 'harvest' || topic === 'rainbow';
    const wonder = topic === 'pearl' || topic === 'wish' || topic === 'present' || topic === 'blossom';
    if (delighted || wonder) {
        const gasp = pulse(first ? .44 : .60, .8);
        const at = first ? .754 : .786;
        const v = clamp((elapsed - at * a.total - .2) / .64, 0, 1);
        const joy = 4 * v * (1 - v);
        const bow = pulse(at, 1.22);
        const rise = delighted ? 6 * joy - pulse(at, .25) - pulse(at + .09, .25) : -2 * bow;
        return { x: sign * (listen - 2 * gasp + (delighted ? joy : 2 * bow)), lift: -nod + 2 * gasp + rise };
    }
    return {
        x: sign * (listen + (play ? 2 * hop : turn)),
        lift: -1.6 * nod + (play ? 4 * hop - pulse(when, .24) : bow ? -2 * turn : 2 * turn) + echo * 1.4
    };
}
// A tap is a glance at the viewer, separate from the conversation artwork.
// Only change the drawing. The resident still knows its original heading.
export function tapPose(g: Greeting | undefined, a: Resident, t: number, reduced: boolean) {
    if (!g?.hold || g.subject !== a && g.partner !== a) return;
    const listening = g.partner === a;
    const u = (t - g.started) / g.hold;
    if (u < 0 || u >= 1) return;
    const pulse = (start: number, end: number) =>
        Math.sin(Math.PI * clamp((u - start) / (end - start), 0, 1)) ** 2;
    const rise = listening ? pulse(.25, .97) : pulse(.13, .78);
    if (a.state === 'sleep') return { lift: 0, x: reduced ? 0 : rise };
    const lift = reduced ? 0 : (listening ? 2 : 3) * rise - pulse(0, .23);
    const turn = Math.min(u, 1 - u);
    let dir = a.dir;
    if (!listening && !a.flight && turn > .13) {
        const side = a.dir > 4 ? -1 : 1;
        const steps = turn > .28 && a.dir !== 4 ? 2 : 1;
        dir = (8 + side * Math.max(0, Math.min(a.dir, 8 - a.dir) - steps)) % 8;
    }
    return { lift, dir, x: 0 };
}

// Trace the glyph itself with one pixel of shade. Leave the meadow visible
// between the strokes and through the open counter of the question mark.
export function tapMark(c: CanvasRenderingContext2D, x: number, y: number, kind: Greeting['symbol']) {
    const icon = symbols[kind];
    const left = x - Math.floor(icon[0].length / 2), top = y - Math.floor(icon.length / 2);
    for (const outline of [true, false]) {
        c.fillStyle = outline ? '#443d46' : kind === 'question' ? '#fff4bd' : '#ffb65c';
        for (let j = 0; j < icon.length; j++) for (let i = 0; i < icon[j].length; i++) {
            if (icon[j][i] === '.') continue;
            if (outline) {
                c.fillRect(left + i - 1, top + j, 3, 1);
                c.fillRect(left + i, top + j - 1, 1, 3);
            } else c.fillRect(left + i, top + j, 1, 1);
        }
    }
}

export function sleepCue(c: CanvasRenderingContext2D, a: Resident, head: number, phase: number, dream: boolean) {
    const x = Math.round(a.x + (dream ? 6 + Math.sin(phase * 3) * 2 : 0));
    const y = Math.max(8, Math.round(a.y - head - (dream ? 3 + phase * 9 : 9 + phase * 2)));
    c.save();
    c.globalAlpha = Math.min(1, phase * 7, (1 - phase) * 4) * (dream ? .7 : .94);
    if (!dream) {
        c.fillStyle = '#384457';
        c.fillRect(x - 9, y - 4, 19, 9);
        c.fillRect(x - 7, y - 6, 15, 13);
        c.fillRect(x - 2, y + 6, 4, 2);
        c.fillRect(x - 1, y + 8, 2, 1);
        c.fillStyle = '#fff6db';
        c.fillRect(x - 8, y - 3, 17, 7);
        c.fillRect(x - 6, y - 5, 13, 11);
        c.fillRect(x - 1, y + 5, 2, 2);
    }
    for (let i = 0; i < (dream ? 2 : 3); i++) {
        if (phase < i * .12) continue;
        const left = x + (dream ? 0 : -6) + i * 4, top = y + 1 - i * 2;
        const size = i === 2 ? 5 : 3;
        c.fillStyle = dream ? '#f2e7cb' : '#455476';
        c.fillRect(left, top, size, 1);
        c.fillRect(left, top + size - 1, size, 1);
        for (let j = 1; j < size - 1; j++) c.fillRect(left + size - 1 - j, top + j, 1, 1);
    }
    c.restore();
}
export function bubble(c: CanvasRenderingContext2D, a: Resident, elapsed: number, head: number, reduced = false) {
    const reply = lineFor(a, elapsed);
    if (!reply)
        return;
    const phase = reply.phase;
    const beat = exchange(a, elapsed, reduced);
    const x = Math.round(a.x + beat.x), y = Math.max(9, Math.round(a.y - head - 11 - Math.max(0, beat.lift)) + (phase < .05 ? 1 : 0));
    balloon(c, x, y, reply.symbol, phase);
}
export function balloon(c: CanvasRenderingContext2D, x: number, y: number, symbol: SymbolKind, phase: number) {
    const fill = (col: string, dx: number, dy: number, w: number, h: number) => {
        c.fillStyle = col;
        c.fillRect(x + dx, y + dy, w, h);
    };
    // A stepped balloon with a three-pixel pointer. Draw after the light pass
    // so responses keep the same contrast whether it is noon or midnight.
    const edge = '#334055', paper = '#fffbea';
    const fade = symbol === 'yawn' ? 5 : 22;
    c.globalAlpha = Math.min(1, phase * fade, (1 - phase) * fade);
    fill(edge, -9, -4, 19, 9);
    fill(edge, -8, -5, 17, 11);
    fill(edge, -7, -6, 15, 13);
    fill(edge, -2, 7, 5, 1);
    fill(edge, -1, 8, 3, 1);
    fill(edge, 0, 9, 1, 1);
    fill(paper, -8, -4, 17, 9);
    fill(paper, -7, -5, 15, 11);
    fill('#c3d7cf', -7, 5, 15, 1);
    fill(paper, -2, 5, 5, 2);
    fill(paper, -1, 7, 3, 1);
    fill('#c3d7cf', 0, 8, 1, 1);
    if (symbol === 'dots') {
        const n = Math.min(3, 1 + Math.floor(phase * 12));
        for (let i = 0; i < n; i++)
            fill(edge, -5 + 4 * i, phase * 12 - i < .52 ? -1 : 0, 2, 2);
    }
    else {
        const icon = symbols[symbol];
        const left = Math.floor(icon[0].length / 2), top = Math.floor(icon.length / 2);
        for (let yy = 0; yy < icon.length; yy++)
            for (let xx = 0; xx < icon[yy].length; xx++) {
                const color = palette[icon[yy][xx]];
                if (color)
                    fill(color, xx - left, yy - top, 1, 1);
            }
    }
    c.globalAlpha = 1;
}

// A small sky-blue drop beside the question keeps a shower distinct from a tap.
export function rainMark(c: CanvasRenderingContext2D, x: number, y: number) {
    tapMark(c, x - 4, y, 'question');
    const drop = symbols.drop;
    for (let j = 0; j < drop.length; j++) for (let i = 0; i < drop[j].length; i++) {
        const color = palette[drop[j][i]];
        if (color) {
            c.fillStyle = color;
            c.fillRect(x + i + 1, y + j - 3, 1, 1);
        }
    }
}
