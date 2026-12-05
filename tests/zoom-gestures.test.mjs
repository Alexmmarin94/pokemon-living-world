import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneInput } from '../dist/modules/scene-input.js';

class Surface {
    listeners = new Map();
    dataset = {};
    addEventListener(type, handler) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(handler);
        this.listeners.set(type, listeners);
    }
    send(type, data = {}) {
        const event = { preventDefault() { this.defaultPrevented = true; }, ...data };
        this.listeners.get(type)?.forEach(listener => listener(event));
        return !!event.defaultPrevented;
    }
}

function setup(t, enabled = true) {
    const canvas = new Surface(), win = new Surface(), doc = new Surface();
    const previousWindow = globalThis.window, previousDocument = globalThis.document;
    globalThis.window = win;
    globalThis.document = doc;
    t.after(() => {
        if (previousWindow) globalThis.window = previousWindow; else delete globalThis.window;
        if (previousDocument) globalThis.document = previousDocument; else delete globalThis.document;
    });
    let sequence = 0;
    const timers = new Map();
    win.setTimeout = callback => { const id = ++sequence; timers.set(id, callback); return id; };
    t.mock.method(globalThis, 'clearTimeout', id => timers.delete(id));
    const tick = () => {
        for (const [id, fn] of timers) { timers.delete(id); fn(); }
    };
    canvas.getBoundingClientRect = () => ({ left: -100, top: -100, width: 800, height: 600 });
    canvas.parentElement = { getBoundingClientRect: () => ({ left: 10, top: 20, width: 400, height: 300 }) };
    canvas.setPointerCapture = () => {};
    canvas.hasPointerCapture = () => true;
    const logs = { magnifications: [], pans: [], taps: [], holds: 0, saves: 0 };
    const camera = { layout: { x: -400, y: -200, overflowX: 800, overflowY: 400, hostWidth: 400, hostHeight: 300 }, pan: null };
    sceneInput(canvas, () => camera, pan => { camera.pan = pan; logs.pans.push(pan); },
        () => logs.saves++, (x, y) => logs.taps.push([x, y]), () => logs.holds++,
        { enabled: () => enabled, magnify: (factor, from, to) => { logs.magnifications.push({ factor, from, to }); return true; } });
    const finger = (type, id, x, y) => canvas.send(type, {
        pointerType: 'touch', pointerId: id, button: type === 'pointermove' ? -1 : 0,
        isPrimary: id === 1, clientX: x, clientY: y
    });
    const wheel = (deltaY, deltaMode = 0, ctrlKey = false) => canvas.send('wheel', { deltaY, deltaMode, ctrlKey, clientX: 123, clientY: 73 });
    return { canvas, win, doc, logs, finger, tick, wheel };
}

test('A moving pinch anchors both contact positions, continues into one-finger pan and leaves taps available afterwards', t => {
    const { logs, finger, tick } = setup(t);
    finger('pointerdown', 1, 100, 100);
    finger('pointerdown', 2, 200, 100);
    tick();
    assert.equal(logs.holds, 0);
    finger('pointermove', 2, 230, 110);
    assert.deepEqual(logs.magnifications[0], {
        factor: Math.hypot(130, 10) / 100, from: { x: 150, y: 100 }, to: { x: 165, y: 105 }
    });
    finger('pointerup', 2, 230, 110);
    finger('pointermove', 1, 105, 104);
    assert.deepEqual(logs.pans.at(-1), { x: .5 - 5 / 800, y: .5 - 4 / 400 });
    assert.equal(logs.saves, 0);
    finger('pointerup', 1, 105, 104);
    assert.equal(logs.saves, 1);
    assert.deepEqual(logs.taps, []);
    finger('pointerdown', 1, 103, 102);
    finger('pointerup', 1, 103, 102);
    assert.deepEqual(logs.taps, [[103, 102]]);
    finger('pointerdown', 1, 103, 102);
    tick();
    finger('pointerup', 1, 103, 102);
    assert.equal(logs.holds, 1);
    assert.equal(logs.taps.length, 1);
});

