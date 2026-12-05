import { routeTo } from './cozy-sites.js';
import { distance, type Point } from './types.js';
import type { Resident } from './behaviour.js';
import type { World } from './world.js';

export function harvestPairs(w: World, residents: Resident[]) {
    const choices: { origin: Point; pair: Resident[]; walk: number }[] = [];
    for (const [tree, [x, y]] of w.map.berries.entries()) {
        if (!w.env.orchard.ready(tree) || w.residents.some(a => a.berry === tree)) continue;
        const origin = { x, y: y + 12 };
        const nearby = residents.map(a => ({ a, walk: distance(a, origin) }))
            .filter(p => p.walk < 82).sort((a, b) => a.walk - b.walk);
        for (const [i, first] of nearby.entries()) {
            for (const second of nearby.slice(i + 1)) {
                choices.push({ origin, pair: [first.a, second.a], walk: first.walk + second.walk });
            }
        }
    }
    return choices.sort((a, b) => a.walk - b.walk);
}

export function offerPlaces(w: World, donor: Resident, guest: Resident, source: Point, fixed = false) {
    const side = donor.x > guest.x ? 1 : -1;
    const offsets = fixed ? [[0,0]] : [[0,14],[12,17],[-12,17],[0,24],[19,4],[-19,4],[-28,-8],[30,-9],[-32,-17],[38,-14],[-22,-32],[8,-35]];
    for (const [dx,dy] of offsets) {
        const fruit = fixed ? source : w.nav.nearest({x:source.x+dx,y:source.y+dy},'land');
        const left = w.nav.nearest({x:fruit.x+side*14,y:fruit.y+3},'land');
        const right = w.nav.nearest({x:fruit.x-side*14,y:fruit.y+3},'land');
        if (w.nav.isWater(fruit) || distance(left,fruit)>22 || distance(right,fruit)>22 ||
            (left.x-fruit.x)*side<10 || (fruit.x-right.x)*side<10) continue;
        // A crown or a third resident in front would hide the dropped fruit.
        if (w.map.props.some(p => ['tree','cedar','berry'].includes(p.k) && p.y>fruit.y &&
            p.y-fruit.y<29 && Math.abs(p.x-fruit.x)<16) ||
            w.residents.some(a => a!==donor && a!==guest && !a.flight && distance(a,fruit)<15)) continue;
        const carry = routeTo(w,donor,left,'land',14), approach = routeTo(w,guest,right,'land',16);
        if (carry && approach) return {fruit:{x:fruit.x,y:fruit.y},carry,approach};
    }
}
