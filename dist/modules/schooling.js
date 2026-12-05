import { largeSwimmer } from './cozy-profiles.js';
import { wideWater } from './cozy-sites.js';
import { clearWater } from './swimming.js';
import { clamp, distance } from './types.js';
const offset = (p, x, y) => ({ x: p.x + x, y: p.y + y });
const between = (a, b, f) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
// Reserve both complete swimming lanes before interrupting either visitor's own route.
// A small bend together, the second swimmer taking it later, distinguishes a school
// from two independent fish converging on the same point.
export function schoolPass(w, cast) {
    if (cast.length !== 2 || cast.some(a => a.flight || !w.nav.isWater(a)))
        return;
    const [lead, peer] = cast;
    const others = w.residents.filter(a => !cast.includes(a) && !a.flight && a.depth < .55 && w.nav.isWater(a));
    const gap = clamp((lead.species.size + peer.species.size) * .47, 21, 33);
    if (distance(lead, peer) > 70 || distance(lead, peer) < gap * .5)
        return;
    const safe = (a, p) => w.nav.isWater(p) &&
        (!largeSwimmer(a.species.id) || wideWater(w, p)) &&
        (!a.species.abilities.includes('wade') || p.x < 363 || p.x > 435 || p.y < 115 || p.y > 177) &&
        others.every(b => distance(b, p) > Math.min(20, (a.species.size + b.species.size) * .37));
    const speed = Math.min(lead.species.speed, peer.species.speed) + 3.3;
    const actualPace = speed * clamp(w.cfg.speed, .63, 1.3);
    const mid = between(lead, peer, .5);
    const facing = lead.x >= peer.x ? 1 : -1;
    const lower = peer.y >= lead.y ? 1 : -1;
    for (const sign of [facing, -facing])
        for (const side of [lower, -lower]) {
            const join = offset(mid, sign * gap * .44, -side * gap * .30);
            const follow = (p) => offset(p, -sign * gap * .88, side * gap * .60);
            for (const length of [34, 26])
                for (const bend of [-11, 11]) {
                    const first = offset(join, sign * length, bend), turn = offset(first, sign * (length - 4), -bend * 1.25);
                    const leader = [lead, join, first, turn, offset(turn, sign * 9, -side * 9)];
                    const follower = [peer, follow(join), follow(first), follow(turn), offset(follow(turn), -sign * 10, side * 9)];
                    if (!leader.slice(1).every((p, i) => clearWater(w.nav, leader[i], p, q => safe(lead, q)) &&
                        clearWater(w.nav, follower[i], follower[i + 1], q => safe(peer, q))))
                        continue;
                    // Both the join and the staggered traverse keep the silhouettes distinct.
                    let crossing = false;
                    for (let i = 0; i < 4; i++)
                        for (const f of [0, .25, .5, .75, 1]) {
                            const a = between(leader[i], leader[i + 1], f), b = between(follower[i], follower[i + 1], Math.max(0, f - .17));
                            if (distance(a, b) < gap * .72)
                                crossing = true;
                        }
                    if (crossing)
                        continue;
                    const beats = [{ at: 0, face: 'partner', cue: 'surface' }, { at: .9, role: 1, face: 'partner', cue: 'look' }];
                    let at = 1.8;
                    for (let i = 1; i <= 4; i++) {
                        const lag = i === 1 ? 1.3 : i === 4 ? .8 : 1.05;
                        beats.push({ at, cue: 'step', destination: leader[i], pace: speed / (lead.species.speed + 4) }, { at: at + lag, role: 1, cue: 'step', destination: follower[i], pace: speed / (peer.species.speed + 4) });
                        at += lag + Math.max(distance(leader[i - 1], leader[i]), distance(follower[i - 1], follower[i])) / actualPace + .45;
                        if (i === 1)
                            at += 1.3;
                    }
                    beats.push({ at, cue: 'surface' }, { at: at + 1.1, role: 1, cue: 'surface' });
                    if (cast.some(a => a.visitLeft < at + 4))
                        continue;
                    return { beats, length: at + 3 };
                }
        }
}
