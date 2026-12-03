import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { performance } from 'node:perf_hooks';
const htmlPath = new URL('../Pokemon-Living-World.html', import.meta.url);
test('The portable entry point runs offline and hides every control in wallpaper mode', async () => {
    const html = fs.readFileSync(htmlPath, 'utf8');
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    assert.equal(scripts.length, 2);
    const loaded = [], errors = [], callbacks = [], listeners = {}, prefs = new Map();
    let dialogRemoved = false, draws = 0;
    class LocalImage {
        set src(data) {
            assert.ok(data.startsWith('data:image/png;base64,'));
            const png = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
            this.naturalWidth = png.readUInt32BE(16);
            this.naturalHeight = png.readUInt32BE(20);
            this.width = this.naturalWidth; this.height = this.naturalHeight;
            loaded.push(png.length);
            queueMicrotask(() => this.onload?.());
        }
    }
    const ctx = {
        save() {}, restore() {}, translate() {}, transform() {}, clip() {},
        getImageData(x,y,w,h) { return { data: new Uint8ClampedArray(w*h*4) }; }, putImageData() {},
        imageSmoothingEnabled: true, drawImage() {
            draws++;
        }, fillRect() {
        }, scale() {
        }, createRadialGradient() {
            return { addColorStop() {
                } };
        }
    };
    const canvas = {
        style: {}, dataset: {}, getContext: () => ctx, addEventListener: (k, fn) => {
            listeners[k] = fn;
        }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1024, height: 600 })
    };
    const debug = { hidden: true }, error = { hidden: true };
    const elements = { '#clearing': canvas, '#debug': debug, '#error': error, '#settings': { remove() {
                dialogRemoved = true;
            } } };
    const doc = {
        baseURI: 'about:blank', querySelector: key => elements[key], createElement: () => ({ getContext: () => ctx }), addEventListener() {
        }
    };
    const storage = { getItem: k => prefs.get(k) ?? null, setItem: (k, v) => prefs.set(k, v) };
    const win = { innerWidth: 1024, innerHeight: 600, devicePixelRatio: 1, localStorage: storage, addEventListener() {
        }, setTimeout() {
        } };
    const sandbox = {
        window: win, document: doc, performance, crypto: webcrypto, Image: LocalImage,
        Path2D: class { rect() {} },
        location: { search: '?wallpaper=1&debug=1&settings=1&time=12&seed=13' }, URL, URLSearchParams,
        requestAnimationFrame: fn => callbacks.push(fn), fetch: () => {
            throw Error('Unexpected fetch from portable build');
        },
        console: { error: (...e) => errors.push(e), log() {
            } }, clearTimeout() {
        }
    };
    vm.createContext(sandbox);
    for (const script of scripts)
        vm.runInContext(script, sandbox);
    for (let i = 0; i < 8; i++)
        await new Promise(r => setImmediate(r));
    assert.deepEqual(errors, []);
    assert.equal(error.hidden, true);
    assert.equal(canvas.dataset.ready, 'true');
    assert.equal(canvas.style.width, '1024px');
    assert.equal(canvas.style.height, '600px');
    assert.ok(loaded.length >= 5);
    assert.ok(draws > 100);
    assert.equal(dialogRemoved, true);
    assert.equal(debug.hidden, true);
    listeners.pointerdown({ button: 0, clientX: 740, clientY: 255 });
    listeners.pointerup({ button: 0, clientX: 740, clientY: 255 });
    assert.equal(typeof callbacks[0], 'function');
    callbacks[0](performance.now());
    assert.deepEqual(errors, []);
});
