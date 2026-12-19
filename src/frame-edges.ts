import type { Resident } from './behaviour.js';
import type { Presentation } from './display.js';
import { clamp } from './types.js';

export function framedEdges(layout: Presentation) {
    const left = layout.x >= .75;
    const right = layout.hostWidth - layout.x - layout.width >= .75;
    const top = layout.y >= .75;
    const bottom = layout.hostHeight - layout.y - layout.height >= .75;
    return left || right || top || bottom ? { left, right, top, bottom } : undefined;
}

export type FramedEdges = ReturnType<typeof framedEdges>;
export const EDGE_FADE_PIXELS = 16;

const trail = { left: false, right: false, top: true, bottom: true };

// Only journeys that actually cross the frame need a fade. The east bank
// is playable all the way to the trees, even with a visible forest margin.
export function residentEdges(a: Resident, framed: FramedEdges): FramedEdges {
    if (a.passage === 'trail') return trail;
    if (a.lane === 'air' || a.species.appearance === 'extraordinary') return framed;
    return undefined;
}

// A character emerges as a whole after its sampled sprite cell enters the clearing.
// The same distance rule fades it out before any painted pixels can be cut.
export function edgeOpacity(edges: FramedEdges, x: number, y: number, width: number, height: number) {
    if (!edges) return 1;
    const distance = Math.min(edges.left ? x : Infinity, edges.right ? 512 - x - width : Infinity,
        edges.top ? y : Infinity, edges.bottom ? 300 - y - height : Infinity);
    const t = clamp(distance / EDGE_FADE_PIXELS, 0, 1);
    return t * t * (3 - 2 * t);
}
