import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STEP, World } from '../dist/modules/world.js';
import { presentation, scenePoint } from '../dist/modules/display.js';
import { fromURL, wallpaperLink } from '../dist/modules/settings.js';

const hosts = [[1024,600], [512,300], [1366,768], [1920,1080], [1280,800],
    [1024,768], [3440,1440], [390,844], [844,390], [320,568], [513,301], [511,299], [1025,599]];
const near = (a,b,tolerance=1e-8) => assert.ok(Math.abs(a-b) <= tolerance, a + ' vs ' + b);
const modes = ['auto','fill','integer'], anchors = ['center','meadow','lake'];

test('The 512 × 300 world fits uniformly, meets physical-pixel alignment and round-trips pointer coordinates', () => {
    for (const [width,height] of hosts) for (const dpr of [1,1.25,1.5,2,3]) {
        for (const mode of modes) for (const anchor of anchors) {
            const p = presentation(width,height,dpr,mode,anchor);
            const fit = Math.min(width/512,height/300), cover = Math.max(width/512,height/300);
            near(p.cssScale, mode === 'fill' ? cover : mode === 'integer' && fit*dpr >= 1 ? Math.floor(fit*dpr)/dpr : fit);
            near(p.width/512,p.height/300);
            near(p.x*dpr, Math.round(p.x*dpr)); near(p.y*dpr, Math.round(p.y*dpr));
            if (mode === 'fill') {
                near(p.visibleWidth,width,1/dpr); near(p.visibleHeight,height,1/dpr);
            } else {
                near(p.visibleWidth,p.width,1/dpr); near(p.visibleHeight,p.height,1/dpr);
            }
            const map = { left:p.x+9,top:p.y+17,width:p.width,height:p.height };
            const clip = { left:p.left+9,top:p.top+17,right:p.left+9+p.visibleWidth,bottom:p.top+17+p.visibleHeight };
            for (const u of [.001,.5,.999]) for (const v of [.001,.5,.999]) {
                const x = clip.left+u*p.visibleWidth, y = clip.top+v*p.visibleHeight;
                const point = scenePoint(x,y,map,clip);
                near(map.left+point.x*p.cssScale,x); near(map.top+point.y*p.cssScale,y);
            }
            assert.equal(scenePoint(clip.left-1,clip.top+8,map,clip),undefined);
            assert.equal(scenePoint(clip.left,clip.bottom,map,clip),undefined);
            assert.equal(scenePoint(clip.right,clip.top,map,clip),undefined);
        }
    }
});

test('Fill focus is fixed, clamped within both axes, and matters only when that axis crops', () => {
    const layouts = (w,h,mode) => anchors.map(a => presentation(w,h,1,mode,a));
    const [c,m,l] = layouts(390,844,'fill');
    assert.ok(l.x < c.x && c.x < m.x);
    assert.ok(l.x >= 390 - l.width - 1 && m.x <= 0);
    assert.equal(l.y,m.y);
    const [x,y,z] = layouts(3440,1440,'fill');
    assert.equal(x.x,0); assert.equal(y.x,z.x);
    assert.ok(y.y <= x.y && x.y <= z.y);
    for (const mode of ['auto','integer']) {
        const [a,b,c] = layouts(390,844,mode);
        assert.deepEqual(a,b); assert.deepEqual(b,c);
    }
});

test('Framing survives legacy and malformed URLs and travels to a fresh Plash profile', () => {
    const url = s => new URLSearchParams(s);
    const legacy = { seed:631, fps:15, preset:'lively' };
    const migrated = fromURL(url('wallpaper=1'),legacy,902);
    assert.equal(migrated.view,'auto'); assert.equal(migrated.seed,631); assert.equal(migrated.fps,15);
    const saved = { ...migrated,view:'integer',anchor:'lake',shortcuts:false };
    assert.deepEqual(fromURL(url('view=fit&anchor=right'),saved,3),saved);
    assert.deepEqual(fromURL(url('view=fill'),saved,3),{ ...saved,view:'fill' });
    const copied = new URL(wallpaperLink(saved,'https://example.com/?settings=1'));
    assert.equal(copied.searchParams.get('wallpaper'),'1');
    assert.deepEqual(fromURL(copied.searchParams,undefined,3),saved);
});

test('Identical gameplay keeps the same actor history, reservations and random streams when framing and rendering rate change', () => {
    const json = name => JSON.parse(readFileSync(new URL('../dist/art/'+name+'.json',import.meta.url)));
    const map = json('map'), species = json('species');
    const start = Date.UTC(2026,0,1,13);
    const make = () => new World(map,species,fromURL(new URLSearchParams('seed=5571&time=13'),undefined,99),start,new Set());
    const a = make(), b = make();
    for (let i=0; i<1200; i++) {
        if (i%69 === 0) {
            const n = Math.floor(i/69);
            const before = b.cfg;
            b.cfg = { ...before, view:modes[n%3], anchor:anchors[(n+1)%3], fps:[60,15,30][n%3] };
            b.populationChanged(before);
            const [w,h] = hosts[n%hosts.length];
            presentation(w,h,[1,1.25,2][n%3],b.cfg.view,b.cfg.anchor);
        }
        if (i===250) { a.invite(194,'water'); b.invite(194,'water'); }
        const now = start+i*STEP*1000;
        a.step(STEP,now); b.step(STEP,now);
        if (i%80 === 0) {
            assert.deepEqual(b.residents,a.residents);
            assert.deepEqual(b.snapshot(),a.snapshot());
            assert.equal(b.rng.state,a.rng.state);
        }
    }
});
