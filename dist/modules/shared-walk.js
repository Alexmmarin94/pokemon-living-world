import { facing, setState } from './behaviour.js';
import { routeTo } from './cozy-sites.js';
import { clamp, distance } from './types.js';
export const landDuet = (id) => id === 'G-04' || id === 'G-29';
const point = (p) => ({ x: p.x, y: p.y });
function lengthOf(from, path) {
    let n = 0;
    for (const p of path) {
        n += distance(from, p);
        from = p;
    }
    return n;
}
function along(from, path, d) {
    for (const p of path) {
        const length = distance(from, p);
        if (d < length)
            return { x: from.x + (p.x - from.x) * d / length, y: from.y + (p.y - from.y) * d / length };
        d -= length;
        from = p;
    }
    return from;
}
function visible(w, p) {
    return p.x >= 18 && p.x <= 494 && p.y >= 39 && p.y <= 278 && !w.map.props.some(t => ['tree', 'cedar', 'berry'].includes(t.k) && t.y >= p.y + 2 && t.y - p.y < 27 && Math.abs(t.x - p.x) < (t.k === 'tree' ? 15 : 10));
}
function route(w, a, start, end) {
    const goal = w.nav.nearest(end, 'land');
    if (!visible(w, goal) || distance(goal, end) > 9 || distance(start, goal) < 19)
        return;
    const path = routeTo(w, { ...a, ...start }, goal, 'land', 12);
    if (!path?.length || path.filter(p => !visible(w, p)).length > path.length * .35)
        return;
    return path;
}
// Pick two adjacent lanes following the same bend. Check their projected
// positions, including the moment the leader moves while its partner waits.
function findLeg(w, actors, starts, lead, end) {
    const follow = 1 - lead;
    const a = actors[lead], b = actors[follow], left = starts[lead], right = starts[follow];
    const path = route(w, a, left, end);
    if (!path)
        return;
    const finish = path.at(-1), span = distance(left, finish), dx = (finish.x - left.x) / span, dy = (finish.y - left.y) / span;
    const normal = { x: -dy, y: dx };
    const side = Math.sign((right.x - left.x) * normal.x + (right.y - left.y) * normal.y) || 1;
    const gap = clamp((a.species.size + b.species.size) * .47 + 3, 19, 32);
    const outsiders = w.residents.filter(o => !o.flight && !actors.includes(o));
    for (const lateral of [side, -side])
        for (const trail of [7, 15]) {
            const twin = { x: finish.x + normal.x * gap * lateral - dx * trail, y: finish.y + normal.y * gap * lateral - dy * trail };
            const peer = route(w, b, right, twin);
            if (!peer)
                continue;
            const l = lengthOf(left, path), r = lengthOf(right, peer);
            if (l < 25 || l > 89 || r < 23 || r > 94 || Math.max(l, r) > 1.85 * Math.min(l, r))
                continue;
            let clear = true;
            for (let i = 0; i <= 12; i++) {
                const u = i / 12, p = along(left, path, u * l), q = along(right, peer, Math.max(0, (u - .13) / .87) * r);
                if (distance(p, q) < gap * .78 || distance(p, q) > 70 ||
                    outsiders.some(o => Math.min(distance(p, o), distance(q, o)) < Math.min(11, distance(o, left), distance(o, right)))) {
                    clear = false;
                    break;
                }
            }
            if (!clear)
                continue;
            const paths = lead === 0 ? [path, peer] : [peer, path];
            return { paths, lengths: (lead === 0 ? [l, r] : [r, l]), starts, ends: paths.map(p => p.at(-1)), lead };
        }
}
export function planSharedWalk(w, residents, id) {
    if (residents.length !== 2 || residents.some(a => a.flight || w.nav.isWater(a)))
        return;
    const actors = residents, starts = actors.map(point);
    const [a, b] = actors, gap = distance(a, b);
    if (gap < Math.max(13, (a.species.size + b.species.size) * .33) || gap > 67)
        return;
    const legs = [];
    const game = id === 'G-04';
    if (!game) {
        // Preserve the leader's own errand. On a longer route its companion
        // accompanies the first stretch and peels away at the next bend.
        const end = a.path[Math.min(a.path.length, 7) - 1];
        const leg = end && findLeg(w, actors, starts, 0, end);
        if (!leg)
            return;
        legs.push(leg);
    }
    else {
        const nx = (a.y - b.y) / gap, ny = (b.x - a.x) / gap;
        const headings = [[nx, ny], [-nx, -ny], [1, .35], [-1, .35], [.35, -1], [-.35, 1]];
        for (const [dx, dy] of headings) {
            const first = findLeg(w, actors, starts, 0, { x: a.x + dx * 43, y: a.y + dy * 43 });
            if (!first)
                continue;
            const start = first.ends[1];
            // The partner takes the lead back on a different angle. Reserve
            // both legs before asking anyone to abandon a previous destination.
            for (const twist of [.48, -.48, 0]) {
                const end = { x: start.x + (-dx - dy * twist) * 37, y: start.y + (-dy + dx * twist) * 37 };
                const second = findLeg(w, actors, first.ends, 1, end);
                if (second) {
                    legs.push(first, second);
                    break;
                }
            }
            if (legs.length)
                break;
        }
        if (!legs.length)
            return;
    }
    const pace = (game ? 1.12 : .84) * clamp(Math.min(a.species.speed, b.species.speed) + 3.6, 6.6, 12) * clamp(w.cfg.speed, .63, 1.3);
    const duration = legs.reduce((s, l) => s + Math.max(...l.lengths) / pace + 3.4, 2.2);
    if (Math.min(a.visitLeft, b.visitLeft) < duration + 1)
        return;
    return { legs, leg: 0, lead: 0, stage: 'invite', stageAt: 0, joined: false, replied: false,
        intent: game ? 'chase' : 'stroll', pace, deadline: duration + 12 };
}
function launch(walk, players, age) {
    const leg = walk.legs[walk.leg];
    walk.lead = leg.lead;
    walk.stage = 'travel';
    walk.stageAt = age;
    walk.joined = false;
    walk.replied = false;
    const p = players[leg.lead], partner = players[1 - leg.lead];
    p.path = leg.paths[leg.lead].slice();
    p.goal = leg.ends[leg.lead];
    facing(partner.a, p.a);
    setState(partner.a, 'look', 3);
}
export function stepSharedWalk(walk, players, age) {
    const leg = walk.legs[walk.leg];
    const leader = players[leg.lead], other = 1 - leg.lead, follower = players[other];
    if (age > walk.deadline || players.some(p => p.a.visitLeft < 1))
        return 'abort';
    if (walk.stage === 'invite') {
        if (age < .55)
            return;
        launch(walk, players, age);
        return 'signal';
    }
    if (walk.stage === 'regroup') {
        if (age - walk.stageAt < (walk.intent === 'chase' ? 1.65 : 2.6))
            return;
        if (walk.leg + 1 < walk.legs.length) {
            walk.leg++;
            launch(walk, players, age);
            return 'signal';
        }
        walk.stage = 'arrived';
        walk.stageAt = age;
        return 'consequence';
    }
    if (walk.stage === 'arrived')
        return age - walk.stageAt >= 1.15 ? 'finish' : undefined;
    if (!walk.joined && distance(leader.a, leg.starts[leg.lead]) >= Math.min(7, leg.lengths[leg.lead] * .13)) {
        follower.path = leg.paths[other].slice();
        follower.goal = leg.ends[other];
        walk.joined = true;
    }
    if (walk.joined && !walk.replied && distance(follower.a, leg.starts[other]) >= 4) {
        walk.replied = true;
        return 'response';
    }
    if (walk.joined && !leader.path.length && !follower.path.length) {
        facing(leader.a, follower.a);
        facing(follower.a, leader.a);
        setState(leader.a, 'look', 2);
        setState(follower.a, 'look', 2);
        walk.stage = 'regroup';
        walk.stageAt = age;
    }
}
export function walkSpeed(w, walk, players, a, dt) {
    const leg = walk.legs[walk.leg], role = a === players[0].a ? 0 : 1, b = players[1 - role].a, p = players[role];
    const next = p.path[0];
    if (!next)
        return 0;
    const length = distance(a, next);
    const lead = players[leg.lead], follow = players[1 - leg.lead];
    const fraction = (walker, index) => 1 - lengthOf(walker.a, walker.path) / leg.lengths[index];
    const leadProgress = fraction(lead, leg.lead);
    const followerProgress = walk.joined ? fraction(follow, 1 - leg.lead) : 0;
    const lag = leadProgress - followerProgress;
    const pace = walk.pace * (role === leg.lead ? clamp(1.05 - .8 * lag, .67, 1.06) :
        leg.lengths[role] / leg.lengths[leg.lead] * clamp(.97 + lag, .91, 1.38));
    const t = Math.min(1, dt * pace / Math.max(.001, length));
    const step = { x: a.x + (next.x - a.x) * t, y: a.y + (next.y - a.y) * t };
    const crowded = w.residents.some(peer => peer !== a && !peer.flight && distance(step, peer) <
        (peer === b ? clamp((a.species.size + b.species.size) * .35, 13, 23) : 11) &&
        distance(step, peer) < distance(a, peer) - .002);
    return crowded ? 0 : pace;
}
