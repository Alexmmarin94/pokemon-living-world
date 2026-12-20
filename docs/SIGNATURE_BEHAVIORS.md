# Signature behaviors

Pokémon Living World uses the same clearing for its wallpaper, the web viewer and
these isolated demos. In normal sessions, residents already in the clearing can
start a brief recognizable behavior or respond to another resident. Weather,
habitat, a reachable slot, available fruit, and time left before departure
determine which opportunities they can use.

The current catalog lists the preferred site, everyday action, named and shared scenes,
bundled gestures and available fallback for every species. The field observation report
measures timing and variety across unattended sessions. [Species routines and shared scenes](SPECIES_ROUTINES.md) · [Living meadow validation](LIVING_MEADOW_VALIDATION.md)

The original release measurements and captures below document the introduction of the
signature system in v1.5.0. The live demo links open the current version. [Original validation](VALIDATION.md#signature-behaviors-v150)

## Watch the clearing

The demos show the same actors, slots, routes, timings and sprite sheets used by
the live simulation. Reload a demo to replay it. Add `&shinyChance=1` for the
shiny cast, or `&time=22&weather=clear` to choose another context. A context
that does not fit the requested moment can leave the residents in ordinary
behavior. For a solo named moment, use
`?preview=signature&scene=P-06&species=161&action=P-06&seed=5200`.
Use `&habitat=water` or `&habitat=land` for compatible residents, and
`&grove=lower` on G-24 to start beside the new orchard. Wallpaper mode ignores
all demo parameters.

- [Campfire with approach, kindle, rest and embers](captures/signatures/campfire.gif)
  · [Live G-23 demo](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-23&seed=5200)
- [Gyarados warning, retreat, emergence, and recovery](captures/signatures/gyarados.gif)
  · [Live lake demo](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=gyarados&time=13&weather=clear&seed=5200)
- [The original four berry trees in v1.5.0](captures/signatures/orchard-day.png)
  · [The same trees after dark](captures/signatures/orchard-night.png)
  · [Snack at the lower grove](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-24&seed=5200&grove=lower)

The silent GIFs show prepared demonstrations at the clearing’s native 512 × 300 resolution. P-03 and P-36 through P-44 use the v1.18 renderer. P-32 through P-35 use v1.17. The earlier clips use v1.6. In the Piplup clip, its body tips sideways beside the dock, then gets up and poses. Mantine's group uses its regular swim sheets and physical routes through wide water. Look for its broad sweep and the gap before the smaller swimmer follows. See the [current measurements](VALIDATION.md) and [earlier field recordings](LIVING_MEADOW_VALIDATION.md) for unattended sessions.

The night fire has separate places on either side and room for a north-facing sitter to the south. The flame emerges between the bodies, lights the grass, then falls back to embers. A pixel check sampled the fire's full-warmth frames in Chromium and WebKit at 1024 × 600 and at a 320 CSS-pixel viewport. All 140 sampled full-warmth frames in each run retained the bright center. The compact image shows the shiny cast. [Full fire at 1024 × 600](captures/signatures/campfire-rest.png) · [Compact fire](captures/signatures/campfire-compact.png) · [Embers](captures/signatures/campfire-embers.png)

The Gyarados clip starts at the actual invitation. The fish react to the growing shadow, the amphibian seeks dry ground, and the aquatic visitors leave room before Gyarados surfaces. The capture checks the channel refuge during the warning, the exceptional visit and the end of recovery. [Warning](captures/lake-polish/lake-warning.png) · [Full emergence](captures/lake-polish/gyarados.png)

To reproduce the gallery, run `node tests/signature-captures.mjs /tmp/clearing-gallery chromium` after building. For the small-screen replay, run `node tests/signature-captures.mjs /tmp/clearing-compact webkit --compact --shiny campfire gyarados P-12 P-15`. The output includes phase screenshots, decoded native roles and the final-canvas flame counts.

## Named moments

Select a demo number to see the scene in the clearing, or use its recording
to watch it loop. [Watch the trailer](https://pokemon-living-world.smokypanel7.chatgpt.site/trailer/) ·
[Jump to the two newest encounters](#new-in-v1200) ·
[Everyday conversations](../README.md#little-conversations)

| Demo | Residents | Behavior | Recording |
| --- | --- | --- | --- |
| [P-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-01&seed=5200) | Pikachu | Carries or finds an orchard berry, sparks beside it, and eats it once using its Eat sheet. | [GIF](captures/signatures/P-01.gif) |
| [P-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-02&seed=5200) | Plusle and Minun | Take turns posing and answering with small sparks on dry ground. | [GIF](captures/signatures/P-02.gif) |
| [P-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-03&seed=5200) | Illumise and Volbeat | Illumise leads a night crossing. A little chain of glints travels between them. | [GIF](captures/signatures/P-03.gif) |
| [P-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-04&seed=5200) | Applin | Holds its native apple silhouette before unfolding. Noibat investigates in passing. | [GIF](captures/signatures/P-04.gif) |
| [P-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-05&seed=5200) | Foongus | Holds the Poké Ball disguise from its native Shake sheet while a companion investigates. | [GIF](captures/signatures/P-05.gif) |
| [P-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-06&seed=5200) | Sentret | Balances on its tail and looks both ways. A companion can rest and take over. | [GIF](captures/signatures/P-06.gif) |
| [P-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-07&seed=5200) | Slowpoke and Shellder | Hold different sides of the bank while Shellder moves and makes ripples. | [GIF](captures/signatures/P-07.gif) |
| [P-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-08&seed=5200) | Lotad | Floats with its leaf mostly still. A nearby disturbance draws a short drift in the shallows. | [GIF](captures/signatures/P-08.gif) |
| [P-09](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-09&seed=5200) | Jigglypuff and sleepy companions | Use DeepBreath, spaced notes and a companion’s genuine sleep pose. | [GIF](captures/signatures/P-09.gif) |
| [P-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-10&seed=5200) | Politoed and Poliwag | Answer a dry-bank RearUp and note with a ripple and movement. | Live demo |
| [P-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-11&seed=5200) | Ludicolo and companions | Uses the dry-bank Emit step facing both ways while companions answer with ripples. | [GIF](captures/signatures/P-11.gif) |
| [P-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-12&seed=5200) | Piplup | Trips, recovers and poses using three native sheets, with a nearby reaction. | [GIF](captures/signatures/P-12.gif) |
| [P-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-13&seed=5200) | Dewpider | Takes surface pauses and trades ripples at a safe distance. | [GIF](captures/signatures/P-13.gif) |
| [P-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-14&seed=5200) | Wooloo and Spheal | Wooloo tumbles in a supported side direction. Spheal can use RearUp. | [GIF](captures/signatures/P-14.gif) |
| [P-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-15&seed=5200) | Mantine and small swimmers | Mantine sweeps through a broad arc in wide water. Smaller swimmers follow its wake at a distance. | [GIF](captures/signatures/P-15.gif) |
| [P-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-16&seed=5200) | Espeon | Turns toward cover and settles during rain or on a recently wet bank. | Live demo |
| [P-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-17&seed=5200) | Swablu and Altaria | Cross with a soft formation offset. DeepBreath is reserved for a supported stationary pose. | Live demo |
| [P-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-18&seed=5200) | Bidoof and Bibarel | Inspect and nudge a small twig along dry ground. | [GIF](captures/signatures/P-18.gif) |
| [P-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-19&seed=5200) | Purrloin and other curious residents | Inspect a small loose object in turns. | Live demo |
| [P-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-20&seed=5200) | Vaporeon | Makes a brief shallow dip, surfaces and moves, with companions on the bank. | Live demo |
| [P-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-21&seed=5200) | Joltik and Grubbin | Approach and pause while a nearby compatible resident can answer with a spark. | Live demo |
| [P-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-22&seed=5200) | Hoothoot and Rowlet | Two quiet calls after dark. A perched Rowlet can answer with its Shake sheet. | Live demo |
| [P-23](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-23&seed=5200) | Ralts and Sylveon | Trade measured looks, a short step and a pause at separate places. | Live demo |
| [P-24](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-24&seed=5200) | Seedot | Stays still in its native acorn disguise, then relaxes as a companion looks over. | Live demo |
| [P-25](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-25&seed=5200) | Umbreon | Shows localized rings from its native sheet at dusk or night. A lake resident can answer. | [GIF](captures/signatures/P-25.gif) |
| [P-26](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-26&seed=5200) | Squirtle and small amphibians | Squirtle can use its dry-bank Withdraw. Companions answer from water. | Live demo |
| [P-27](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-27&seed=5200) | Oshawott | Investigates a small pebble near shore and uses its native Pose on land. | Live demo |
| [P-28](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-28&seed=5200) | Clefairy | Takes turns using its native dance on a full moon and rests afterward. | Live demo |
| [P-29](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-29&seed=5200) | Altaria | Glides with a softer wing beat and takes a staggered formation with Swablu. | Live demo |
| [P-30](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-30&seed=5200) | Wishiwashi | The small swimmers close the gap, turn and drift apart in their original forms. | [GIF](captures/signatures/P-30.gif) |
| [P-31](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-31&seed=5200) | Magikarp | Advances with short bursts and drifts. The approved normal and shiny swim sheets keep the fish upright. | [GIF](captures/signatures/P-31.gif) |
| [P-32](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-32&seed=5200) | Mareep and Pichu | A spark jumps from the wool to a neighbor, who comes closer and sends one back. | [GIF](captures/signatures/P-32.gif) |
| [P-33](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-33&seed=5200) | Chikorita and Eevee | A scented leaf drifts across the grass. The companion steps closer and settles down. | [GIF](captures/signatures/P-33.gif) |
| [P-34](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-34&seed=5200) | Mudkip and Goldeen | Mudkip senses the first ripple and sends a second one back before turning aside. Both stay in the water. | [GIF](captures/signatures/P-34.gif) |
| [P-35](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-35&seed=5200) | Ledyba and Budew | Ledyba dips towards the bud. A few grains of pollen float down and Budew turns to follow the departing visitor. | [GIF](captures/signatures/P-35.gif) |
| [P-36](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-36&seed=5200) | Cottonee and Skitty | Skitty chases a tuft of cotton. It floats back to Cottonee. | [GIF](captures/signatures/P-36.gif) |
| [P-37](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-37&seed=5200) | Zigzagoon and Lillipup | Lillipup picks up the trail of paw prints and follows the bend. | [GIF](captures/signatures/P-37.gif) |
| [P-38](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-38&seed=5200) | Horsea and Marill | Marill ducks under a line of bubbles and surfaces with a splash. | [GIF](captures/signatures/P-38.gif) |
| [P-39](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-39&seed=5200) | Glaceon and Eevee | Ice crystals drift past Eevee, who shakes them off with a flick of its tail. | [GIF](captures/signatures/P-39.gif) |
| [P-40](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-40&seed=5200) | Torchic and Buneary | Buneary edges closer to the warmth of Torchic and they doze off together. | [GIF](captures/signatures/P-40.gif) |
| [P-41](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-41&seed=5200) | Ducklett and Lotad | Ducklett dives for pond moss and nudges a sprig towards Lotad. | [GIF](captures/signatures/P-41.gif) |
| [P-42](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-42&seed=5200) | Togepi and Pichu | Two little halves of a heart meet above their heads. | [GIF](captures/signatures/P-42.gif) |
| [P-43](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-43&seed=5200) | Sewaddle and Caterpie | Sewaddle stitches a leaf blanket for a drowsy Caterpie. | [GIF](captures/signatures/P-43.gif) |
| [P-44](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-44&seed=5200) | Finneon and Luvdisc | One turn follows another, leaving pink and blue wakes in the pond. | [GIF](captures/signatures/P-44.gif) |

### New in v1.20.0

| [P-52 · A drink for the sprout](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-52&seed=5200) | [P-53 · Just out of reach](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-53&seed=5200) |
| --- | --- |
| [![Squirtle sprinkles Turtwig’s earthen shell](captures/signatures/P-52.gif)](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-52&seed=5200) | [![Skitty follows a wisp guided by Vulpix](captures/signatures/P-53.gif)](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-53&seed=5200) |
| Two arcs of water land on Turtwig’s back. Look for the drops flying off as Turtwig gives a little shake and comes closer. | Skitty follows the wisp as it turns back. The little cat springs up, the flame rises and Vulpix stands on its hind legs. |

Both scenes need dry ground and a clear line between neighbors. The wisp is
easiest to spot at night, though Vulpix can play in daylight too. On its own,
[Squirtle can water a nearby flower](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&scene=P-52&species=7&action=P-52&seed=5200).
The meadow must have an open flower within reach. The [full cast](SPECIES_ROUTINES.md)
includes other visitors that can use Water Gun and a few who like damp places.
[Field notes and sources](FIELD_NOTES.md#sources)

### New in v1.19.0

[![Psyduck makes pebbles float as Eevee backs away](captures/signatures/P-45.gif)](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-45&seed=5200)

| Demo | Residents | Behavior | Recording |
| --- | --- | --- | --- |
| [P-45](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-45&seed=5200) | Psyduck and Eevee | Three stones lift off the ground. Eevee gives Psyduck some space, then returns as the stones settle. | [GIF](captures/signatures/P-45.gif) |
| [P-46](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-46&seed=5200) | Pachirisu and Pichu | A ball of static-charged fur bounces to Pichu. A tiny spark sends it back. | [GIF](captures/signatures/P-46.gif) |
| [P-47](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-47&seed=5200) | Bunnelby and Dwebble | Bunnelby uncovers a little stone and steps aside. Dwebble comes over to inspect it. | [GIF](captures/signatures/P-47.gif) |
| [P-48](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-48&seed=5200) | Tympole and Poliwag | Two little pulses cross the water. Poliwag swims closer and sends a second pair back. | [GIF](captures/signatures/P-48.gif) |
| [P-49](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-49&seed=5200) | Munchlax and Eevee | A forgotten snack tumbles out of Munchlax’s fur. Eevee gets a taste before the pair settle down. | [GIF](captures/signatures/P-49.gif) |
| [P-50](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-50&seed=5200) | Lapras and Remoraid | A tune drifts across the pond. Remoraid answers with a shorter phrase and turns into the wake of Lapras. | [GIF](captures/signatures/P-50.gif) |
| [P-51](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=P-51&seed=5200) | Staryu and Chinchou | After dark, a red light on the water gets a golden reply. Watch the two reflections glow together. | [GIF](captures/signatures/P-51.gif) |

These recordings use the v1.19.0 renderer. P-51 needs a luminous neighbor
after dark. The other six require a clear stretch of water or dry ground.
The species traits come from the [field note sources](FIELD_NOTES.md#sources).
The stories and replies were written for this clearing.

### Earlier encounters

The nine scenes from v1.18 also draw on [Pokédex entries recorded by PokéAPI](FIELD_NOTES.md#sources).
For example, Skitty chases moving objects, Glaceon can freeze moisture
in the air and Ducklett dives for pond moss. The cotton game, the tail
flick and the shared sprig are little stories written for the clearing.
The [cast list](SPECIES_ROUTINES.md) covers the other possible partners.

During ordinary night flights, an eligible Illumise or Volbeat can invite
its counterpart along when the sky has room. They need a dry crossing
with enough time left for a reply. This leaves Ultra Chill at its default
one-flyer limit. In Rest mode a visitor only flies through.
The separate moving lights in the grass and above the pond are ambient
fireflies. Each fades out between glints and keeps moving in the dark.

## Shared routines

These groups combine resident habits and situational variants. Each has a
populated demo. For the campfire, navigate to G-23 to see the full event. Each
guest occupies a separate safe slot. A compatible guest on the south side can
use the real north-facing Sit sheet. Other guests use Sleep or Idle. The fire
fades after the host leaves or during a shower. It uses no permanent scenery or
separate spawn.

In the orchard, watch the carrier's hand and the space between the two visitors. A real fruit comes off its original branch, travels on the near side of its carrier and rests on the ground for at least 3.25 seconds before the guest walks up from the other side. The final berry remains edible after its tree starts a new crop. At the upper orchard, nearby flowers can make the stationary fruit harder to distinguish at native size. The walk, wait and pickup give three further ways to follow the exchange. [Orchard handoff](captures/signatures/G-02.gif) · [Two-diner picnic](captures/signatures/G-24.gif) · [Pikachu and Pichu](captures/signatures/P-01.gif)

The orchard keeps the original western trees at (58, 196) and (86, 196). Two more
trees grow in the lower meadow at (216, 268) and (244, 272). The pondside pair grows
at (244, 105) and (272, 105), just south of the bend. Each tree has its
own growth, cultivar, harvested slots and crop cycle. Existing two-tree saves
carry their crops forward and initialize the lower grove independently. Legacy
three-plot saves keep their first two trees, and four-tree saves restore all
four. Each new tree receives its own starting crop. A shared harvest checks
ripe trees in order of the distance both guests would need to walk.
[See a prepared pondside harvest](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-24&grove=lakeside)

The lake’s water and rock pixels are unchanged. Swimming and amphibious water
routes stop north of the channel stone, with the last safe cell at y = 236.
Small fish prefer reachable places there before a Gyarados visit. Amphibians
reserve dry exits first, larger swimmers need wide water, and residents with
no clear refuge use the existing dive fallback. Fish resume in staggered order
after the visit.

| Demo | Routine |
| --- | --- |
| [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200) | Following a small leaf |
| [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200) | Edible finds and gifts |
| [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200) | Rest and a lookout |
| [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200) | Short follow-the-leader |
| [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200) | A patch of sunlight |
| [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) | Shelter and wet-weather habits |
| [G-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-07&seed=5200) | Shared warmth |
| [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) | Electric greetings |
| [G-09](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-09&seed=5200) | Settling down to sleep |
| [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200) | Open flowers and pollinators |
| [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) | Companion flights |
| [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200) | Travel with the breeze |
| [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) | Calls from a branch. [Clip](captures/signatures/G-13.gif) |
| [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200) | The current and the channel |
| [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200) | Swim in single file |
| [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200) | Surface and rest |
| [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200) | Answer a ripple |
| [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) | Friends across the shore |
| [G-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-19&seed=5200) | Night lights on the lake. [Clip](captures/signatures/G-19.gif) |
| [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200) | Twigs and pebbles |
| [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) | Settle together |
| [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) | A cautious greeting |
| [G-23](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-23&seed=5200) | Gather around the fire |
| [G-24](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-24&seed=5200) | A snack at the orchard |
| [G-25](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-25&seed=5200) | Shared shelter in rain |
| [G-26](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-26&seed=5200) | Water and shore |
| [G-27](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-27&seed=5200) | Watch the night shore |
| [G-28](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-28&seed=5200) | Follow the leaf |
| [G-29](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-29&seed=5200) | A walk together |
| [G-30](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-30&seed=5200) | Walk a departing friend a little way |

## Native art and contextual alternatives

The gesture manifest keeps 41 optional pairs of normal and shiny clips apart
from the base movement pack. A direction with no matching clip, a missing
sheet, or an incompatible medium uses the resident’s usual matched palette and
pose. Applin’s reveal, Foongus’s disguise, Sentret’s lookout, Piplup’s recovery,
Squirtle’s shell, and Umbreon’s rings use the credited sheets as local
animations. The imported Sit is a single back-facing row used only at the
appropriate direction. See [Sprite provenance](third-party/signature-sprites.json)
and [full credits](../THIRD_PARTY_NOTICES.md).

The supported alternatives include spaced light pulses for the fireflies,
ordinary surfaces and native swimming for Lotad and Wishiwashi, small routed
movements for companions, and distinct color glints and optional looks during
legendary visits. Water play uses existing swim poses and ripples. Altaria
keeps its own flight, and the light changes stay localized. The examples below
identify shared behaviors rather than a unique new sheet for every Pokémon.

## Resident index

Open a Pokédex ID to see a resident in its isolated demo. The listed groups
describe its reusable behaviors. Native poses and named moments are eligible
only when the actor and medium fit.

| Signature | Resident | Groups or visitor behavior |
| --- | --- | --- |
| [S0001](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=1&action=S0001&seed=5200) | Bulbasaur | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200) |
| [S0004](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=4&action=S0004&seed=5200) | Charmander | [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200), [G-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-07&seed=5200) |
| [S0007](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=7&action=S0007&seed=5200) | Squirtle | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200) |
| [S0010](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=10&action=S0010&seed=5200) | Caterpie | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200) |
| [S0012](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=12&action=S0012&seed=5200) | Butterfree | [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0016](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=16&action=S0016&seed=5200) | Pidgey | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0025](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=25&action=S0025&seed=5200) | Pikachu | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) |
| [S0035](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=35&action=S0035&seed=5200) | Clefairy | [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0037](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=37&action=S0037&seed=5200) | Vulpix | [G-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-07&seed=5200) |
| [S0039](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=39&action=S0039&seed=5200) | Jigglypuff | [G-09](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-09&seed=5200) |
| [S0043](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=43&action=S0043&seed=5200) | Oddish | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0054](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=54&action=S0054&seed=5200) | Psyduck | [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0058](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=58&action=S0058&seed=5200) | Growlithe | [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200), [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200) |
| [S0060](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=60&action=S0060&seed=5200) | Poliwag | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0079](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=79&action=S0079&seed=5200) | Slowpoke | [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0086](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=86&action=S0086&seed=5200) | Seel | [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0090](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=90&action=S0090&seed=5200) | Shellder | [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0116](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=116&action=S0116&seed=5200) | Horsea | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200) |
| [S0118](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=118&action=S0118&seed=5200) | Goldeen | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200) |
| [S0120](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=120&action=S0120&seed=5200) | Staryu | [G-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-19&seed=5200) |
| [S0129](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=129&action=S0129&seed=5200) | Magikarp | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200) |
| [S0130](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=130&action=S0130&seed=5200) | Gyarados | Channel retreat and staggered return |
| [S0131](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=131&action=S0131&seed=5200) | Lapras | [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0133](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=133&action=S0133&seed=5200) | Eevee | [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0134](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=134&action=S0134&seed=5200) | Vaporeon | [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0135](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=135&action=S0135&seed=5200) | Jolteon | [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) |
| [S0136](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=136&action=S0136&seed=5200) | Flareon | [G-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-07&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0144](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=144&action=S0144&seed=5200) | Articuno | Cool trail glints |
| [S0145](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=145&action=S0145&seed=5200) | Zapdos | Yellow trail sparks |
| [S0146](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=146&action=S0146&seed=5200) | Moltres | Warm trail motes |
| [S0147](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=147&action=S0147&seed=5200) | Dratini | [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200), [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200) |
| [S0151](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=151&action=S0151&seed=5200) | Mew | A glance from the hover |
| [S0152](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=152&action=S0152&seed=5200) | Chikorita | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200) |
| [S0155](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=155&action=S0155&seed=5200) | Cyndaquil | [G-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-07&seed=5200), [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) |
| [S0158](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=158&action=S0158&seed=5200) | Totodile | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200), [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200) |
| [S0161](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=161&action=S0161&seed=5200) | Sentret | [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200) |
| [S0163](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=163&action=S0163&seed=5200) | Hoothoot | [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0165](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=165&action=S0165&seed=5200) | Ledyba | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200) |
| [S0170](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=170&action=S0170&seed=5200) | Chinchou | [G-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-19&seed=5200) |
| [S0171](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=171&action=S0171&seed=5200) | Lanturn | [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200), [G-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-19&seed=5200) |
| [S0172](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=172&action=S0172&seed=5200) | Pichu | [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) |
| [S0175](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=175&action=S0175&seed=5200) | Togepi | [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0176](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=176&action=S0176&seed=5200) | Togetic | [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200), [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0179](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=179&action=S0179&seed=5200) | Mareep | [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) |
| [S0183](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=183&action=S0183&seed=5200) | Marill | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200) |
| [S0186](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=186&action=S0186&seed=5200) | Politoed | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0187](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=187&action=S0187&seed=5200) | Hoppip | [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200) |
| [S0189](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=189&action=S0189&seed=5200) | Jumpluff | [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0193](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=193&action=S0193&seed=5200) | Yanma | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0194](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=194&action=S0194&seed=5200) | Wooper | [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200), [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0196](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=196&action=S0196&seed=5200) | Espeon | [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200), [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200) |
| [S0197](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=197&action=S0197&seed=5200) | Umbreon | [G-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-19&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0198](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=198&action=S0198&seed=5200) | Murkrow | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0223](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=223&action=S0223&seed=5200) | Remoraid | [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200), [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200) |
| [S0226](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=226&action=S0226&seed=5200) | Mantine | [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200), [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200) |
| [S0243](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=243&action=S0243&seed=5200) | Raikou | Yellow trail sparks |
| [S0244](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=244&action=S0244&seed=5200) | Entei | Warm trail motes |
| [S0245](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=245&action=S0245&seed=5200) | Suicune | Blue trail glints |
| [S0252](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=252&action=S0252&seed=5200) | Treecko | [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200) |
| [S0255](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=255&action=S0255&seed=5200) | Torchic | [G-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-07&seed=5200) |
| [S0258](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=258&action=S0258&seed=5200) | Mudkip | [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200), [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0261](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=261&action=S0261&seed=5200) | Poochyena | [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200) |
| [S0263](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=263&action=S0263&seed=5200) | Zigzagoon | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200) |
| [S0265](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=265&action=S0265&seed=5200) | Wurmple | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0267](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=267&action=S0267&seed=5200) | Beautifly | [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200) |
| [S0269](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=269&action=S0269&seed=5200) | Dustox | [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0270](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=270&action=S0270&seed=5200) | Lotad | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0271](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=271&action=S0271&seed=5200) | Lombre | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0272](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=272&action=S0272&seed=5200) | Ludicolo | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0273](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=273&action=S0273&seed=5200) | Seedot | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200) |
| [S0276](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=276&action=S0276&seed=5200) | Taillow | [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0278](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=278&action=S0278&seed=5200) | Wingull | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200) |
| [S0279](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=279&action=S0279&seed=5200) | Pelipper | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0280](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=280&action=S0280&seed=5200) | Ralts | [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200), [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) |
| [S0285](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=285&action=S0285&seed=5200) | Shroomish | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0287](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=287&action=S0287&seed=5200) | Slakoth | [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200), [G-09](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-09&seed=5200) |
| [S0300](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=300&action=S0300&seed=5200) | Skitty | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200) |
| [S0311](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=311&action=S0311&seed=5200) | Plusle | [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) |
| [S0312](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=312&action=S0312&seed=5200) | Minun | [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0313](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=313&action=S0313&seed=5200) | Volbeat | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-19&seed=5200) |
| [S0314](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=314&action=S0314&seed=5200) | Illumise | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200) |
| [S0333](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=333&action=S0333&seed=5200) | Swablu | [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0334](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=334&action=S0334&seed=5200) | Altaria | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200) |
| [S0341](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=341&action=S0341&seed=5200) | Corphish | [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200) |
| [S0363](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=363&action=S0363&seed=5200) | Spheal | [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200), [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200) |
| [S0370](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=370&action=S0370&seed=5200) | Luvdisc | [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0387](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=387&action=S0387&seed=5200) | Turtwig | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0390](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=390&action=S0390&seed=5200) | Chimchar | [G-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-07&seed=5200), [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200), [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200) |
| [S0393](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=393&action=S0393&seed=5200) | Piplup | [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200), [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0396](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=396&action=S0396&seed=5200) | Starly | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0399](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=399&action=S0399&seed=5200) | Bidoof | [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200), [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) |
| [S0400](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=400&action=S0400&seed=5200) | Bibarel | [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0403](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=403&action=S0403&seed=5200) | Shinx | [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) |
| [S0406](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=406&action=S0406&seed=5200) | Budew | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200), [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200) |
| [S0415](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=415&action=S0415&seed=5200) | Combee | [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0417](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=417&action=S0417&seed=5200) | Pachirisu | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) |
| [S0427](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=427&action=S0427&seed=5200) | Buneary | [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200), [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200) |
| [S0446](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=446&action=S0446&seed=5200) | Munchlax | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-09](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-09&seed=5200) |
| [S0456](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=456&action=S0456&seed=5200) | Finneon | [G-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-19&seed=5200), [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200) |
| [S0458](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=458&action=S0458&seed=5200) | Mantyke | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200) |
| [S0468](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=468&action=S0468&seed=5200) | Togekiss | [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0470](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=470&action=S0470&seed=5200) | Leafeon | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0471](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=471&action=S0471&seed=5200) | Glaceon | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0501](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=501&action=S0501&seed=5200) | Oshawott | [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200) |
| [S0506](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=506&action=S0506&seed=5200) | Lillipup | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200), [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200) |
| [S0509](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=509&action=S0509&seed=5200) | Purrloin | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200) |
| [S0517](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=517&action=S0517&seed=5200) | Munna | [G-09](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-09&seed=5200) |
| [S0519](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=519&action=S0519&seed=5200) | Pidove | [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0527](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=527&action=S0527&seed=5200) | Woobat | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0535](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=535&action=S0535&seed=5200) | Tympole | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200), [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200) |
| [S0540](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=540&action=S0540&seed=5200) | Sewaddle | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0543](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=543&action=S0543&seed=5200) | Venipede | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) |
| [S0546](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=546&action=S0546&seed=5200) | Cottonee | [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0548](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=548&action=S0548&seed=5200) | Petilil | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200), [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0550](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=550&action=S0550&seed=5200) | Basculin | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) |
| [S0557](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=557&action=S0557&seed=5200) | Dwebble | [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200) |
| [S0580](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=580&action=S0580&seed=5200) | Ducklett | [G-16](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-16&seed=5200) |
| [S0585](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=585&action=S0585&seed=5200) | Deerling | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200), [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200), [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) |
| [S0590](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=590&action=S0590&seed=5200) | Foongus | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0595](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=595&action=S0595&seed=5200) | Joltik | [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0610](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=610&action=S0610&seed=5200) | Axew | [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200), [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200) |
| [S0650](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=650&action=S0650&seed=5200) | Chespin | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200) |
| [S0653](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=653&action=S0653&seed=5200) | Fennekin | [G-07](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-07&seed=5200), [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200) |
| [S0656](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=656&action=S0656&seed=5200) | Froakie | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200) |
| [S0659](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=659&action=S0659&seed=5200) | Bunnelby | [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0661](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=661&action=S0661&seed=5200) | Fletchling | [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0664](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=664&action=S0664&seed=5200) | Scatterbug | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0666](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=666&action=S0666&seed=5200) | Vivillon | [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200), [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200) |
| [S0669](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=669&action=S0669&seed=5200) | Flabébé | [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200), [G-12](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-12&seed=5200) |
| [S0672](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=672&action=S0672&seed=5200) | Skiddo | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200), [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200) |
| [S0674](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=674&action=S0674&seed=5200) | Pancham | [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200), [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200) |
| [S0677](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=677&action=S0677&seed=5200) | Espurr | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0692](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=692&action=S0692&seed=5200) | Clauncher | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200) |
| [S0700](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=700&action=S0700&seed=5200) | Sylveon | [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200), [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) |
| [S0704](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=704&action=S0704&seed=5200) | Goomy | [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0714](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=714&action=S0714&seed=5200) | Noibat | [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200), [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200) |
| [S0722](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=722&action=S0722&seed=5200) | Rowlet | [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0736](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=736&action=S0736&seed=5200) | Grubbin | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200), [G-08](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-08&seed=5200) |
| [S0742](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=742&action=S0742&seed=5200) | Cutiefly | [G-10](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-10&seed=5200), [G-22](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-22&seed=5200) |
| [S0744](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=744&action=S0744&seed=5200) | Rockruff | [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200), [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200) |
| [S0746](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=746&action=S0746&seed=5200) | Wishiwashi | [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200), [G-19](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-19&seed=5200) |
| [S0751](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=751&action=S0751&seed=5200) | Dewpider | [G-17](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-17&seed=5200), [G-18](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-18&seed=5200) |
| [S0753](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=753&action=S0753&seed=5200) | Fomantis | [G-05](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-05&seed=5200) |
| [S0755](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=755&action=S0755&seed=5200) | Morelull | [G-09](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-09&seed=5200), [G-06](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-06&seed=5200) |
| [S0767](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=767&action=S0767&seed=5200) | Wimpod | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-20](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-20&seed=5200), [G-21](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-21&seed=5200) |
| [S0821](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=821&action=S0821&seed=5200) | Rookidee | [G-11](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-11&seed=5200), [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0827](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=827&action=S0827&seed=5200) | Nickit | [G-02](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-02&seed=5200) |
| [S0831](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=831&action=S0831&seed=5200) | Wooloo | [G-04](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-04&seed=5200), [G-03](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-03&seed=5200) |
| [S0840](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=840&action=S0840&seed=5200) | Applin | [G-01](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-01&seed=5200), [G-13](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-13&seed=5200) |
| [S0846](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature&species=846&action=S0846&seed=5200) | Arrokuda | [G-14](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-14&seed=5200), [G-15](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=signature-pair&scene=G-15&seed=5200) |
