// Keep the real frame, crop and painter's order. Reading a pixel is only needed on a tap.
export class ResidentPicking {
    layers = [];
    bodies = [];
    sample;
    clear() {
        this.layers.length = this.bodies.length = 0;
    }
    body(resident, image, sx, sy, x, y, width, height, opacity) {
        if (height <= 0 || opacity < .1)
            return;
        const layer = { resident, image, sx, sy, x, y, width, height, opacity };
        this.bodies.push(layer);
        this.layers.push(layer);
    }
    scenery(image, rect, center, foot, opacity = 1, kind) {
        if (!this.bodies.length || opacity < .1)
            return;
        // A blade can cross a resident's body while it walks through a patch.
        // Leave the blade painted and let the sprite's own alpha decide the tap.
        if (kind === 'grass' || kind === 'reeds' || kind === 'fern')
            return;
        const [sx, sy, width, height] = rect;
        const x = Math.round(center - width / 2), y = Math.round(foot - height + 1);
        for (const body of this.bodies) {
            if (body.x < x + width && x < body.x + body.width && body.y < y + height && y < body.y + body.height) {
                this.layers.push({ image, sx, sy, x, y, width, height, opacity });
                return;
            }
        }
    }
    footprints(subject, partner) {
        return this.bodies.map(({ x, y, width, height, resident }) => ({
            x, y, width, height, subject: resident === subject || resident === partner
        }));
    }
    // The upper draw follows the real pose, including flight and the waterline.
    bodyFor(subject) {
        return this.bodies.find(layer => layer.resident === subject);
    }
    at(point) {
        const x = Math.floor(point.x), y = Math.floor(point.y);
        let transmission = 1;
        for (let i = this.layers.length - 1; i >= 0; i--) {
            const layer = this.layers[i], dx = x - layer.x, dy = y - layer.y;
            if (dx < 0 || dy < 0 || dx >= layer.width || dy >= layer.height)
                continue;
            if (!this.sample) {
                const pixel = document.createElement('canvas');
                pixel.width = pixel.height = 1;
                this.sample = pixel.getContext('2d', { willReadFrequently: true }) ?? undefined;
                if (!this.sample)
                    return;
            }
            this.sample.clearRect(0, 0, 1, 1);
            this.sample.drawImage(layer.image, layer.sx + dx, layer.sy + dy, 1, 1, 0, 0, 1, 1);
            const alpha = this.sample.getImageData(0, 0, 1, 1).data[3] / 255 * layer.opacity;
            if (layer.resident && alpha * transmission >= .1)
                return layer.resident;
            transmission *= 1 - alpha;
            if (transmission < .1)
                return;
        }
    }
}
