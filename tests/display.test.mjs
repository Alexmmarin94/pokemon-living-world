import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STEP, World } from '../dist/modules/world.js';
import { presentation, scenePoint } from '../dist/modules/display.js';
import { fromURL, wallpaperLink } from '../dist/modules/settings.js';

const hosts = [[1024,600], [512,300], [1366,768], [1920,1080], [1280,800],
    [1024,768], [3440,1440], [390,844], [844,390], [320,568], [513,301], [511,299], [1025,599]];
const near = (a,b,tolerance=1e-8) => assert.ok(Math.abs(a-b) <= tolerance, a + ' vs ' + b);
const modes = ['adapt','fit','fill','integer'], anchors = ['center','meadow','lake'];

test('Framing aligns to physical pixels and round-trips the visible map on each axis', () => {
    for (const [width,height] of hosts) for (const dpr of [1,1.25,1.5,2,3]) {
        for (const mode of modes) for (const anchor of anchors) {
            const p = presentation(width,height,dpr,mode,anchor);
            const fit = Math.min(width/512,height/300), cover = Math.max(width/512,height/300);
            near(p.cssScale, mode === 'fill' ? cover : mode === 'integer' && fit*dpr >= 1 ? Math.floor(fit*dpr)/dpr : fit);
            near(p.width/512,p.cssScaleX); near(p.height/300,p.cssScaleY);
            if (mode !== 'adapt') near(p.cssScaleX,p.cssScaleY);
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
                near(map.left+point.x*p.cssScaleX,x); near(map.top+point.y*p.cssScaleY,y);
            }
            assert.equal(scenePoint(clip.left-1,clip.top+8,map,clip),undefined);
            assert.equal(scenePoint(clip.left,clip.bottom,map,clip),undefined);
            assert.equal(scenePoint(clip.right,clip.top,map,clip),undefined);
        }
    }
});

test('Whole scene preserves the native aspect ratio and Adapt fills common screens without cropping', () => {
    for (const [w,h] of [[1024,600],[1920,1080],[1280,800],[1024,768],[390,844],[3440,1440]]) {
        const whole = presentation(w,h,2,'fit','center');
        near(whole.width/whole.height,512/300);
        near(whole.overflowX,0); near(whole.overflowY,0);
        const adapt = presentation(w,h,2,'adapt','center');
        near(adapt.overflowX,0); near(adapt.overflowY,0);
        near(adapt.width,adapt.visibleWidth); near(adapt.height,adapt.visibleHeight);
        if (w === 390 || w === 3440 || h === 768) {
            near(Math.max(adapt.cssScaleX,adapt.cssScaleY)/Math.min(adapt.cssScaleX,adapt.cssScaleY),1.07);
            assert.ok(adapt.x > 0 || adapt.y > 0, 'Unfilled space becomes frame');
        } else {
            near(adapt.width,w); near(adapt.height,h);
            near(adapt.x,0); near(adapt.y,0);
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
    for (const mode of ['adapt','fit','integer']) {
        const [a,b,c] = layouts(390,844,mode);
        assert.deepEqual(a,b); assert.deepEqual(b,c);
    }
});

test('Fill drag uses the available crop on each screen and stays inside its edges on fractional pixel grids', () => {
    for (const [w,h] of [[390,844],[844,390],[513.1,301.7],[1024,600]]) for (const dpr of [1,1.25,2]) {
        for (const fraction of [-.3,0,.24,.63,1,1.3]) {
            const point = {x:fraction,y:1-fraction};
            const p = presentation(w,h,dpr,'fill','meadow',point);
            for (const [v,offset,overflow] of [[point.x,p.x,p.overflowX],[point.y,p.y,p.overflowY]]) {
                near(offset*dpr,Math.round(offset*dpr));
                near(offset,-Math.max(0, Math.min(1,v))*overflow,1/dpr);
                assert.ok(offset <= 1e-8 && offset >= -overflow-1e-8);
            }
            near(p.visibleWidth,w); near(p.visibleHeight,h);
            for (const mode of ['adapt','fit','integer']) assert.deepEqual(
                presentation(w,h,dpr,mode,'meadow',point), presentation(w,h,dpr,mode,'meadow')
            );
        }
        assert.deepEqual(presentation(w,h,dpr,'fill','lake',{x:NaN,y:0}),presentation(w,h,dpr,'fill','lake'));
    }
});

test('Framing survives legacy and malformed URLs and travels to a fresh Plash profile', () => {
    const url = s => new URLSearchParams(s);
    const legacy = { seed:631, fps:15, preset:'lively' };
    const migrated = fromURL(url('wallpaper=1'),legacy,902);
    assert.equal(migrated.view,'fit'); assert.equal(migrated.seed,631); assert.equal(migrated.fps,15);
    const saved = { ...migrated,view:'integer',anchor:'lake',shortcuts:false };
    assert.deepEqual(fromURL(url('view=stretch&anchor=right'),saved,3),saved);
    assert.equal(fromURL(url(''),{ view:'auto' },3).view,'fit');
    assert.equal(fromURL(url('view=auto'),{ view:'adapt' },3).view,'fit');
    assert.equal(fromURL(url('view=adapt'),saved,3).view,'adapt');
    assert.deepEqual(fromURL(url('view=fit'),saved,3),{ ...saved,view:'fit' });
    assert.deepEqual(fromURL(url('view=fill'),saved,3),{ ...saved,view:'fill' });
    const copied = new URL(wallpaperLink(saved,'https://example.com/?settings=1'));
    assert.equal(copied.searchParams.get('wallpaper'),'1');
    assert.deepEqual(fromURL(copied.searchParams,undefined,3),saved);
});

test('Pokémon notes default to on, respect a saved preference, and travel with a copied link', () => {
    const read = (query, stored) => fromURL(new URLSearchParams(query),stored,31);
    assert.equal(read('wallpaper=1',{}).notes,true);
    const quiet = read('notes=0');
    assert.equal(quiet.notes,false);
    assert.equal(read('notes=invalid',quiet).notes,false);
    assert.equal(read('notes=1',quiet).notes,true);
    for (const notes of [true,false]) {
        const link = new URL(wallpaperLink({ ...quiet,view:'adapt',notes },'https://example.com/'));
        assert.equal(link.searchParams.get('view'),'adapt');
        assert.equal(read(link.searchParams,{ notes: !notes }).notes,notes);
    }
});

test('English is the field note default and a shared language takes precedence over local settings', () => {
    const read = (query, stored) => fromURL(new URLSearchParams(query),stored,31);
    assert.equal(read('wallpaper=1',{}).noteLanguage,'en');
    const spanish = read('noteLanguage=es');
    assert.equal(spanish.noteLanguage,'es');
    assert.equal(read('',spanish).noteLanguage,'es');
    assert.equal(read('noteLanguage=invalid',spanish).noteLanguage,'es');
    for (const noteLanguage of ['en','es']) {
        const link = new URL(wallpaperLink({ ...spanish,noteLanguage },'https://example.com/'));
        assert.equal(link.searchParams.get('noteLanguage'),noteLanguage);
        assert.equal(read(link.searchParams,{ noteLanguage: noteLanguage === 'es' ? 'en' : 'es' }).noteLanguage,noteLanguage);
    }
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
            b.cfg = { ...before, view:modes[n%modes.length], anchor:anchors[(n+1)%3], fps:[60,15,30][n%3] };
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
