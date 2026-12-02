import { lineFor, type SymbolKind } from './encounters.js';
import type { Resident } from './behaviour.js';
const symbols: Record<Exclude<SymbolKind, 'dots'>, string[]> = {
    heart: ['.rr.rr.', 'rWprppr', 'rpppppr', 'rpbbpbr', '.rbbbr.', '..rbr..', '...r...'],
    happy: ['.E...E.', 'E.E.E.E', '.......', 'B.....B', '.E...E.', '..EEE..'],
    note: ['..EEEEE', '..EuuEE', '..E...E', '..E...E', '.EE..EE', 'EuE.EuE', 'EE..EE.'],
    question: ['.EEE.', 'EE.EE', '...EE', '..EE.', '..E..', '.....', '..E..'],
    spark: ['...g...', '..gyg..', '.gyyyg.', 'gyyWyyg', '.gyyyg.', '..gyg..', '...g...']
};
const palette: Record<string, string> = { E: '#36475a', W: '#fff9dc', r: '#a54156', p: '#ff8393', b: '#f35a6f', B: '#ef9794', u: '#5aabbf', g: '#ab7038', y: '#ffca48' };
export function bubble(c: CanvasRenderingContext2D, a: Resident, elapsed: number, head: number) {
    const reply = lineFor(a, elapsed);
    if (!reply)
        return;
    const phase = reply.phase;
    const x = Math.round(a.x), y = Math.max(9, Math.round(a.y - head - 11) + (phase < .05 ? 1 : 0));
    const fill = (col: string, dx: number, dy: number, w: number, h: number) => {
        c.fillStyle = col;
        c.fillRect(x + dx, y + dy, w, h);
    };
    // A stepped balloon with a three-pixel pointer. Draw after the light pass
    // so responses keep the same contrast whether it is noon or midnight.
    const edge = '#334055', paper = '#fffbea';
    c.globalAlpha = Math.min(1, phase * 22, (1 - phase) * 22);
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
    if (reply.symbol === 'dots') {
        const n = Math.min(3, 1 + Math.floor(phase * 5));
        for (let i = 0; i < n; i++)
            fill(edge, -5 + 4 * i, phase * 5 - i < .52 ? -1 : 0, 2, 2);
    }
    else {
        const icon = symbols[reply.symbol];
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
