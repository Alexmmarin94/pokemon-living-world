import { setState } from './behaviour.js';
import { fires } from './cozy-scenes.js';
import { fireSpot } from './cozy-sites.js';
import { openLine } from './encounters.js';
import { bedtimeStep, advanceRoute } from './passing.js';
import { atEntrance, crossingTrail } from './resident-visits.js';
import { distance } from './types.js';
// A hearth needs bare, reachable ground within a short breath of the host.
// Keep a clear sightline to the logs, including from behind a sleeping neighbor.
function fireSite(w, host, bed, central) {
    const side = Math.ceil(host.species.size / 2) + 7;
    for (const [dx, dy] of [[side, 4], [-side, 4], [0, 15], [side, -8], [-side, -8], [14, 14], [-14, 14],
        [0, 21], [24, 0], [-24, 0], [20, 15], [-20, 15], [side, -16], [-side, -16]]) {
        const p = { x: Math.round(bed.x + dx), y: Math.round(bed.y + dy) };
        if (central && (distance(p, fireSpot) > 31 ||
            w.map.grid[Math.floor(p.y / w.map.cell)]?.[Math.floor(p.x / w.map.cell)] !== 'g'))
            continue;
        if (!openLine(w.nav, bed, p, false) || w.map.deck[0] <= p.x + 6 && p.x < w.map.deck[0] + w.map.deck[2] + 6 &&
            p.y >= w.map.deck[1] - 3 && p.y <= w.map.deck[1] + w.map.deck[3] + 3)
            continue;
        if ([-6, 6].some(x => [-3, 3].some(y => {
            const q = { x: p.x + x, y: p.y + y };
            return w.nav.isWater(q) || !w.nav.can(w.nav.index(q), 'land');
        })))
            continue;
        if (Math.abs(bed.x - p.x) < host.species.size / 2 + 6 && bed.y > p.y - 10)
            continue;
        if (w.residents.some(a => a !== host && !a.flight && Math.abs(a.x - p.x) < a.species.size / 2 + 6 &&
            a.y > p.y - 10 && a.y < p.y + a.species.size + 2))
            continue;
        if (w.map.props.some(q => q.y >= p.y - 6 && q.y < p.y + w.map.atlas[q.k].base[3] &&
            Math.abs(q.x - p.x) < w.map.atlas[q.k].base[2] / 2 + 4))
            continue;
        if (w.map.flowers.some(([x, y]) => Math.abs(x - p.x) < 10 && Math.abs(y - p.y) < 11))
            continue;
        return p;
    }
}
export const campHosts = [...fires, 58];
// A host may already be on the trail. Keep that visit instead of admitting
// a second Fire-type. A departing visitor beyond the landing keeps leaving.
function canHost(w, a) {
    return !a.flight && a.state !== 'hide' && !(a.state === 'depart' && crossingTrail(a)) &&
        !w.nav.isWater(a) && campHosts.includes(a.species.id);
}
function siteFor(w, host, start) {
    const clear = bedtimeStep(w, host);
    for (const central of [true, false]) {
        let origin;
        function suitable(bed) {
            if (central && distance(bed, fireSpot) > 40 || w.nav.isWater(bed) ||
                w.nav.trailEnds.some(end => distance(bed, end.landing) < 24))
                return false;
            origin = fireSite(w, host, bed, central);
            return !!origin;
        }
        if (suitable(start) && origin)
            return { origin, path: [] };
        const path = w.nav.route(start, suitable, 'land', clear);
        if (path.length && origin)
            return { origin, path };
    }
}
// One extra overnight guest can arrive even when the ordinary roster is
// full. Register it like an invitation, without displacing an existing guest.
function callHost(w) {
    for (let i = 0; i < campHosts.length; i++) {
        const slot = (w.campCursor + i) % campHosts.length;
        const species = w.species.find(s => s.id === campHosts[slot]);
        if (!species)
            continue;
        const guest = w.spawn('land', false, species, undefined, undefined, true);
        // A blocked trail is a delay, not a turn in the rotation.
        if (guest)
            w.campCursor = (slot + 1) % campHosts.length;
        return guest;
    }
}
export class NightCamp {
    host;
    origin;
    bed;
    onward;
    walking = new Set();
    walk(a, path) {
        a.partner = a.berry = a.snack = a.homeGoal = a.gesture = a.shelterAlpha = undefined;
        a.dance = false;
        a.visitLeft = Math.max(a.visitLeft, 1);
        a.path = path;
        setState(a, 'walk', 9999);
        this.walking.add(a);
    }
    clearEntrance(w) {
        for (const end of w.nav.trailEnds) {
            const nearby = w.residents.filter(a => atEntrance(a, end));
            if (nearby.some(a => crossingTrail(a) || this.walking.has(a)))
                return;
            for (const a of nearby) {
                if (a.state === 'hide' || a.state === 'arrive')
                    continue;
                const path = w.nav.route(a, p => distance(p, end.landing) >= 38, 'land', bedtimeStep(w, a));
                if (path.length) {
                    this.walk(a, path);
                    return;
                }
            }
        }
    }
    openLane(w, host, start) {
        if (this.walking.size)
            return;
        const neighbors = w.residents.filter(a => a !== host && !a.flight && !a.passage &&
            !w.nav.isWater(a) && distance(a, start) < 52)
            .sort((a, b) => distance(a, start) - distance(b, start));
        for (const a of neighbors) {
            const path = w.nav.route(a, p => distance(p, start) >= 55 && Math.abs(p.x - start.x) > 28, 'land', bedtimeStep(w, a));
            if (path.length) {
                this.walk(a, path);
                return;
            }
        }
    }
    // Leave room for the logs, the host and the approach. Nearby neighbors
    // can take a short walk to the fire. The rest keep their own sleeping spots.
    gather(w, host, origin, bed) {
        const friends = w.residents.filter(a => a !== host && !a.flight && !w.nav.isWater(a) &&
            !a.passage && a.state !== 'sleep' && distance(a, origin) < 106)
            .sort((a, b) => distance(a, origin) - distance(b, origin));
        const places = [bed];
        for (const a of friends) {
            if (places.length === 3)
                break;
            if (distance(a, origin) <= 38) {
                places.push(a);
                continue;
            }
            const free = bedtimeStep(w, a);
            const path = w.nav.route(a, p => distance(p, origin) <= 32 &&
                places.every(q => distance(p, q) >= 27) && Math.abs(p.x - origin.x) >= 15, 'land', (p, q) => free(p, q) && distance(q, origin) >= 20 && distance(q, bed) >= 24 &&
                (this.onward ?? host.path).every(point => distance(q, point) >= 22));
            if (path.length && path.length <= 11) {
                places.push(path.at(-1));
                this.walk(a, path);
            }
        }
    }
    prepare(w) {
        if (this.host && this.onward && this.host.state !== 'arrive') {
            this.walk(this.host, this.onward);
            this.onward = undefined;
        }
        if (this.origin || w.specials.active || w.residents.some(a => a.crossing))
            return;
        if (!this.host || !w.residents.includes(this.host)) {
            this.host = w.residents.filter(a => canHost(w, a))
                .sort((a, b) => distance(a, fireSpot) - distance(b, fireSpot))[0] ?? callHost(w);
        }
        const a = this.host;
        if (!a) {
            this.clearEntrance(w);
            return;
        }
        if (a.state === 'arrive' && !crossingTrail(a))
            return;
        const start = a.state === 'arrive' ? a.path[0] : a;
        const site = siteFor(w, a, start);
        if (!site) {
            this.openLane(w, a, start);
            return;
        }
        this.origin = site.origin;
        this.bed = site.path.at(-1) ?? { x: a.x, y: a.y };
        if (a.state === 'arrive')
            this.onward = site.path;
        else if (site.path.length)
            this.walk(a, site.path);
        else
            a.path = [];
        this.gather(w, a, site.origin, this.bed);
    }
    advance(w, a, dt) {
        if (!this.walking.has(a))
            return false;
        advanceRoute(w, a, dt, a === this.host ? 16 : 11);
        if (!a.path.length) {
            this.walking.delete(a);
            if (a === this.host && this.bed && distance(a, this.bed) > 1)
                this.origin = this.bed = undefined;
            setState(a, 'look', 1);
        }
        return true;
    }
}
