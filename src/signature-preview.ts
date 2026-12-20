import { previewAir, previewResident } from './cozy-preview.js';
import { advanceFlight, beginFlight } from './flight.js';
import { groups, moments, type GroupId, type MomentId } from './signatures.js';
import type { Lane, Point } from './types.js';
import type { World } from './world.js';

type Placement = [id: number, x: number, y: number, lane: Lane];
const at = (id: number, lane: Lane, x?: number, y?: number): Placement =>
    [id, x ?? (lane === 'water' ? 376 : 226), y ?? 168, lane];
const land = (id: number, x?: number, y?: number) => at(id, 'land', x, y);
const water = (id: number, x?: number, y?: number) => at(id, 'water', x, y);
const air = (id: number, x?: number, y?: number) => at(id, 'air', x, y);
const fixtures: Record<MomentId, Placement[]> = {
    'P-01': [land(25, 68, 208), land(172, 91, 211)],
    'P-02': [land(311, 221), land(312, 246), land(393, 233, 193)],
    'P-03': [air(314, 209, 157), air(313, 184, 169)],
    'P-04': [land(840, 68, 207), air(714, 100, 160)],
    'P-05': [land(590, 205, 151), land(43, 239, 150)],
    'P-06': [land(161, 226, 204), land(161, 257, 204)],
    'P-07': [land(79, 300, 168), water(90, 348, 166)],
    'P-08': [water(270, 335, 172), land(595, 276, 146)],
    'P-09': [land(39, 219, 170), land(446, 247, 155), land(517, 261, 184)],
    'P-10': [land(186, 302, 169), water(60, 349, 172)],
    'P-11': [land(272, 312, 174), water(271, 354, 159), water(270, 374, 179)],
    'P-12': [land(393, 304, 171), land(311, 277, 162)],
    'P-13': [water(751, 367, 151), water(751, 411, 168)],
    'P-14': [land(831, 219, 177), land(179, 250, 168)],
    'P-15': [water(226, 384, 135), water(223, 417, 155), water(458, 371, 178)],
    'P-16': [land(196, 243, 218), land(133, 264, 204)],
    'P-17': [air(333, 207, 142), air(334, 172, 160)],
    'P-18': [land(399, 280, 172), land(400, 309, 180)],
    'P-19': [land(509, 221, 175), land(827, 248, 172)],
    'P-20': [water(134, 341, 167), land(133, 301, 172)],
    'P-21': [land(595, 217, 168), land(403, 243, 175)],
    'P-22': [air(163, 205, 143), air(722, 172, 147)],
    'P-23': [land(280, 231, 173), land(700, 202, 177)],
    'P-24': [land(273, 233, 220), land(43, 258, 214)],
    'P-25': [land(197, 300, 162), water(170, 348, 163)],
    'P-26': [land(7, 304, 170), water(656, 348, 160)],
    'P-27': [land(501, 299, 174), water(341, 344, 164)],
    'P-28': [land(35, 261, 172), land(35, 294, 160)],
    'P-29': [air(334, 211, 153), air(333, 177, 174)],
    'P-30': [water(746, 369, 150), water(746, 415, 162)],
    'P-31': [water(129, 393, 215), water(129, 401, 178)],
    'P-32': [land(179, 209, 171), land(172, 254, 168)],
    'P-33': [land(152, 214, 168), land(133, 260, 174)],
    'P-34': [water(258, 354, 150), water(118, 404, 162)],
    'P-35': [air(165, 190, 170), land(406, 228, 163)],
    'P-36': [land(546, 206, 166), land(300, 258, 172)],
    'P-37': [land(263, 172, 140), land(506, 140, 140)],
    'P-38': [water(116, 353, 151), water(183, 408, 155)],
    'P-39': [land(471, 207, 165), land(133, 255, 170)],
    'P-40': [land(255, 244, 164), land(427, 284, 164)],
    'P-41': [water(580, 355, 150), water(270, 406, 153)],
    'P-42': [land(175, 214, 172), land(172, 253, 170)],
    'P-43': [land(540, 228, 148), land(10, 268, 148)],
    'P-44': [water(456, 365, 143), water(370, 406, 165)],
    'P-45': [land(54, 211, 165), land(133, 252, 166)],
    'P-46': [land(417, 207, 165), land(172, 261, 165)],
    'P-47': [land(659, 212, 165), land(557, 258, 166)],
    'P-48': [water(535, 353, 151), water(60, 408, 155)],
    'P-49': [land(446, 210, 165), land(133, 252, 166)],
    'P-50': [water(131, 365, 151), water(223, 421, 157)],
    'P-51': [water(120, 356, 151), water(170, 408, 155)],
    'P-52': [land(7, 211, 165), land(387, 260, 165)],
    'P-53': [land(37, 205, 165), land(300, 261, 165)]
};
const samples: Readonly<Partial<Record<GroupId, Placement[]>>> = {
    'G-01': [land(827, 229, 174), land(767, 253, 170)],
    'G-02': [land(25, 68, 208), land(417, 89, 215)],
    'G-03': fixtures['P-06'], 'G-04': [land(427, 229), land(831, 249, 176)],
    'G-05': [land(43, 230), land(406, 259, 171)],
    'G-06': fixtures['P-16'], 'G-07': [land(255, 202, 168), land(133, 249, 175)],
    'G-08': fixtures['P-02'], 'G-09': fixtures['P-09'],
    'G-10': [land(152, 306, 119), air(267, 290, 133)],
    'G-11': fixtures['P-29'], 'G-12': [air(187, 191, 157), air(189, 168, 172)],
    'G-13': [air(722, 159, 147), land(161, 197, 149)],
    'G-14': fixtures['P-31'], 'G-15': [water(746, 393, 150), water(746, 439, 162)], 'G-16': fixtures['P-13'],
    'G-17': [water(7, 363, 170), water(258, 393, 168)],
    'G-18': fixtures['P-07'], 'G-19': [water(170, 378, 160), water(171, 408, 172)],
    'G-20': fixtures['P-18'], 'G-21': [land(304, 232, 209), land(831, 265, 205)], 'G-22': fixtures['P-23']
};
const gathering: Readonly<Partial<Record<GroupId, Placement[]>>> = {
    'G-23': [land(4, 201, 168), land(133, 245, 180), land(25, 217, 205)],
    'G-24': [land(25, 62, 209), land(417, 104, 214)],
    'G-25': [land(133, 247, 218), land(831, 270, 221)],
    'G-26': [land(54, 300, 169), water(258, 343, 167)],
    'G-27': [land(197, 275, 164), land(133, 298, 173)],
    'G-28': [land(273, 222, 169), land(43, 248, 178)],
    'G-29': [land(152, 222, 169), land(133, 236, 140)],
    'G-30': [land(161, 220, 170), land(831, 248, 178)]
};

