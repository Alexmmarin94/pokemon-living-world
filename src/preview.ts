import type { World } from './world.js';
import { setState, visitTree, type Resident } from './behaviour.js';
import { bites } from './feeding.js';
import { previewResident } from './cozy-preview.js';
import { approachStone } from './resident-visits.js';

export function steppingStonePreview(w: World, species: number, east: boolean) {
    const bank = w.nav.crossing;
    if (!bank) return;
    const id = w.species.find(s => s.id === species && s.abilities.includes('walk') &&
        s.appearance !== 'extraordinary')?.id ?? 287;
    w.residents.length = 0;
    const a = previewResident(w, id, east ? bank.east.x + 16 : bank.west.x - 16, bank.west.y, 'land');
    if (a && approachStone(a, w.nav)) setState(a, 'walk', 9999);
}

export function showerPreview(w: World) {
    w.residents.length = 0;
    previewResident(w, 25, 220, 152, 'land');
    previewResident(w, 1, 136, 204, 'land');
    previewResident(w, 129, 368, 180, 'water');
    const walker = previewResident(w, 194, 148, 168, 'land');
    if (walker) {
        walker.path = [{ x: 204, y: 168 }];
        walker.speedFactor = 1;
        setState(walker, 'walk', 9999);
    }
    w.env.wetness = .68;
    w.cfg.weather = 'rain';
    w.env.quickWeather();
}

// Show a diagonal pull, a northbound walk and a pause at the bend.
export function slakothPreview(w: World) {
    w.residents.length = 0;
    const walker = previewResident(w, 287, 148, 188, 'land');
    if (!walker) return;
    setState(walker, 'walk', 45);
    walker.speedFactor = 1;
    walker.socialLeft = 24;
    walker.path = [{ x: 164, y: 172 }, { x: 164, y: 148 }];
}

// A straight route through a nap. Runtime navigation chooses how to pass.
export function passingPreview(w: World) {
    w.residents.length = 0;
    const walker = previewResident(w, 25, 140, 164, 'land');
    const sleeper = previewResident(w, 133, 172, 164, 'land');
    if (!walker || !sleeper) return;
    setState(sleeper, 'sleep', 45);
    setState(walker, 'walk', 45);
    walker.speedFactor = 1;
    sleeper.socialLeft = walker.socialLeft = 30;
    walker.path = [{ x: 212, y: 164 }];
}

// This is only called from the non-persistent viewer. Use the real feeding,
// movement and growth controllers so the same events can occur in the background.
export function orchardPreview(w: World, species = 25) {
    w.residents.length = 0;
    function place(id: number, x: number, y: number, wet = false): Resident | undefined {
        const species = w.species.find(s => s.id === id);
        if (!species)
            return;
        const a = w.spawn(wet ? 'water' : 'land', true, species);
        if (!a)
            return;
        a.x = a.prev.x = x;
        a.y = a.prev.y = y;
        a.shiny = false;
        a.visitLeft = Math.max(60, a.visitLeft);
        return a;
    }
    const o = w.env.orchard;
    o.growth[0] = 0;
    o.growth[1] = 1;
    o.previewSeconds = 25;
    const fish = place(129, 384, 152, true);
    if (fish) {
        setState(fish, 'swim', 90);
        fish.swimDir = 6;
        fish.speedFactor = 1;
        fish.path = [{ x: 355, y: 148 }, { x: 404, y: 153 }, { x: 364, y: 146 }];
    }
    const visitor = bites[species] ? species : 25;
    const guest = place(visitor, 116, 204);
    if (guest) {
        guest.shiny = w.cfg.shinyChance === 1;
        visitTree(guest, 1, w.nav);
    }
    place(visitor === 255 ? 25 : 255, 226, 142);
    place(visitor === 258 ? 25 : 258, 278, 182);
}
