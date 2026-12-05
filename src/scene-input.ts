import type { Presentation } from './display.js';
import { clamp, type Point } from './types.js';

type Camera = {
    layout: Presentation;
    pan: Point | null;
};

// Pan coordinates are fractions of the available travel, independent of screen size.
function moveCamera(camera: Camera, dx: number, dy: number): Point | undefined {
    const { layout, pan } = camera;
    const { overflowX, overflowY } = layout;
    const startX = pan?.x ?? (overflowX > 1 ? clamp(-layout.x / overflowX, 0, 1) : .5);
    const startY = pan?.y ?? (overflowY > 1 ? clamp(-layout.y / overflowY, 0, 1) : .5);
    const x = overflowX > 1 ? clamp(startX + dx / overflowX, 0, 1) : startX;
    const y = overflowY > 1 ? clamp(startY + dy / overflowY, 0, 1) : startY;
    if (x !== startX || y !== startY) return { x, y };
}

export function sceneInput(canvas: HTMLCanvasElement, getCamera: () => Camera | undefined,
    setPan: (pan: Point) => void, savePan: () => void, tap: (x: number, y: number) => void,
    showSettings?: () => void) {
    let active: { id: number; x: number; y: number; moved: boolean; held: boolean; panned: boolean } | undefined;
    let timer: number | undefined;
    function clearHold() {
        clearTimeout(timer);
        timer = undefined;
    }
    function finish() {
        clearHold();
        if (active?.panned) savePan();
        active = undefined;
        delete canvas.dataset.dragging;
    }
    function move(ev: PointerEvent) {
        if (!active || active.id !== ev.pointerId || active.held) return;
        const dx = active.x - ev.clientX, dy = active.y - ev.clientY;
        if (!active.moved && Math.hypot(dx, dy) <= 8) return;
        active.moved = true;
        clearHold();
        active.x = ev.clientX;
        active.y = ev.clientY;
        const camera = getCamera();
        if (!camera) return;
        canvas.dataset.dragging = 'true';
        const pan = moveCamera(camera, dx, dy);
        if (pan) {
            active.panned = true;
            setPan(pan);
        }
    }
    canvas.addEventListener('pointerdown', ev => {
        if (ev.button !== 0) return;
        // A second finger belongs to the browser's pinch gesture.
        if (active) { finish(); return; }
        if (ev.isPrimary === false) return;
        active = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false, held: false, panned: false };
        if (getCamera()) canvas.setPointerCapture(ev.pointerId);
        if (showSettings) {
            timer = window.setTimeout(() => {
                if (!active) return;
                active.held = true;
                showSettings();
            }, 750);
        }
    });
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', ev => {
        if (!active || active.id !== ev.pointerId || ev.button !== 0) return;
        move(ev);
        const tapped = !active.held && !active.moved;
        finish();
        if (tapped) tap(ev.clientX, ev.clientY);
    });
    for (const type of ['pointercancel', 'lostpointercapture', 'pointerleave'] as const) {
        canvas.addEventListener(type, ev => {
            if (active?.id === ev.pointerId && (type !== 'pointerleave' || !canvas.hasPointerCapture(ev.pointerId))) finish();
        });
    }
    window.addEventListener('blur', finish);
    canvas.addEventListener('keydown', ev => {
        if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.isComposing) return;
        const camera = getCamera();
        if (!camera) return;
        const { hostWidth, hostHeight } = camera.layout;
        let dx = 0, dy = 0;
        switch (ev.key) {
            case 'ArrowLeft': dx = -hostWidth / 8; break;
            case 'ArrowRight': dx = hostWidth / 8; break;
            case 'ArrowUp': dy = -hostHeight / 8; break;
            case 'ArrowDown': dy = hostHeight / 8; break;
            default: return;
        }
        ev.preventDefault();
        const pan = moveCamera(camera, dx, dy);
        if (pan) { setPan(pan); savePan(); }
    });
}
