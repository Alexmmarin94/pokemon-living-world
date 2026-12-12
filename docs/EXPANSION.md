# Landscape and extraordinary visits

Version 1.2.0 implements the eight visual themes and the extraordinary-visit and
universal-shiny portions of the December 3 expansion request. The separate
behavior catalog remains pending. Version 1.2.1 integrates the subsequently supplied
Magikarp proposal, improves Gyarados reactions and adds the Special visits filter.
Version 1.3.0 adds coordinated warnings and evacuations for both natural and
invited special visitors. The original approved world remains available at `v1.0.0`.

## Landscape

| Request | Implementation |
| --- | --- |
| V01: lake depth | Cached shallow/deep water colors, visible stones and plants, one-pixel refraction, caustics and local waves. |
| V02: reflections | Fragmented shoreline, dock and nearby actor reflections clipped to visible water; narrow lamp and moon reflections. |
| V03: shadows | Solar direction and length for landscape objects, strongest in clear weather; existing contact shadows remain. |
| V04: lighting | Local canopy light, warm dawn/dusk edges, moon patches and a stepped pixel lamp glow. |
| V05: wetness | Persistent wetness, three small puddles, wet foliage, drying drips and morning dew. Heavy rain soaks the ground in about 50 seconds; drying takes several active minutes. |
| V06: mist | Three cached local shapes, separate depth layers, bounded opacity and damp morning mist. |
| V07: variety | Four large-tree crowns and three small-tree variants, sparse moss, reeds and lily pads. Semantic tree types, supports and navigation are preserved. |
| V08: seasons | Summer first, five real days per season, transition during the final day, persisted phase and smooth catch-up after reopening. |

The logical scene remains 512 × 300, with native sprite pixels. The display settings control which portion of the scene fits on screen.
The approved map layout, collision grid, water boundaries, perches, crops and
ordinary actor positions are unchanged by render-only work. Rendering uses its
own randomness; masks and image readback are prepared once, not every frame.

Seasons do not run on the 36-minute day/night clock. `seasonDays=5` controls their
real-day duration (1–90 supported). A backwards wall clock cannot rewind a
season. On reopening, scenery blends toward the elapsed seasonal phase without
generating missed visits. Wetness resumes from its stored value and dries during
active simulation; it does not fast-forward a backlog of rain effects.

## Gyarados and the running legends

A large shadow appears in the lake before Gyarados arrives. All visible lake
residents show a surprise symbol, pause for one second, and then hurry away.
Fish take a reachable route toward the farthest safe water slot; those without
a safe escape submerge in place. Amphibians get priority for the nearest dry
land or dock exit and never dive as an evacuation fallback. Gyarados waits
until every retreat is complete and its central footprint is clear. The warning
lasts at least two seconds and can grow longer while residents move.

It then emerges facing the meadow, uses its genuine RearUp pose for a silent
roar, descends and leaves fading rings over about ten seconds. Nearby meadow
residents react to emergence and the roar. Lake residents wait safely throughout;
afterward the same individuals resume normal behavior, including resurfacing.
They are never deleted or teleported to make room.

Raikou, Entei and Suicune share a timer. One is chosen uniformly for each natural
visit and follows the entire stepped road from outside one edge to outside the
other. Its feet remain on the road through the corners. The visible crossing
lasts about 4–5 seconds, with native directional poses, interpolated positions
and small species-specific trails. Suicune briefly stirs nearby grass. Before
entry, all visible residents show surprise. Road residents run to separate,
reachable nearby slots outside the road; ground residents hold their places
until the runner leaves. New ground arrivals wait too. Flying visitors keep
flying. The default route is top to bottom so the visitor faces the viewer on
vertical stretches. The runner cannot start while any ground resident still
blocks the route.

After a valid natural Gyarados visit, at least two active hours must elapse;
after a running legend, at least twelve active hours must elapse for the trio.
Small random delays and scene preparation can extend those waits. First visits
start at deterministic random offsets within their initial intervals. Saved
clocks survive reload and pause while inactive, with `events=0` or `density=0`.
Those controls also cancel an ongoing special scene. Manual invitations perform
the same sequence without resetting either natural clock. **Invite a Pokémon →
Special visits** accepts the request and shows “Preparing the path” or “Making
room in the lake.” One additional request may wait behind the current special
scene; repeat requests for the same visitor do not create duplicates. Requests
waiting for a conversation or Mew, and preparations interrupted by a reload,
are saved and prepared again on reopening. A visit already running is not
replayed. A natural clock resets only once its actual visitor begins.

In v1.2.1, Gyarados faces southwest toward the meadow. Residents on the nearby
meadow react during emergence and again at the roar; more distant residents
continue normally. The demo includes deliberately placed observers.

