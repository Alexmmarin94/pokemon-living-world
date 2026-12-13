import type { Resident } from './behaviour.js';
import type { Point, Rect } from './types.js';

export type Footprint = { x: number; y: number; width: number; height: number; subject: boolean };

export type BodyDrawing = {
    image: HTMLImageElement;
    sx: number;
    sy: number;
    width: number;
    height: number;
};
type Layer = BodyDrawing & Point & {
    resident?: Resident;
    opacity: number;
};

// Keep the real frame, crop and painter's order. Reading a pixel is only needed on a tap.
export class ResidentPicking {
    private layers: Layer[] = [];
    private bodies: Layer[] = [];
    private sample?: CanvasRenderingContext2D;

    clear() {
        this.layers.length = this.bodies.length = 0;
    }

    body(resident: Resident, image: HTMLImageElement, sx: number, sy: number, x: number, y: number,
        width: number, height: number, opacity: number) {
        if (height <= 0 || opacity < .1) return;
        const layer = { resident, image, sx, sy, x, y, width, height, opacity };
        this.bodies.push(layer);
        this.layers.push(layer);
    }

    scenery(image: HTMLImageElement, rect: Rect, center: number, foot: number, opacity = 1, kind?: string) {
        if (!this.bodies.length || opacity < .1) return;
        // A blade can cross a resident's body while it walks through a patch.
        // Leave the blade painted and let the sprite's own alpha decide the tap.
        if (kind === 'grass' || kind === 'reeds' || kind === 'fern') return;
        const [sx, sy, width, height] = rect;
        const x = Math.round(center - width / 2), y = Math.round(foot - height + 1);
        for (const body of this.bodies) {
            if (body.x < x + width && x < body.x + body.width && body.y < y + height && y < body.y + body.height) {
                this.layers.push({ image, sx, sy, x, y, width, height, opacity });
                return;
            }
        }
    }

    footprints(subject: Resident, partner?: Resident): Footprint[] {
        return this.bodies.map(({ x, y, width, height, resident }) => ({
            x, y, width, height, subject: resident === subject || resident === partner
        }));
    }

    // The upper draw follows the real pose, including flight and the waterline.
    bodyFor(subject: Resident) {
        return this.bodies.find(layer => layer.resident === subject);
    }

    at(point: Point): Resident | undefined {
        const x = Math.floor(point.x), y = Math.floor(point.y);
        let transmission = 1;
        for (let i = this.layers.length - 1; i >= 0; i--) {
            const layer = this.layers[i], dx = x - layer.x, dy = y - layer.y;
            if (dx < 0 || dy < 0 || dx >= layer.width || dy >= layer.height) continue;
            if (!this.sample) {
                const pixel = document.createElement('canvas');
                pixel.width = pixel.height = 1;
                this.sample = pixel.getContext('2d', { willReadFrequently: true }) ?? undefined;
                if (!this.sample) return;
            }
            this.sample.clearRect(0, 0, 1, 1);
            this.sample.drawImage(layer.image, layer.sx + dx, layer.sy + dy, 1, 1, 0, 0, 1, 1);
            const alpha = this.sample.getImageData(0, 0, 1, 1).data[3] / 255 * layer.opacity;
            if (layer.resident && alpha * transmission >= .1) return layer.resident;
            transmission *= 1 - alpha;
            if (transmission < .1) return;
        }
    }
}
