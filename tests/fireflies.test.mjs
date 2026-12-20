import assert from 'node:assert/strict';
import test from 'node:test';
import { Atmosphere, firefly, light } from '../dist/modules/atmosphere.js';
import { Random } from '../dist/modules/random.js';

test('A firefly drifts through long glints and fades to darkness without sharp flashes or turns', () => {
    const fps = 30;
    for (let i = 0; i < 30; i++) {
        let last, start, passes = 0, dark = 0, peak = 0, distance = 0;
        for (let frame = 0; frame < 60 * fps; frame++) {
            const p = firefly(frame / fps, i * .73, i);
            assert.ok(p.glow >= 0 && p.glow < .8);
            if (last) {
                const step = Math.hypot(p.x - last.x, p.y - last.y);
                assert.ok(step * fps < 3.6);
                assert.ok(Math.abs(last.glow - p.glow) * fps < .55);
                distance += step;
            }
            if (p.glow === 0) dark++;
            if (p.glow >= .25) start ??= frame;
            else if (start !== undefined) {
                if (start > 0) {
                    const duration = (frame - start) / fps;
                    assert.ok(duration > 6 && duration < 9);
                    passes++;
                }
                start = undefined;
            }
            peak = Math.max(peak, p.glow);
            last = p;
        }
        assert.ok(peak > .7 && dark / fps > 18 && distance > 45);
        assert.ok(passes >= 3 && passes <= 4);
    }
});

// Sample submitted center pixels before compositing. No special events,
// weather effects or Pokémon take part in this count.
test('A few staggered lights remain in the clearing without a long winter blackout', () => {
    const sun = light(22.5);
    for (const [season, low, high] of [['winter',1,2.5], ['spring',2.5,4], ['summer',4,5.5], ['autumn',2.5,4]]) {
        let total = 0, frames = 0, visible = 0;
        const c = { save() {}, clip() {}, restore() {}, drawImage() {}, fillRect() {
            if (this.fillStyle === '#faf1ab' && this.globalAlpha >= .25) visible++;
        }};
        const env = { current: {rain: 0, cloud: 0}, wind: () => .4, windDistance: 0, hour: 22.5,
            season: { blend: {from: season, to: season, mix: 0} } };
        for (const seed of [4101,5200,6954,321,42,777,5255,5282]) {
            const rng = new Random(seed ^ 88213);
            const air = Object.assign(Object.create(Atmosphere.prototype), {
                daylight: {draw() {}}, landscape: {},
                motes: Array.from({length: 64}, () => ({
                    x: rng.between(0,512), y: rng.between(0,300), k: rng.between(0,100)
                }))
            });
            let empty = 0;
            for (let frame = 0; frame < 120 * 8; frame++) {
                const time = frame / 8;
                env.animationTime = time * .54;
                visible = 0;
                air.finish(c, {time, env, nav: {}, cfg: {ambient: 1}}, env.animationTime, sun);
                empty = visible ? 0 : empty + 1;
                assert.ok(empty <= 8 && visible <= 7, season);
                total += visible;
                frames++;
            }
        }
        assert.ok(total / frames > low && total / frames < high, season);
    }
});