The two systems share one temporary actor outside ordinary population caps.
They wait for conversations and Mew, and block new scenes until they finish.
Mew retains its separate clock averaging 48 active hours. There is no second
Suicune lake scene, no audio, and no camera shake or screen flash.

## Universal shiny variants

All 65 species have one independent Bernoulli draw per created individual at
exactly `1/2048`. This includes initial residents, natural arrivals, flock members,
manual invitations, Mew and the new visitors. The separate random sequence is
saved, and the result stays fixed throughout the visit. Failed placement attempts
do not create an individual or consume a shiny roll.

Normal runtime and generated Plash links normalize older `1/4096` settings to
`1/2048`. Isolated demos can use `shinyChance=0` or `1` for visual inspection.
Shiny fallbacks never select a normal-palette sheet. Genuine missing resources
for Purrloin, Foongus, Clauncher, Noibat and Mew, plus the four new species, are
included with [per-sheet provenance](third-party/expansion-sprites.json) and
[author/license credits](third-party/CREDITS-SpriteCollab.md).

![Red Gyarados above the lake](captures/expansion/gyarados-shiny.png)
![Shiny Suicune passing an observer on the road](captures/expansion/suicune-shiny.png)

## Reproducible demos

Append these parameters to the [live world](https://pokemon-living-world.smokypanel7.chatgpt.site/)
or a local HTTP build. These viewer demos never write ordinary saved progress.
`wallpaper=1` ignores `preview` and honors `season` and `rest` as ordinary settings.
A fixed season with a seed in the viewer still opens an isolated gallery scene.

| Demo | Query |
| --- | --- |
| Gyarados | `?preview=gyarados&time=13&weather=clear&seed=5200` |
| Red Gyarados | `?preview=gyarados&shinyChance=1&time=13&weather=clear&seed=5200` |
| Raikou / Entei / Suicune | `?preview=legendary-run&species=243&time=13&weather=clear&seed=5200` (use 244 or 245) |
| Reverse the crossing | Add `&direction=north` to the legendary demo. |
| Wet ground | `?preview=wetland&time=13&weather=clear&seed=5200` |
| Autumn | `?season=autumn&time=13&weather=clear&seed=5200` (also spring, summer, winter) |
| Bedtime by the fire | `?preview=rest&season=autumn&seed=5255` |

Reload a special demo to replay it. Isolated demos replace their initial
population with road blockers or lake residents so the warning and retreat can
be seen immediately. Normal invitations preserve the existing population.
Open **Invite a Pokémon → Special visits**
to find Gyarados, Mew, Raikou, Entei and Suicune together. Name and Pokédex search
and the ordinary habitat filters still work.

## Visual comparisons

These are real WebKit renders at 1024 × 600, using seed 5200, fixed time/weather
and identical simulation steps. All ten before/after cases retained identical
ordinary residents, coordinates and states. See the [measurements](captures/expansion/measurements.json)
and [validation report](VALIDATION.md).

| Baseline | Updated |
| --- | --- |
| ![Original daylight scene](captures/expansion/before-day.png) | ![Updated daylight scene](captures/expansion/day.png) |
| ![Original night scene](captures/expansion/before-night.png) | ![Updated night scene](captures/expansion/night.png) |
| ![Original rainy scene](captures/expansion/before-rain.png) | ![Updated rainy scene](captures/expansion/rain.png) |

![Autumn with Pokémon present](captures/expansion/autumn.png)
![Persistent puddles after rain](captures/expansion/after-rain.png)

## Pending work

The behavior document is a repertoire of 122 individual behaviors, 74 interactions
and 32 events, plus optional future species. It calls for selecting a first batch.
No B/I/E catalog IDs are claimed as implemented in this release. Existing ordinary
behaviors and conversations remain in place. The selected scope is still needed
before that independent batch starts; its suggested order is orchard, water,
night, flowers, Noibat/Applin, climbing, social play, then rare lake events.

## Updated art and invitations

The Magikarp package was supplied after v1.2.0 and its selected upright normal
and shiny sheets are now integrated in v1.2.1. See [asset details](ASSETS.md) and
[provenance](third-party/magikarp-swim.json). The larger B/I/E behavior catalog
still requires scope selection and is not claimed as completed.

![Supplied Magikarp art rendered in both directions and palettes](captures/fixes/magikarp-swim.png)
![Lake residents react to the growing shadow](captures/arrivals/lake-warning.png)
![Gyarados after the lake residents have moved aside](captures/arrivals/gyarados.png)
![A resident anticipates Entei and clears the road](captures/arrivals/road-warning.png)
![Entei crosses the reserved road](captures/arrivals/entei.png)
![The Special visits invitation filter](captures/fixes/special-invitations.png)

## The Cozy Clearing expansion

[v1.4.0](COZY_CLEARING.md) is a separate expansion with its own catalog,
routines, sky visits and art direction. The pending behavior repertoire
described above is an earlier brief with a separate set of IDs.
