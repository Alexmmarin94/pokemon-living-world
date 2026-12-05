import type { Anchor, View } from './settings.js';
import { clamp, type Point } from './types.js';

const sceneWidth = 512, sceneHeight = 300;
// 16:9 and 16:10 can fill the screen by trimming only the outer scenery.
// Beyond that, progressively give the pixels back to the map and show the forest.
const gentleCrop = .065, wholeScene = .13;
function autoScale(fit: number, cover: number) {
    if (fit <= 0 || cover === fit) return fit;
    const crop = 1 - fit / cover;
    if (crop <= gentleCrop) return cover;
    if (crop >= wholeScene) return fit;
    const t = (crop - gentleCrop) / (wholeScene - gentleCrop);
    const eased = t * t * (3 - 2 * t);
    return fit / (1 - gentleCrop * (1 - eased));
}

export function viewport(width: number, height: number, dpr: number, view: View = 'fit') {
    const fit = Math.min(width / sceneWidth, height / sceneHeight);
    const cover = Math.max(width / sceneWidth, height / sceneHeight);
    let scale = fit * dpr;
    if (view === 'auto') scale = autoScale(fit, cover) * dpr;
    if (view === 'fill') scale = cover * dpr;
    if (view === 'integer' && scale >= 1) scale = Math.floor(scale);
    return { width: sceneWidth * scale / dpr, height: sceneHeight * scale / dpr, scale };
}

const focus: Record<Anchor, Point> = {
    center: { x: 256, y: 150 }, meadow: { x: 182, y: 173 }, lake: { x: 392, y: 143 }
};
export function presentation(width: number, height: number, dpr: number, view: View, anchor: Anchor, pan?: Point | null) {
    const map = viewport(width, height, dpr, view);
    const s = map.scale / dpr;
    const target = focus[view === 'fill' ? anchor : 'center'];
    const position = view === 'fill' && pan && Number.isFinite(pan.x) && Number.isFinite(pan.y) ? pan : null;
    function origin(extent: number, host: number, point: number, fraction?: number) {
        const gap = host - extent;
        if (fraction !== undefined && gap < 0) {
            // Round inside the interval, including at the far end of a fractional crop.
            const physical = Math.round(gap * clamp(fraction, 0, 1) * dpr);
            return Math.max(Math.ceil(gap * dpr), physical) / dpr;
        }
        const css = gap < 0 ? clamp(host / 2 - point * s, gap, 0) : gap / 2;
        return Math.round(css * dpr) / dpr;
    }
    const x = origin(map.width, width, target.x, position?.x), y = origin(map.height, height, target.y, position?.y);
    const left = Math.max(0, x), top = Math.max(0, y);
    const visibleWidth = Math.min(width, x + map.width) - left;
    const visibleHeight = Math.min(height, y + map.height) - top;
    const overflowX = Math.max(0, map.width - width), overflowY = Math.max(0, map.height - height);
    return { ...map, x, y, left, top, visibleWidth, visibleHeight, overflowX, overflowY, hostWidth: width, hostHeight: height, cssScale: s };
}
export type Presentation = ReturnType<typeof presentation>;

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
    function keyboard() {
        if (!visual) return;
        const root = document.documentElement.style;
        root.setProperty('--visible-height', visual.height + 'px');
        root.setProperty('--visible-top', visual.offsetTop + 'px');
        root.setProperty('--visible-width', visual.width + 'px');
        root.setProperty('--visible-left', visual.offsetLeft + 'px');
    }
    visual?.addEventListener('resize', keyboard);
    visual?.addEventListener('scroll', keyboard);
    keyboard();
    watchDpr();
    return () => {
        if (pending) cancelAnimationFrame(pending);
        observer?.disconnect();
        resolution?.removeListener(watchDpr);
        window.removeEventListener('resize', schedule);
        visual?.removeEventListener('resize', keyboard);
        visual?.removeEventListener('scroll', keyboard);
    };
}
