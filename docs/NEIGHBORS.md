# Returning neighbors

Leave Natural running for a while and look for the same Wooper resting in its cove after a swim, Eevee curling up under its root, or two former visitors making room for each other. A first-time visitor can strike up a conversation, too. The clearing keeps the individual identities behind the scenes.

## When two residents do something together

| Activity | What to watch |
| --- | --- |
| Follow-the-leader (G-04) | One resident breaks away across open grass. A second follows after seeing it move. They turn toward one another at the far end, then the second resident leads the return on a different angle. |
| A walk to the fork (G-29) | A neighbor joins a resident already on its way somewhere. They take separate lanes and adjust their pace to each other. At the end of their shared stretch, each can resume its own destination. |
| Passing a leaf (G-28) | The first resident walks to a small leaf. A nudge sends it skidding over the grass. The second meets it at the far end, waits for it to settle and sends it back. The leaf rests at the last place it reached and can be found again. |
| Swimming in formation (G-15) | A swimmer sets the course and a second joins after a short delay, following it through the turn with visible water between their bodies. |

The participants must already be present, with enough room and time to finish. A rocking leaf or a pair facing one another can happen independently. In a shared game the other resident changes what it is doing after the first one moves.

## Who stays

Every ordinary arrival still passes the eligibility checks for habitat, time, rarity and recent visits. Within its selected rarity tier, the spawner favors a few species for the current six-hour part of the virtual day. The seed, weather, season and day vary the selection. Natural and Lively have room for up to three regulars at once, Ultra Chill for two. A lane with multiple places keeps one available for other visitors. Quiet stretches and unfamiliar faces are part of the rotation.

A selected ground or lake regular starts with 8–18 minutes on its visit clock. Time spent in an owned interaction can extend the physical visit. Ordinary visitors use their species' usual window. All birds keep their edge-to-edge flight and leave when the flight ends.

| Neighbors | What to look for |
| --- | --- |
| Eevee and Slakoth | Eevee curls up beside its old root in the lower meadow. Slakoth rests in a separate patch of shade. A later arrival can take an adjacent spot. |
| Wooper, Mudkip and Lotad | Wooper returns to a seed-specific shallow cove with a walkable route to shore and water for a second resident. Lotad can share the cove. Mudkip starts from its own wading spot. |
| Rowlet | A perching flight favors its familiar tree. An occupied branch sends it to another tree. A familiar neighbor below can attract its gaze. |
| Pikachu and Pachirisu | They return to different orchard corners. A real fruit carried by a collector can end up at a reachable place associated with a friend. |
| Shroomish and Vulpix | Shroomish has a shaded hollow, Vulpix a dry resting place beside a different root. |
| Wooloo and Leafeon | They have separate resting spots in the sunny clearing. |
| Slowpoke and Umbreon | Slowpoke faces the water at a reachable shore. Umbreon's favored place is the moonlit bank. |

## An individual, a visit and an encounter

The species profile describes abilities and preferred activities. Each arrival gets a new physical visit ID and an independent 1/2048 shiny roll. An existing individual can take that visit when species and variant match and the individual is away. An incompatible roll belongs to someone else. Resuming a saved visit preserves the original decision and both IDs.

A call from a passing bird or a light in the shallows can catch a walker’s attention. Watch for the pause, then a short approach. If they are already close, the listener can take a side step to make room. A perched caller can turn back toward the listener. A passing bird makes a shallow arc and continues its flight. Another conversation can start after this first exchange. A listener with somewhere to go picks up its old route if it is still reachable.

An actual conversation or a witnessed response can leave the pair with a recent memory and a shared location. Returning species with a friend present receive a modest weight within their normal rarity tier. If the two individuals meet again on a different physical visit, one can take a clear side route near the other and wait. They need a visible, reachable place. Both remember that greeting for the visit. A blocked sight line, full corner, sleeping schedule or departure can change what happens. A remembered delivery place can influence where a collector carries a real picked berry.

## Saving and extending

The existing habitat save contains a per-seed neighborhood block. It retains up to 28 memorable individuals, three recent companions per individual and 20 current ordinary visits, including discretionary guest places. Each bond expires after three active hours without renewal. Inactive less familiar individuals make room for new ones. Corners are checked against navigation, and the active visit keeps its chosen home and remaining time. Saved flights resume on their original trajectory. Scene reservations and directed movement get fresh decisions on reload. Physical gifts stay in the clearing with their remaining lifetime.

With a v1.5 save, the clock, orchard and special appearance timers resume while new arrivals start the neighborhood. Offline time can grow plants and advance the configured landscape clock. Visitors, friendships and special visits wait for active simulation. Changing seed starts a different population. With browser storage disabled the same behavior runs for the current session.

For a new regular, add its species to the appropriate rotation in [the neighborhood scheduler](../src/neighborhood.ts) and its habit in [the species profiles](../src/cozy-profiles.ts). Choose a stable destination with room beside it, verify both routes, and keep normal habitat eligibility. An activity may call `world.neighbors.remember(world, first, second)` after a real exchange. The passive observer reports visits, home arrivals, encounters and recognitions for validation.

The [matched-control and migration tests](../tests/neighborhood.test.mjs) cover an actual conversation, a later visit versus a stranger, palette identity, reloads, cove access and free perches. The [meadow validation report](LIVING_MEADOW_VALIDATION.md) measures ordinary sessions across seeds.
