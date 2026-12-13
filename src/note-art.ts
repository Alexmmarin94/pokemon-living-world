type Context = CanvasRenderingContext2D;
export type Habitat = 'meadow' | 'lake' | 'sky';

// The tiny four-point stars use the same pixels on a visitor and its note.
export function glint(c: Context, x: number, y: number, r: number) {
    c.fillStyle = '#995829';
    c.fillRect(x - r, y, 2 * r + 1, 1);
    c.fillRect(x, y - r, 1, 2 * r + 1);
    if (r > 1) {
        c.fillRect(x - 1, y - 1, 3, 3);
        c.fillStyle = '#ffcb48';
        c.fillRect(x - r + 1, y, 2 * r - 1, 1);
        c.fillRect(x, y - r + 1, 1, 2 * r - 1);
    }
    c.fillStyle = '#fffde5';
    c.fillRect(x, y, 1, 1);
}

export function shinyBadge(canvas: HTMLCanvasElement) {
    canvas.width = 22;
    canvas.height = 12;
    const c = canvas.getContext('2d')!;
    glint(c, 4, 6, 4);
    glint(c, 9, 2, 2);
    glint(c, 9, 9, 1);
    c.fillStyle = '#354d4c';
    c.fillRect(13, 2, 5, 7);
    c.fillRect(12, 3, 7, 5);
    c.fillRect(17, 7, 2, 2);
    c.fillRect(18, 8, 2, 2);
    c.fillRect(19, 9, 2, 2);
    c.fillStyle = '#91ced3';
    c.fillRect(14, 3, 3, 5);
    c.fillRect(13, 4, 5, 3);
    c.fillStyle = '#fffcea';
    c.fillRect(14, 4, 2, 1);
    c.fillRect(14, 5, 1, 1);
}

// A small landscape along the foot of the heading. Leave the sky behind
// the name clear, even when the translated note or the camera changes.
export function noteLandscape(canvas: HTMLCanvasElement, habitat: Habitat) {
    const w = canvas.width = Math.round(canvas.clientWidth / 2);
    const h = canvas.height = Math.round(canvas.clientHeight / 2);
    const c = canvas.getContext('2d')!;
    const lake = habitat === 'lake', sky = habitat === 'sky';
    const rect = (color: string, x: number, y: number, width: number, height = 1) => {
        c.fillStyle = color;
        c.fillRect(x, h + y, width, height);
    };
    rect(sky ? '#d9ecf4' : lake ? '#d5eee9' : '#e8efd6', 0, -h, w, h);
    rect(sky ? '#ffe8c9' : lake ? '#fff0c8' : '#fff1be', 0, -8, w, 8);
    const sun = w - 29;
    rect('#ffd482', sun - 4, -11, 9, 6);
    rect('#ffd482', sun - 3, -12, 7, 8);
    rect('#fff4bb', sun - 2, -11, 5, 2);
    for (const [x, y] of [[3, -6], [w - 43, -8], [w - 15, -7]]) {
        rect('#fffbea', x, y, 14, 2);
        rect('#fffbea', x + 3, y - 1, 7);
        rect('#fffbea', x + 5, y - 2, 3);
    }
    for (let x = 0; x < w; x++) {
        const far = Math.round(4 + Math.sin(x * .2) + Math.cos(x * .14));
        const near = Math.round(3 + 1.4 * Math.cos(x * .12));
        rect(sky ? '#a3bcc9' : lake ? '#89bfbb' : '#a6c58e', x, -far, 1, far);
        rect(sky ? '#7999b0' : lake ? '#598e88' : '#698e64', x, -near, 1, near);
    }
    if (sky) {
        for (const [x, y] of [[w - 36, -10], [w - 45, -7], [w - 27, -7]]) {
            rect('#456080', x, y, 2);
            rect('#456080', x + 2, y + 1, 1);
            rect('#456080', x + 3, y, 2);
        }
        rect('#ffe5bd', 0, -1, w);
    } else if (lake) {
        rect('#559ba5', 0, -4, w, 4);
        rect('#7cbebf', 0, -4, w);
        for (let x = 3; x < w; x += 16) {
            rect('#b9e3ce', x, -3, 6);
            rect('#86c7c6', x + 8, -1, 5);
        }
        rect('#ffeab4', sun - 6, -4, 11);
        rect('#fbd597', sun - 3, -2, 5);
        for (const x of [2, 6, 11, w - 14, w - 9, w - 6, w - 3]) {
            const n = 6 + x % 4;
            rect('#436b50', x, -n, 1, n);
            rect('#89583e', x, -n, 1, 3);
            rect('#719356', x + 1, -3, 1, 3);
        }
    } else {
        for (const x of [3, 7, w - 22, w - 17, w - 10, w - 5]) {
            const n = 6 + x % 4;
            rect('#416951', x, -n, 1, n);
            rect('#557c52', x - 1, 2 - n, 3, 2);
            rect('#416951', x - 2, 4 - n, 5, 2);
        }
        rect('#83a858', 0, -2, w, 2);
        for (let x = 9; x < w; x += 19) {
            rect('#3b6552', x, -2, 1, 2);
            rect('#fff5c8', x - 1, -3, 3);
            rect('#dc865b', x, -3, 1);
        }
    }
}
