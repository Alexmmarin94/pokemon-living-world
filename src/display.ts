import type { Anchor, View } from './settings.js';
import type { Point } from './types.js';

const sceneWidth = 512, sceneHeight = 300;
export function viewport(width: number, height: number, dpr: number, view: View = 'auto') {
    const fit = Math.min(width / sceneWidth, height / sceneHeight);
    const physical = fit * dpr;
    const scale = view === 'fill' ? Math.max(width / sceneWidth, height / sceneHeight) * dpr :
        view === 'integer' && physical >= 1 ? Math.floor(physical) : physical;
    return { width: sceneWidth * scale / dpr, height: sceneHeight * scale / dpr, scale };
}

const focus: Record<Anchor, Point> = {
    center: { x: 256, y: 150 }, meadow: { x: 182, y: 173 }, lake: { x: 392, y: 143 }
};
export function presentation(width: number, height: number, dpr: number, view: View, anchor: Anchor) {
    const map = viewport(width, height, dpr, view);
    const s = map.scale / dpr;
    const target = focus[view === 'fill' ? anchor : 'center'];
    function origin(extent: number, host: number, point: number) {
        const gap = host - extent;
        const css = gap < 0 ? Math.max(gap, Math.min(0, host / 2 - point * s)) : gap / 2;
        return Math.round(css * dpr) / dpr;
    }
    const x = origin(map.width, width, target.x), y = origin(map.height, height, target.y);
    const left = Math.max(0, x), top = Math.max(0, y);
    const visibleWidth = Math.min(width, x + map.width) - left;
    const visibleHeight = Math.min(height, y + map.height) - top;
    return { ...map, x, y, left, top, visibleWidth, visibleHeight, hostWidth: width, hostHeight: height, cssScale: s };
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
