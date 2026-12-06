import { clampZoom, type Anchor, type View } from './settings.js';
import { clamp, type Point } from './types.js';

const sceneWidth = 512, sceneHeight = 300;
// A 16:10 screen needs 6.67% stretch on one axis. Keep the same limit
// on much taller or wider screens and leave the remaining space to the frame.
const maximumStretch = 1.07;

export function viewport(width: number, height: number, dpr: number, view: View = 'fit', zoom = 1) {
    const fit = Math.min(width / sceneWidth, height / sceneHeight);
    const cover = Math.max(width / sceneWidth, height / sceneHeight);
    let scale = fit * dpr;
    if (view === 'fill') scale = cover * dpr;
    if (view === 'zoom') scale *= clampZoom(zoom);
    if (view === 'integer' && scale >= 1) scale = Math.floor(scale);
    if (view === 'adapt') return {
        width: Math.min(width, sceneWidth * fit * maximumStretch),
        height: Math.min(height, sceneHeight * fit * maximumStretch),
        scale
    };
    return { width: sceneWidth * scale / dpr, height: sceneHeight * scale / dpr, scale };
}

const focus: Record<Anchor, Point> = {
    center: { x: 256, y: 150 }, meadow: { x: 182, y: 173 }, lake: { x: 392, y: 143 }
};
export function presentation(width: number, height: number, dpr: number, view: View, anchor: Anchor, pan?: Point | null, zoom = 1) {
    const map = viewport(width, height, dpr, view, zoom);
    const cssScaleX = map.width / sceneWidth, cssScaleY = map.height / sceneHeight;
    const movable = view === 'fill' || view === 'zoom';
    const target = focus[movable ? anchor : 'center'];
    const position = movable && pan && Number.isFinite(pan.x) && Number.isFinite(pan.y) ? pan : null;
    function origin(gap: number, centeredOnTarget: number, fraction?: number) {
        if (gap >= 0) return gap / 2;
        return fraction === undefined ? clamp(centeredOnTarget, gap, 0) : gap * clamp(fraction, 0, 1);
    }
    // Keep the continuous camera position separate from the pixel-aligned drawing.
    // Feeding snapped positions into the next zoom step makes repeated tiny changes drift.
    const gapX = width - map.width, gapY = height - map.height;
    const cameraOrigin = {
        x: origin(gapX, width / 2 - target.x * cssScaleX, position?.x),
        y: origin(gapY, height / 2 - target.y * cssScaleY, position?.y)
    };
    function snap(css: number, gap: number) {
        const physical = Math.round(css * dpr);
        // Keep the far edge of a movable, fractional crop inside the map.
        return (gap < 0 && (position || view === 'zoom') ? Math.max(Math.ceil(gap * dpr), physical) : physical) / dpr;
    }
    const x = snap(cameraOrigin.x, gapX), y = snap(cameraOrigin.y, gapY);
    const left = Math.max(0, x), top = Math.max(0, y);
    const visibleWidth = Math.min(width, x + map.width) - left;
    const visibleHeight = Math.min(height, y + map.height) - top;
    const overflowX = Math.max(0, map.width - width), overflowY = Math.max(0, map.height - height);
    return { ...map, cameraOrigin, x, y, left, top, visibleWidth, visibleHeight, overflowX, overflowY, hostWidth: width, hostHeight: height,
        cssScale: map.scale / dpr, cssScaleX, cssScaleY };
}
export type Presentation = ReturnType<typeof presentation>;

// Keep the same world point under a pointer or a moving pinch midpoint.
// Both points are in host-local CSS pixels. A framed axis stays centered.
export function panForZoom(previous: Presentation, next: Presentation, from: Point, to: Point = from): Point {
    function axis(origin: number, oldSize: number, newSize: number, overflow: number, start: number, end: number) {
        if (overflow <= Number.EPSILON * newSize || oldSize <= 0) return .5;
        const mapFraction = clamp((start - origin) / oldSize, 0, 1);
        const pan = (mapFraction * newSize - end) / overflow;
        return Number.isFinite(pan) ? clamp(pan, 0, 1) : .5;
    }
    return {
        x: axis(previous.cameraOrigin.x, previous.width, next.width, next.overflowX, from.x, to.x),
        y: axis(previous.cameraOrigin.y, previous.height, next.height, next.overflowY, from.y, to.y)
    };
}

// The DOM rectangle already contains the crop offset, including in an iframe.
export function scenePoint(x: number, y: number, map: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
                           clip?: Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>): Point | undefined {
    if (clip && (x < clip.left || y < clip.top || x >= clip.right || y >= clip.bottom)) return;
    if (map.width <= 0 || map.height <= 0) return;
    const px = (x - map.left) * sceneWidth / map.width, py = (y - map.top) * sceneHeight / map.height;
    if (px >= 0 && py >= 0 && px < sceneWidth && py < sceneHeight) return { x: px, y: py };
}

export function observeDisplay(host: HTMLElement, measure: () => void) {
    let pending = 0, resolution: MediaQueryList | undefined;
    function schedule() {
        if (!pending) pending = requestAnimationFrame(() => { pending = 0; measure(); });
    }
    function watchDpr() {
        resolution?.removeListener(watchDpr);
        resolution = window.matchMedia?.('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
        resolution?.addListener(watchDpr);
        schedule();
    }
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(schedule);
    try { observer?.observe(host, { box: 'device-pixel-content-box' }); }
    catch { observer?.observe(host); }
    window.addEventListener('resize', schedule);
    const visual = window.visualViewport;
    let pendingVisual = 0;
    function updateVisibleArea() {
        pendingVisual = 0;
        if (!visual) return;
        const root = document.documentElement.style;
        const bounds = {
            '--visible-height': Math.floor(visual.height), '--visible-top': Math.round(visual.offsetTop),
            '--visible-width': Math.floor(visual.width), '--visible-left': Math.round(visual.offsetLeft)
        };
        // A pinch or keyboard transition can send multiple fractional changes in one frame.
        for (const [name, pixels] of Object.entries(bounds)) {
            const value = pixels + 'px';
            if (root.getPropertyValue(name) !== value) root.setProperty(name, value);
        }
    }
    function scheduleVisibleArea() {
        if (!pendingVisual) pendingVisual = requestAnimationFrame(updateVisibleArea);
    }
    visual?.addEventListener('resize', scheduleVisibleArea);
    visual?.addEventListener('scroll', scheduleVisibleArea);
    updateVisibleArea();
    watchDpr();
    return () => {
        if (pending) cancelAnimationFrame(pending);
        if (pendingVisual) cancelAnimationFrame(pendingVisual);
        observer?.disconnect();
        resolution?.removeListener(watchDpr);
        window.removeEventListener('resize', schedule);
        visual?.removeEventListener('resize', scheduleVisibleArea);
        visual?.removeEventListener('scroll', scheduleVisibleArea);
    };
}
