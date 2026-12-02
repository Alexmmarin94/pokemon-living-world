import type { World } from './world.js';
import { setState, visitTree, type Resident } from './behaviour.js';
// This is only called from the non-persistent viewer. Use the real feeding,
// movement and growth controllers so the same events can occur in the background.
export function orchardPreview(w: World) {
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
    const guest = place(25, 116, 204);
    if (guest)
        visitTree(guest, 1, w.nav);
    place(255, 226, 142);
    place(258, 278, 182);
}