test('Mouse and trackpad wheels normalize lines/pages and persist each burst once even on navigation', t => {
    const { logs, wheel, tick, win, doc } = setup(t);
    assert.equal(wheel(-16), true);
    assert.equal(wheel(-1, 1), true);
    assert.equal(wheel(-1, 2), true);
    assert.equal(wheel(-5, 0, true), true);
    const [pixel, line, page, pinch] = logs.magnifications;
    assert.deepEqual(pixel, line);
    assert.equal(page.factor, Math.exp(300 * .00065));
    assert.deepEqual(pinch, { factor: Math.exp(.05), from: { x: 123, y: 73 }, to: { x: 123, y: 73 } });
    assert.equal(logs.saves, 0);
    win.send('pagehide');
    doc.hidden = true;
    doc.send('visibilitychange');
    tick();
    assert.equal(logs.saves, 1);
    wheel(100);
    tick();
    win.send('blur');
    assert.equal(logs.saves, 2);
});

test('Safari gesture changes use incremental scales and suppress duplicate ctrl-wheel events', t => {
    const { logs, canvas, wheel } = setup(t);
    assert.equal(canvas.send('gesturestart', { scale: 1, clientX: 110, clientY: 60 }), true);
    wheel(-19, 0, true);
    canvas.send('gesturechange', { scale: 1.5, clientX: 114, clientY: 62 });
    canvas.send('gesturechange', { scale: 2, clientX: 119, clientY: 68 });
    canvas.send('gestureend', { scale: 1 });
    wheel(-3, 0, true);
    assert.deepEqual(logs.magnifications, [
        { factor: 1.5, from: { x: 110, y: 60 }, to: { x: 114, y: 62 } },
        { factor: 2 / 1.5, from: { x: 114, y: 62 }, to: { x: 119, y: 68 } }
    ]);
    assert.equal(logs.saves, 1);
});

test('Browsers that report ctrl-wheel first keep that one stream, and keyboard zoom uses the visible center', t => {
    const { logs, canvas, wheel, tick } = setup(t);
    wheel(-8, 0, true);
    canvas.send('gesturestart', { scale: 1 });
    canvas.send('gesturechange', { scale: 1.4 });
    canvas.send('gestureend');
    tick();
    assert.equal(logs.magnifications.length, 1);
    assert.equal(logs.saves, 1);
    assert.equal(canvas.send('keydown', { key: '+', ctrlKey: true }), false);
    assert.equal(canvas.send('keydown', { key: '+' }), true);
    assert.deepEqual(logs.magnifications.at(-1), { factor: 1.25, from: { x: 210, y: 170 }, to: { x: 210, y: 170 } });
});

test('A cancelled pinch cannot produce a tap or an extra write', t => {
    const { canvas, logs, finger, tick, win } = setup(t);
    finger('pointerdown', 1, 110, 110);
    finger('pointerdown', 2, 210, 110);
    canvas.send('gesturestart', { scale: 1 });
    canvas.send('gesturechange', { scale: 2 });
    finger('pointermove', 2, 235, 113);
    finger('pointercancel', 1, 110, 110);
    finger('pointerup', 2, 235, 113);
    win.send('blur');
    tick();
    assert.equal(logs.magnifications.length, 1);
    assert.equal(logs.saves, 1);
    assert.deepEqual(logs.taps, []);
    assert.equal(logs.holds, 0);
});

test('The four existing views leave browser magnification alone and suppress a stray tap after two fingers', t => {
    const { logs, finger, canvas, wheel, tick } = setup(t, false);
    assert.equal(wheel(-100, 0, true), false);
    assert.equal(canvas.send('gesturestart', { scale: 1 }), false);
    assert.equal(canvas.send('keydown', { key: '+' }), false);
    finger('pointerdown', 1, 100, 100);
    finger('pointerdown', 2, 200, 100);
    finger('pointerup', 2, 200, 100);
    finger('pointerup', 1, 100, 100);
    tick();
    assert.deepEqual(logs, { magnifications: [], pans: [], taps: [], holds: 0, saves: 0 });
});