export function signaturePreview(w: World, mode: string, query: URLSearchParams) {
    if (!['signature', 'signature-pair', 'signature-orchard'].includes(mode)) return;
    w.residents.length = 0;
    const raw = query.get('scene')?.toUpperCase() ?? 'P-04';
    const action = query.get('action')?.toUpperCase();
    const id = Number(query.get('species')) || 161;
    const key = Object.hasOwn(moments, raw) ? raw as MomentId : undefined;
    const grove = query.get('grove');
    const point = (grove === 'lakeside' ? {x:244,y:110} : grove === 'lower' ? { x: 218, y: 271 } : { x: 66, y: 202 }) satisfies Point;
    const orchard = mode === 'signature-orchard' || ['G-02', 'G-24'].includes(raw) || key === 'P-01' || id === 25 && mode === 'signature';
    if (orchard) for (let i = 0; i < w.env.orchard.growth.length; i++) w.env.orchard.growth[i] = 1;
    if (w.env.weather === 'rain') w.env.wetness = 1;
    if (key === 'P-16' && w.cfg.weather === 'auto') {
        // The isolated demonstration seeks a genuine upcoming shower in its own weather stream.
        // Leave time for both neighbors to move before the blend brings the first raindrops.
        for (let steps = 0; steps < 3200 && !w.env.rainDue(w.cfg, 14); steps++) {
            const dt = Math.min(20, Math.max(.25, w.env.weatherLeft - 12));
            w.env.step(dt, w.cfg, w.env.season.stamp);
        }
    }
    if (key === 'P-28') w.env.virtualDay = 0;
    const species = w.species.find(s => s.id === id);
    const lane = query.get('habitat') === 'water' ? 'water' : query.get('habitat') === 'land' ? 'land' :
        species?.abilities.includes('fly') ? 'air' : species?.abilities.includes('swim') && !species.abilities.includes('walk') ? 'water' : 'land';
    const group = Object.hasOwn(groups, raw) ? raw as GroupId : undefined;
    const fallback = lane === 'land' ? land(id, id === 25 ? point.x : 232, id === 25 ? point.y + 8 : 178) : at(id, lane);
    const leadSpot = key && moments[key].leads.includes(id) ? fixtures[key]?.[0] : undefined;
    const soloFixture = leadSpot && at(id, leadSpot[3], leadSpot[1], leadSpot[2]);
    const cast = mode === 'signature' ? [soloFixture ?? fallback] :
        (mode === 'signature-orchard' || group === 'G-24') && grove === 'lakeside' ?
            [land(25,236,117), land(417,278,117)] :
        mode === 'signature-orchard' || group === 'G-24' && grove === 'lower' ?
            [land(25, 201, 276), land(417, 265, 276)] :
        key ? fixtures[key] : group ? gathering[group] ?? samples[group] ?? [] : [];
    const actors = cast.flatMap(([n, x, y, medium]) => {
        const a = previewResident(w, n, x, y, medium);
        if (!a) return [];
        if (medium === 'air' && key === 'P-04' && n === 714) {
            beginFlight(a,{from: {x:-55,y:201}, stop: {x:78,y:217}, to:{x:568,y:228},
                first:6, pause:4.5, last:13, height:32,bend:10,mythical:false,hover:true});
            a.age=4.8;
            advanceFlight(a);
            a.prev={x:a.x,y:a.y};
        } else if (medium === 'air' && key === 'P-35') {
            beginFlight(a, {from: {x:-55,y:194}, stop: {x:206,y:172}, to: {x:568,y:176},
                first:7, pause:4.75, last:10, height:32, bend:9, mythical:false, hover:true});
            a.age = 5.5;
            advanceFlight(a);
            a.prev = {x:a.x,y:a.y};
        } else if (medium === 'air' && (n === 722 || key === 'P-22' && n === 163 || key === 'P-17' && n === 333)) {
            const branch = w.map.props.filter(p => p.k === 'tree')
                .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
            if (branch) {
                beginFlight(a, { from: { x: -55, y }, to: { x: 568, y },
                    stop: { x: branch.x, y: branch.y }, first: 6, pause: 15, last: 9,
                    height: 34, bend: 9, mythical: false });
                a.age = 6.15;
                advanceFlight(a);
                a.prev = { x: a.x, y: a.y };
            } else previewAir(a, x, y, 34);
        } else if (medium === 'air') previewAir(a, x, y, 34);
        if (w.cfg.shinyChance === 1) a.shiny = true;
        return [a];
    });
    if (!actors.length) return;
    if (key === 'P-02' && actors[2]) {
        actors[2].gesture = {key:'Wake', started: actors[2].age, duration:1.6};
        actors[2].effortAt = w.time;
    }
    if (key === 'P-22') {
        // Cross the real clock boundary once for this staged hour-call fixture.
        w.env.hour = 21.999;
        w.env.step(.05, { ...w.cfg, time: 'local' }, new Date(2026, 10, 30, 22, 0).getTime());
    }
    if (key === 'P-23' && actors[1]) {
        w.fx.add('surprise', {x: actors[1].x, y: actors[1].y - actors[1].species.size}, 1.4);
        w.cozy.startled(w, actors[1]);
    }
    if (mode === 'signature') {
        w.cozy.startSignature(w, actors[0], action?.startsWith('P-') || action?.startsWith('G-') ? action : undefined);
        return;
    }
    const scene = mode === 'signature-orchard' ? 'G-24' : group;
    if (scene === 'G-30') actors[0].visitLeft = 34;
    if (scene === 'G-29') actors[0].path = w.nav.route(actors[0], { x: 265, y: 189 }, 'land');
    if (scene === 'G-23') return w.cozy.tryEvent(w, 'C-E06', true);
    if (scene && gathering[scene]) return w.cozy.tryCommunity(w, scene);
    if (key) return w.cozy.startMoment(w, actors, key);
    if (group) {
        const anchor = group === 'G-02' ? { x: 70, y: 207 } : undefined;
        return w.cozy.startPair(w, actors, groups[group].style, group, anchor);
    }
}
