import { clamp } from './types.js';
// Pan coordinates are fractions of the available travel, independent of screen size.
function moveCamera(camera, dx, dy) {
    const { layout, pan } = camera;
    const { overflowX, overflowY } = layout;
    const startX = pan?.x ?? (overflowX > 1 ? clamp(-layout.x / overflowX, 0, 1) : .5);
    const startY = pan?.y ?? (overflowY > 1 ? clamp(-layout.y / overflowY, 0, 1) : .5);
    const x = overflowX > 1 ? clamp(startX + dx / overflowX, 0, 1) : startX;
    const y = overflowY > 1 ? clamp(startY + dy / overflowY, 0, 1) : startY;
    if (x !== startX || y !== startY)
        return { x, y };
}
function midpoint(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
export function sceneInput(canvas, getCamera, setPan, savePan, tap, showSettings, zoom) {
    const contacts = new Map();
    let holdTimer, wheelTimer, dirty = false;
    let safari;
    let lastCtrlWheel = -Infinity, lastPinchEnd = -Infinity;
    let cursor;
    function clearHold() {
        clearTimeout(holdTimer);
        holdTimer = undefined;
    }
    function commit() {
        clearTimeout(wheelTimer);
        wheelTimer = undefined;
        if (dirty) {
            dirty = false;
            savePan();
        }
    }
    function cancel() {
        clearHold();
        contacts.clear();
        safari = undefined;
        delete canvas.dataset.dragging;
        commit();
    }
    function capture(id) {
        // A system gesture may already have canceled a finger before capture.
        try {
            canvas.setPointerCapture(id);
        }
        catch { /* No live pointer to capture. */ }
    }
    function magnify(factor, from, to = from) {
        if (Number.isFinite(factor) && factor > 0 && zoom?.magnify(factor, from, to))
            dirty = true;
    }
    function move(ev) {
        const to = { x: ev.clientX, y: ev.clientY };
        if (ev.pointerType === 'mouse')
            cursor = to;
        const contact = contacts.get(ev.pointerId);
        if (!contact || contact.held)
            return;
        const from = contact.point;
        if (contacts.size > 1) {
            if (!zoom?.enabled()) {
                cancel();
                return;
            }
            const [a, b] = contacts.values();
            const was = midpoint(a.point, b.point);
            const span = Math.hypot(a.point.x - b.point.x, a.point.y - b.point.y);
            contact.point = to;
            if (contact !== a && contact !== b || from.x === to.x && from.y === to.y)
                return;
            const now = midpoint(a.point, b.point);
            const distance = Math.hypot(a.point.x - b.point.x, a.point.y - b.point.y);
            // Nearly coincident fingers still translate without dividing by a tiny span.
            magnify(span >= 4 && distance >= 4 ? distance / span : 1, was, now);
            canvas.dataset.dragging = 'true';
            return;
        }
        const dx = from.x - to.x, dy = from.y - to.y;
        if (!contact.moved && Math.hypot(dx, dy) <= 8)
            return;
        contact.moved = true;
        contact.point = to;
        clearHold();
        const camera = getCamera();
        if (!camera)
            return;
        canvas.dataset.dragging = 'true';
        const pan = moveCamera(camera, dx, dy);
        if (pan) {
            dirty = true;
            setPan(pan);
        }
    }
    canvas.addEventListener('pointerdown', ev => {
        if (ev.button !== 0 || contacts.has(ev.pointerId))
            return;
        const point = { x: ev.clientX, y: ev.clientY };
        if (contacts.size) {
            const first = contacts.values().next().value;
            // Other presentation modes hand the second finger back to the browser.
            if (!zoom?.enabled() || first.held || first.type !== 'touch' || ev.pointerType !== 'touch') {
                cancel();
                return;
            }
            clearHold();
            safari = undefined;
            first.moved = true;
            contacts.set(ev.pointerId, { point, type: 'touch', moved: true, held: false });
            capture(ev.pointerId);
            return;
        }
        if (ev.isPrimary === false)
            return;
        commit();
        const contact = { point, type: ev.pointerType, held: false, moved: false };
        contacts.set(ev.pointerId, contact);
        if (getCamera() || zoom?.enabled())
            capture(ev.pointerId);
        if (showSettings) {
            holdTimer = window.setTimeout(() => {
                if (contact.moved || contacts.get(ev.pointerId) !== contact)
                    return;
                contact.held = true;
                showSettings();
            }, 750);
        }
    });
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', ev => {
        const contact = contacts.get(ev.pointerId);
        if (!contact || ev.button !== 0)
            return;
        move(ev);
        const tapped = contacts.size === 1 && !contact.held && !contact.moved;
        if (contacts.size >= 2)
            lastPinchEnd = performance.now();
        contacts.delete(ev.pointerId);
        if (!contacts.size)
            cancel();
        if (tapped)
            tap(ev.clientX, ev.clientY);
    });
    for (const type of ['pointercancel', 'lostpointercapture', 'pointerleave']) {
        canvas.addEventListener(type, ev => {
            if (contacts.has(ev.pointerId) && (type !== 'pointerleave' || !canvas.hasPointerCapture(ev.pointerId)))
                cancel();
        });
    }
    const visibleRect = () => (canvas.parentElement ?? canvas).getBoundingClientRect();
    function center() {
        const box = visibleRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }
    canvas.addEventListener('wheel', ev => {
        if (!zoom?.enabled() || ev.deltaY === 0 || !Number.isFinite(ev.deltaY))
            return;
        ev.preventDefault();
        const now = performance.now();
        if (contacts.size || safari || ev.ctrlKey && now - lastPinchEnd < 180)
            return;
        if (ev.ctrlKey)
            lastCtrlWheel = now;
        const unit = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? visibleRect().height : 1;
        const pixels = clamp(ev.deltaY * unit, -640, 640);
        magnify(Math.exp(-pixels * (ev.ctrlKey ? .01 : .00065)), { x: ev.clientX, y: ev.clientY });
        clearTimeout(wheelTimer);
        wheelTimer = window.setTimeout(commit, 180);
    }, { passive: false });
    // Safari on macOS can send cumulative GestureEvent.scale without wheel events.
    // Use one stream per pinch when a host also delivers ctrl-wheel or touch pointers.
    function safariPoint(event) {
        if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY))
            return { x: event.clientX, y: event.clientY };
        return cursor ?? center();
    }
    canvas.addEventListener('gesturestart', ev => {
        if (!zoom?.enabled())
            return;
        ev.preventDefault();
        if (contacts.size || performance.now() - Math.max(lastCtrlWheel, lastPinchEnd) < 180)
            return;
        const event = ev;
        safari = { point: safariPoint(event), scale: event.scale > 0 ? event.scale : 1 };
    }, { passive: false });
    canvas.addEventListener('gesturechange', ev => {
        if (!zoom?.enabled())
            return;
        ev.preventDefault();
        if (!safari || contacts.size)
            return;
        const event = ev, point = safariPoint(event);
        if (!(event.scale > 0) || !Number.isFinite(event.scale))
            return;
        magnify(event.scale / safari.scale, safari.point, point);
        safari = { point, scale: event.scale };
    }, { passive: false });
    canvas.addEventListener('gestureend', ev => {
        if (zoom?.enabled())
            ev.preventDefault();
        if (!safari)
            return;
        safari = undefined;
        lastPinchEnd = performance.now();
        commit();
    }, { passive: false });
    window.addEventListener('blur', cancel);
    window.addEventListener('pagehide', cancel);
    document.addEventListener('visibilitychange', () => { if (document.hidden)
        cancel(); });
    canvas.addEventListener('keydown', ev => {
        if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.isComposing)
            return;
        if (zoom?.enabled() && ['+', '=', '-'].includes(ev.key)) {
            ev.preventDefault();
            magnify(ev.key === '-' ? 1 / 1.25 : 1.25, center());
            commit();
            return;
        }
        const camera = getCamera();
        if (!camera)
            return;
        const { hostWidth, hostHeight } = camera.layout;
        let dx = 0, dy = 0;
        switch (ev.key) {
            case 'ArrowLeft':
                dx = -hostWidth / 8;
                break;
            case 'ArrowRight':
                dx = hostWidth / 8;
                break;
            case 'ArrowUp':
                dy = -hostHeight / 8;
                break;
            case 'ArrowDown':
                dy = hostHeight / 8;
                break;
            default: return;
        }
        ev.preventDefault();
        const pan = moveCamera(camera, dx, dy);
        if (pan) {
            setPan(pan);
            dirty = true;
            commit();
        }
    });
}
