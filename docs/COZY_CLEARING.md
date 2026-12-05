# The Cozy Clearing

The signature behavior gallery shows the later native poses, grouped scenes,
expanded orchard, full campfire and updated Gyarados retreat. This guide retains
the original Cozy Clearing demos and event IDs.
[Signature behavior gallery](SIGNATURE_BEHAVIORS.md)

Version 1.4.0 expands the original clearing to 150 Pokémon. The same lake,
waterfall, road, dock lantern, and orchard are available in the browser and
in Plash. Daylight, weather, the seasons, berry growth and conversations keep
running while a quiet scene plays. See the [complete list of species and
routines](CATALOG.md), [credits and sheet sources](ASSETS.md), and
[verification and performance measurements](VALIDATION.md).

## Watch the new scenes

Open the [live world](https://pokemon-living-world.smokypanel7.chatgpt.site/) in
a browser with any query below. Each demo uses an isolated scene. Reload the
page to replay it. In the ordinary world, press **A**, then choose
**Invite a Pokémon → Special visits** to ask for a rare visitor in your own
clearing. Flights, crossings and Gyarados use one shared space. Pending scenes
wait for the current conversation or event to finish.

| Demo | Query |
| --- | --- |
| Articuno | `?preview=legendary-flight&species=144&time=18:30&weather=clear&seed=5200` |
| Zapdos | `?preview=legendary-flight&species=145&time=18:30&weather=clear&seed=5200` |
| Moltres | `?preview=legendary-flight&species=146&time=18:30&weather=clear&seed=5200` |
| Reverse any flight | Add `&direction=west`. Add `&shinyChance=1` for the shiny form. |
| Entei and the road | `?preview=legendary-run&species=244&time=14&weather=clear&seed=5200` |
| Gyarados | `?preview=gyarados&time=14&weather=clear&seed=5200` |
| Lotad at the surface | `?preview=cozy-species&species=270&seed=5200` |
| Altaria gliding | `?preview=cozy-species&species=334&seed=5200` |
| A berry gift | `?preview=cozy-species&species=417&seed=5200` |
| After a shower | `?preview=cozy-moment&moment=after-rain&time=18:30&weather=clear&seed=5200` |
| Dawn in spring | `?preview=cozy-moment&season=spring&time=6:54&weather=clear&seed=5200` |
| A winter morning | `?preview=cozy-moment&season=winter&time=7:18&weather=overcast&seed=5200` |

The sky trio shares its own persistent clock. A naturally selected flyover
resets only that clock to twelve active hours plus a short delay. Gyarados and
the runners retain their separate two- and twelve-hour clocks. Mew keeps its
own timer. The birds start and leave out of view. Visible Pokémon below watch
briefly, then resume their activities. Flying Pokémon continue along their
routes. Trails are local and fade quickly, whether the visitor is normal or shiny.

| Eastbound | Westbound |
| --- | --- |
| ![Articuno eastbound](captures/cozy/bird-144-east.gif) | ![Articuno westbound](captures/cozy/bird-144-west.gif) |
| ![Zapdos eastbound](captures/cozy/bird-145-east.gif) | ![Zapdos westbound](captures/cozy/bird-145-west.gif) |
| ![Moltres eastbound](captures/cozy/bird-146-east.gif) | ![Moltres westbound](captures/cozy/bird-146-west.gif) |

[Entei's trail](captures/cozy/entei-trail.gif) ·
[Lotad afloat](captures/cozy/lotad.gif) ·
[Altaria's glide](captures/cozy/altaria.gif) ·
[A berry gift](captures/cozy/gift.gif)

## Legendary trails

The current trails use a short ribbon with translucent glints near the ground
for runners and at flight height for birds. The same colors apply to normal
and shiny visitors.

| Color | Road | Sky |
| --- | --- | --- |
| Yellow | [Raikou](captures/lake-polish/trail-243.png) | [Zapdos](captures/lake-polish/trail-145.png) |
| Red | [Entei](captures/lake-polish/trail-244.png) | [Moltres](captures/lake-polish/trail-146.png) |
| Blue | [Suicune](captures/lake-polish/trail-245.png) | [Articuno](captures/lake-polish/trail-144.png) |

## Companion scenes

Use `?preview=cozy&scene=C-P01&seed=5200` and substitute the ID below. The demo
chooses a suitable time of day unless you supply one. In the normal world these
scenes require suitable visitors, routes and conditions. Ordinary conversations
continue between visits.

| ID | What you may see |
| --- | --- |
| C-P01 | Illumise guides Volbeat with a short flight and small light signals. |
| C-P02 | Plusle and Minun take turns encouraging each other. |
| C-P03 | Mantine or Mantyke swims alongside Remoraid with room between them. |
| C-P04 | Lotad drifts alongside a visitor near the bank. |
| C-P05 | Slowpoke and Shellder observe each other from land and water. |
| C-P06 | Clefairy dances on a clear patch during a full virtual moon. |
| C-P07 | Ludicolo, Lombre and Lotad take turns at the shoreline. |
| C-P08 | Politoed gives visual calls and Poliwag responds with ripples. |
| C-P09 | Pachirisu shares a berry from the orchard. |
| C-P10 | Eevee spends time near an evolution on land or across the shore. |
| C-P11 | Pollinators and plant Pokémon use separate spots around the flowers. |
| C-P12 | Bidoof and Bibarel inspect a twig at the river bank. |
| C-P13 | Wooloo and Mareep rest together. |
| C-P14 | Jigglypuff gives a silent visual lullaby while a neighbor rests. |
| C-P15 | Horsea, Luvdisc or Finneon keep pace briefly and then part. |

Individual visitors also pause for recognizable routines across the clearing.
Existing tree roots provide a place to shelter. Swimmers can float or rest in
the shallows. Visitors sometimes watch a neighbor leave, give a small farewell,
or escort it a few steps. A single berry can be picked, carried, dropped and
eaten once. An unattended berry stays briefly even if its donor has left.

Lotad's companion stays on the shore or in its own swimming space. The
optional trip on Lotad's leaf was resolved as accompaniment to preserve
native scale and footing. For other gestures without a suitable pose, the
scene uses native Idle or Sleep and a nearby object or small cue. The Pokédex
references explain the inspiration for each species. The choreographies are
interpretations for this clearing.

[Volbeat and Illumise](captures/cozy/C-P01.gif) ·
[Plusle and Minun](captures/cozy/C-P02.gif) ·
[Clefairy at night](captures/cozy/C-P06.gif)

## Events and atmosphere

Use `?preview=cozy-event&scene=C-E01&seed=5200` with the event ID below.
Eligibility in the normal world includes weather, time, season, available space
and the cooldown since the last scene. Those times are independent of solar
time. The 36-minute day now spends about four minutes on dawn, fourteen on
daylight, seven on dusk and eleven at night. The lamps, paths, navigation and
shoreline retain their original roles. An eight-night virtual cycle varies the
existing moon reflections.

| ID | Event | Conditions |
| --- | --- | --- |
| C-E01 | A few petals drift down and across the water. | Open flowers and gentle weather, especially in spring. |
| C-E02 | Fireflies gather around the lake and nearby roots. | A quiet night without heavy rain. |
| C-E03 | A small group of fish moves together briefly. | Compatible swimmers and clear routes. |
| C-E04 | Nearby residents watch the light on the lake. | A clear night and safe places near the shore. |
| C-E05 | A small rainbow appears in the waterfall spray. | Direct daylight after rain, while the ground is still wet. |
| C-E06 | A tiny campfire lights part of a clearing until it fades. | A fire Pokémon is present and the ground is dry enough. |

[Fireflies at the lake](captures/cozy/C-E02.gif) ·
[The brief campfire](captures/cozy/C-E06.gif) ·
[All event and scene captures](captures/cozy)

## Before and after

The two columns show the same camera, Pokémon, seed, positions, hour and
weather at 1024 × 600. Soft greens, gold, blue and softer shadows separate
the forest edge from the lake and meadow. The dock has warmer wood and fewer
hard highlights. The mild forest shadows and moonlit areas leave the sprites
legible while keeping the night recognizably dark.

| v1.3.0 | v1.4.0 |
| --- | --- |
| ![Original daylight](captures/cozy/before-day.png) | ![Updated daylight](captures/cozy/day.png) |
| ![Original dusk](captures/cozy/before-dusk.png) | ![Updated dusk](captures/cozy/dusk.png) |
| ![Original night](captures/cozy/before-night.png) | ![Updated night](captures/cozy/night.png) |
| ![Original rain](captures/cozy/before-rain.png) | ![Updated rain](captures/cozy/rain.png) |

[Spring dawn](captures/cozy/spring.png) ·
[Autumn breeze](captures/cozy/autumn.png) ·
[Winter morning](captures/cozy/winter.png)
