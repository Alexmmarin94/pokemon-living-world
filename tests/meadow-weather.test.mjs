import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, STEP } from '../dist/modules/world.js';
import { settings } from '../dist/modules/settings.js';
import { noticeWeather } from '../dist/modules/meadow-weather.js';
import { blossom } from '../dist/modules/cozy-sites.js';

const read = file => JSON.parse(fs.readFileSync(new URL('../public/art/' + file, import.meta.url)));
test('The petal leaves an open flower and signals its visible landing once', () => {
    const w = new World(read('map.json'), read('species.json'), settings({seed:4101,time:'fixed',hour:13,weather:'clear'}), 0);
    const event = {id:'C-E01', age:0, duration:24, origin:{x:318,y:118}, seed:4101};
    const signals = [];
    w.cozy.observe = e => { if (e.stage === 'signal') signals.push(e); };
    for(let i=0;i<8/STEP;i++){
        noticeWeather(w,event,STEP);
        event.age+=STEP;
        w.time+=STEP;
    }
    const p = w.cozy.petal;
    assert.ok(p);
    assert.equal(blossom(w,p.from.i),'open');
    assert.ok(w.nav.can(w.nav.index(p),p.wet?'water':'land'));
    assert.equal(signals.length,1);
    assert.equal(signals[0].family,'C-E01');
    assert.deepEqual(signals[0].point,{x:p.x,y:p.y});
});
