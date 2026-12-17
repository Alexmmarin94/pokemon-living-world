import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { WaterMask } from '../dist/modules/water.js';
import { solar } from '../dist/modules/landscape.js';
import { Seasons, cleanSeason, seasonBlend, surfaceWetness } from '../dist/modules/seasons.js';
import { Environment, cleanHabitat } from '../dist/modules/environment.js';
import { Random } from '../dist/modules/random.js';
import { settings } from '../dist/modules/settings.js';
const map=JSON.parse(fs.readFileSync(new URL('../public/art/map.json',import.meta.url)));
test('Visual improvements preserve the approved navigation, supports, and layout',()=>{
    const {grid,water,props,berries,grass,perches,deck,waterfall}=map;
    const newPlots = new Map([[12,[29,30,31]],[13,[29,30,31,33,34]],[32, [26, 27]], [33, [26, 27, 29, 30, 31]], [34, [29, 30, 31]]]);
    const originalGrid = grid.map((row, y) => [...row].map((cell, x) => {
        if (y === 13 && x === 60) {
            assert.equal(cell, 'g');
            return '#'; // Dry gap between the northeastern tree and the lake.
        }
        if (y===11 && [33,34].includes(x)) {
            assert.equal(cell,'g');
            return '#'; // The removed northwestern cedar occupied these cells.
        }
        if (!newPlots.get(y)?.includes(x)) return cell;
        assert.equal(cell, '#');
        return 'g';
    }).join(''));
    assert.deepEqual(berries, [[58,196], [86,196], [216,268], [244,272], [244,105], [272,105]]);
    const originalProps = props.flatMap(p => {
        if (p.k !== 'berry' || !berries.slice(2).some(([x,y]) => p.x===x && p.y===y)) return [p];
        return p.x===272 && p.y===105 ? [{...p,k:'cedar'}] : [];
    });
    const geometry = { grid: originalGrid, water, props: originalProps.map(({ x, y, k }) => ({ x, y, k })),
        berries: berries.slice(0, 2), grass, perches, deck, waterfall };
    assert.equal(createHash('sha256').update(JSON.stringify(geometry)).digest('hex'),
        '229d411e1b653efa88f14c4a76d9f1379caaa6d5414fd742be9bbb6f13e248ac');
    assert.equal(new Set(props.filter(p=>p.k==='tree').map(p=>p.visual??p.k)).size,4);
    assert.equal(new Set(props.filter(p=>p.k==='cedar').map(p=>p.visual??p.k)).size,3);
});
test('Visual water never covers dry ground, the dock, waterfall, or rocks',()=>{
    const mask=new WaterMask(map),[dx,dy,dw,dh]=map.deck;
    for(let y=0;y<300;y++)for(let x=0;x<512;x++)if(mask.has(x,y)) {
        assert.ok(map.water[y].some(([a,b])=>x>=a&&x<=b));
        assert.ok(!(x>=dx&&x<=dx+dw&&y>=dy&&y<=dy+dh));
    }
    const [,,rockWidth,rockHeight]=map.atlas.rock.base;
    for (const p of map.props.filter(p => p.k === 'rock')) {
        const x = Math.round(p.x-rockWidth/2), y = p.y-rockHeight+1;
        map.rockRows.forEach((row, i) => {
            if (row) for (let j=row[0];j<=row[1];j++) assert.ok(!mask.has(x+j,y+i));
        });
    }
    const waterWithoutRocks = new WaterMask({ ...map, props: map.props.filter(p => p.k !== 'rock') });
    // At the submerged stone by the right bank, the top corner is water
    // and keeps the same depth it had before the stone was painted.
    assert.ok(mask.has(460, 121));
    assert.equal(mask.at(460, 121), waterWithoutRocks.at(460, 121));
    assert.ok(mask.at(380,150)>18);
    assert.ok(!mask.has(-1,150));
    assert.ok(!mask.has(512,150));
});
test('Both open channels keep their deep center and shallow banks across the frame join', () => {
    const mask = new WaterMask(map);
    for (const [row, inland] of [[0, 3], [map.height - 1, map.height - 4]]) {
        const [[left, right]] = map.water[row];
        for (let x = left; x <= right; x++) {
            const distanceToBank = Math.min(x - left, right - x) + 1;
            assert.equal(mask.at(x, row), distanceToBank);
            assert.equal(mask.at(x, row), mask.at(x, inland));
        }
        assert.equal(mask.at(left - 1, row), 0);
        assert.equal(mask.at(right + 1, row), 0);
    }
});
test('Solar shadows shorten at noon, reverse direction, and fade in bad weather',()=>{
    const morning=solar(7,.04,0),noon=solar(12,.04,0),evening=solar(18,.04,0),night=solar(23,.04,0);
    assert.ok(morning.x<0&&evening.x>0);
    assert.ok(morning.y>noon.y&&evening.y>noon.y);
    assert.equal(night.strength,0);
    assert.ok(solar(12,.9,.9).strength<noon.strength/4);
    assert.ok(Math.abs(solar(18.001,.04,0).x-evening.x)<.02);
});
test('Rain leaves persistent wetness which dries gradually without changing crops',()=>{
    let wet=0;
    for(let i=0;i<60;i++)wet=surfaceWetness(wet,1,.88);
    assert.ok(wet>.95);
    const cfg=settings({seed:13,weather:'rain'}),e=new Environment(new Random(5),cfg,1796299200000);
    e.step(60,cfg,1796299260000);
    const saved=cleanHabitat(e.snapshot()),restored=new Environment(new Random(5),cfg,1796299260000,saved);
    assert.equal(restored.wetness,e.wetness);
    const dry = settings({ weather:'clear' },cfg);
    restored.step(30,dry,1796299290000);
    assert.equal(restored.wetness,.5);
    const resumed=new Environment(new Random(5),dry,1796299319000,cleanHabitat(restored.snapshot()),29);
    assert.ok(resumed.wetness > 0 && resumed.wetness < .02);
    resumed.step(1,dry,1796299320000);
    assert.equal(resumed.wetness,0);
    const old={...saved};delete old.wetness;delete old.season;
    assert.equal(new Environment(new Random(5),cfg,1796299260000,cleanHabitat(old)).wetness,0);
});
test('Seasons use real days, preserve progress, ignore backwards clocks, and isolate previews',()=>{
    const stamp=1796299200000,day=86400000;
    const seasons=new Seasons(stamp,5);
    assert.equal(seasons.blend.from,'summer');
    seasons.step(1,stamp+4.5*day,5);
    assert.ok(seasonBlend(seasons.phase).mix>.49);
    const phase=seasons.phase;
    seasons.step(1,stamp,5);assert.equal(seasons.phase,phase);
    const restored=new Seasons(stamp+6*day,5,seasons.snapshot());
    assert.ok(restored.phase>2&&restored.phase<3);
    assert.ok(restored.displayed<2,'Resume eases the visual transition');
    restored.preview='winter';assert.equal(restored.blend.from,'winter');
    assert.equal(restored.snapshot().phase,restored.phase);
    assert.equal(cleanSeason({phase:Infinity,stamp}),undefined);
    assert.equal(cleanSeason({phase:1,stamp:-1}),undefined);
    const corrupt=new Seasons(stamp,5,{phase:1,stamp:stamp+100*day});
    corrupt.step(1,stamp+day,5);assert.ok(corrupt.phase>1);
});
