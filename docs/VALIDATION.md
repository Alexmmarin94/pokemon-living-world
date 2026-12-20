# Validation

## Dock lantern and close encounters in v1.20.0

The [night capture](captures/signatures/dock-lantern.png) places Pikachu
and Seel on opposite sides of the lantern. The glass sits at (325, 129)
in the 512 × 300 world. The halo still lights the end of the pier.
An initial check of the feet alone missed the edge of Mantine’s fins.
The final Chromium inspection checked 3,280 drawings from 85 larger
normal and shiny sheets against the three-pixel square of glass. It used
the grounded feet, the swim cut and up to three submerged rows. No
visible sprite pixel reached the glass from a legal position in that check.

The [lantern tests](../tests/lantern.test.mjs) cover the pier, water
shortcuts, amphibious routes, perches, spawn positions and 3,400 flights
sampled at and between simulation ticks. The [reload check](../tests/neighborhood.test.mjs)
restores visitors saved at the old positions. A Lapras conversation in
the Lively profile exposed an approach that needed the wider clearance.
After that fix, a fresh [72-hour run per preset](../tests/soak.mjs) sampled
every second with no grounded or swimming visitor in the reserved area.

| Preset | Seed | Hours | Visits | Conversations |
| --- | ---: | ---: | ---: | ---: |
| Ultra-chill | 4100 | 72 | 3,741 | 594 |
| Natural | 4101 | 72 | 8,795 | 1,818 |
| Lively | 4102 | 72 | 14,531 | 2,584 |

The [separate Natural sample](../tests/night-frequency.mjs) ran for 12
hours on each of six seeds without invitations. Of 793 named starts across
43 scenes, 21 were [watering visits](SIGNATURE_BEHAVIORS.md#new-in-v1200)
and two were wisp games. Those counts include compatible partners.
Solo appearances are additional. A given pair may take much longer to meet.
The gallery provides a direct replay of each featured pair.

The [capture runner](../tests/signature-captures.mjs) completed both new
scenes on Chromium at 1024 × 600 and on WebKit with shiny visitors at
320 × 568. The [scene tests](../tests/signatures.test.mjs) also check the
tap pause, reduced motion, rain, a real flower target and an empty meadow.
The idle pose test samples two one-hour populations so it can observe
both yawns and stretches even if the first cast gives only one kind of pause.

## Trailer introduction in v1.19.2

The [film](TRAILER.md) runs for 51.2 seconds. It has 1,536 frames at 30 fps
and a matching 48 kHz stereo track. The first 16 seconds introduce the
wallpaper before the four seasons appear. The [stability check](../tests/trailer-stability.mjs)
tracks the trail sign in five shots, including the two new encounters.
Its edge stayed at x = 509 throughout all 264 frames of Skitty’s game and
Jigglypuff’s lullaby. The other three shots retained their earlier positions.

The [player check](../tests/trailer-browser.mjs) passed on Chromium and
WebKit from a local file, a complete HTTP response and byte ranges. Both
engines opened the poster, played with sound enabled and could jump to
Gyarados at 43 seconds. The film and soundtrack load only in the player.

The public GitHub README rendered one video as its first media element.
The MP4 retrieved from that player without signing in matched all
8,463,416 bytes of the version in the repository. GitHub starts its
player muted. The speaker control enables the soundtrack.

## East bank and trailer in v1.19.1

The [bank check](../tests/bank-browser.mjs) follows Buneary over the
stepping stone, then samples five walkable positions on the east bank.
At x = 492 the old frame reduced opacity to about 32%. At x = 500 the
sprite disappeared. All five positions now have full body opacity and
matching pixels with and without a forest margin in Chromium and WebKit.
The [edge tests](../tests/frame-edges.test.mjs) cover the two trail
openings, flyovers, runners and the inhabited banks.

The [camera check](../tests/trailer-stability.mjs) tracks the left edge of
the wooden sign in the encoded film. Follow the strongest drop in brightness
across ten adjacent rows. The comparison uses the uncompressed frames from
the earlier cut and checks the new cut both before and after encoding.

| Scene | Previous horizontal range | New horizontal range | Frames checked in the new MP4 |
| --- | ---: | ---: | ---: |
| Torchic and Eevee | 17 px | 0 px | 84 |
| Psyduck and Eevee | 50 px | 0 px | 72 |
| Togepi and Pichu | 24 px | 0 px | 84 |

The new cut has 1,152 frames at 30 fps. Both the video and the 48 kHz stereo
track last 38.4 seconds. Chromium and WebKit played the film from disk,
from a full HTTP response and from byte ranges. Both could seek to the
Gyarados scene with audio enabled. The three 72-hour simulation profiles
also passed. Native Plash requires macOS and was outside this Linux run.

## Conversations, encounters and the trailer in v1.19.0

The [conversation sampler](../tests/conversation-frequency.mjs) follows
six fresh Natural worlds for 12 hours each. It counts a conversation when
both partners are in the social state. Approaches, taps, idle poses and
one-sided starts do not count. The same seeds (4101, 5200, 6954, 321, 42,
777) ran with automatic weather, no invitations and no staged scenes.
Run `node tests/conversation-frequency.mjs . 12` on this build. Substitute
the root of a v1.18.0 checkout for the dot to reproduce the earlier sample.

| 72 simulated hours | v1.18.0 | v1.19.0 |
| --- | ---: | ---: |
| Mutual conversations | 1,665 | 1,811 |
| Conversations per hour | 23.1 | 25.2 |
| Time in conversation | 6.54% | 7.11% |
| Consecutive repeats of the same subject | 359 | 0 |
| Different subjects observed | 10 | 19 |
| Named encounters with at least two participants | 703 | 830 |

Conversations increased by 8.8% across the sample and increased in each
seed. Each lasted about 10.2 seconds. Fresh worlds start in summer, and the
other three seasonal stories have separate [selection tests](../tests/world.test.mjs).
The [gesture tests](../tests/rest.test.mjs) check the timing of both jumps,
reduced motion and the return to a neutral pose.

| New encounter | Natural starts |
| --- | ---: |
| P-45 · Psyduck’s stones | 2 |
| P-46 · Pachirisu’s fur ball | 9 |
| P-47 · Bunnelby’s find | 9 |
| P-48 · Tympole’s pulses | 77 |
| P-49 · Munchlax’s crumbs | 6 |
| P-50 · Lapras’s song | 15 |
| P-51 · Staryu’s night lights | 4 |

These are observations of starts. A change of weather or an early departure
can interrupt a scene. All seven [recordings](SIGNATURE_BEHAVIORS.md#new-in-v1190)
finished in Chromium and in a compact WebKit view with shiny visitors.
The [scene tests](../tests/signatures.test.mjs) cover taps, shared timing,
normal and reduced motion, habitat boundaries and cleanup.

An extended run with seed 4101 exposed two neighbors stranded in the narrow
east meadow. A [regression test](../tests/showers.test.mjs) places Dewpider
and Caterpie at the blocked bend and requires both to cross the stone.
The repeat 72-hour run cleared the bend. The separate [stability runs](../tests/soak.mjs)
finished 72 hours each in Ultra Chill, Natural and Lively with 3,868,
8,693 and 14,525 visits respectively.

The [trailer check](../tests/trailer-browser.mjs) opens the 28.8-second film
in Chromium and WebKit from a local file, a complete HTTP response and a
server offering byte ranges. It verifies paused startup, playback with sound
enabled and seeking to the lake scene. The two offline viewers also opened
in both engines with HTTP blocked. The envelope and contact links fit in a
320 × 240 window, portrait screens and the zoomed map. Native Plash on
macOS was outside the Linux test environment.

## Quiet nights and close encounters in v1.18.0

The [firefly tests](../tests/fireflies.test.mjs) sample the same four
clear nights as the v1.17.1 check below. They count ambient lights only,
using a center pixel at 25% opacity or higher. Occasional groups have
their own smaller limits of three in the meadow and four near the pond.

| Clear night, Natural | v1.16.0 | v1.17.1 | v1.18.0 |
| --- | ---: | ---: | ---: |
| Mean lights in winter | 1.42 | 4.92 | 1.89 |
| Mean lights in spring or autumn | 5.69 | 8.75 | 3.31 |
| Mean lights in summer | 10.33 | 12.03 | 4.73 |
| Mean time above the threshold per glint | 3.19 s | 1.76 s | 7.26 s |
| Mean flight speed in map pixels per second | 4.49 | 4.49 | 1.66 |

The last two rows follow 30 individual lights for one minute at 30 frames
per second. The duration excludes incomplete glints at either end. In the
separate winter count, nine of 7,680 samples had no center above the
threshold, down from 1,370 in v1.16.0. No other season had an empty sample
in v1.18.0. Reduced motion, rain and dawn can make the lights fainter.

The [traffic sample](../tests/night-frequency.mjs) ran six Natural worlds
for 12 hours each with ordinary weather and no invitations. It counted
703 named scene starts, including 204 from the nine new routines. This
counts a routine with any eligible partner. The [gallery](SIGNATURE_BEHAVIORS.md#named-moments)
shows one example of each. Reproduce the sample with
`node tests/night-frequency.mjs . 12` after building.

| Scene | Starts in 72 simulated hours |
| --- | ---: |
| P-36 · Drifting cotton | 7 |
| P-37 · Following paw prints | 18 |
| P-38 · Bubbles | 87 |
| P-39 · Diamond dust | 1 |
| P-40 · Sharing warmth | 18 |
| P-41 · Pond moss | 57 |
| P-42 · A shared heart | 4 |
| P-43 · Leaf blanket | 2 |
| P-44 · Paired wakes | 10 |

The lake offers many opportunities to meet. Glaceon and Sewaddle need
the right companion nearby on dry ground, so either scene may be absent
for a long stretch. These are counts of starts in one sample. A visitor
leaving early can interrupt the scene.

All nine demos completed in Chromium at 1024 × 600 and in WebKit with
shiny visitors at a 320 CSS-pixel viewport. The [interaction tests](../tests/signatures.test.mjs)
also check taps, habitat boundaries, reduced motion and trail placement.
Both offline files opened with network requests blocked in both engines.
The [72-hour stability run](../tests/soak.mjs) completed separately for
Ultra Chill, Natural and Lively with 3,778, 8,701 and 14,536 visits.
Native Plash on macOS was outside the Linux test environment.

## Firefly brightness in v1.17.1

The table gives the mean number of ambient fireflies with a center pixel
at 25% opacity or higher. Each season used eight seeds, two minutes per
seed and eight samples per second at 22:30 in clear weather. The check used
the default ambient setting, normal motion and the background drawing pass
alone. It excludes passing groups and Pokémon.

| Season | v1.16.0 | v1.17.0 | v1.17.1 |
| --- | ---: | ---: | ---: |
| Winter | 1.42 | 11 | 4.92 |
| Spring and autumn | 5.69 | 19 | 8.75 |
| Summer | 10.33 | 28 | 12.03 |

At least two lights met the threshold in each of the 30,720 samples in
v1.17.1. Rain, twilight and reduced motion can make the lights sparser.
The [v1.17.1 pulse test](https://github.com/Alexmmarin94/pokemon-living-world/blob/v1.17.1/tests/showers.test.mjs)
checked that individual lights went completely dark, moved and brightened again at different times.

## Fireflies and night visits in v1.17.0

The [traffic sample](../tests/night-frequency.mjs) ran six Natural worlds
for four active hours each. Both versions used the same six seeds, the
default day cycle, automatic weather, no invitations and no staged scenes.
Run `node tests/night-frequency.mjs . 4` after building. To compare an older
revision, replace the dot with its checkout path. The earlier build was
v1.16.0 at `9b3c330`. The two simulations can diverge after any decision.

| What the viewer could see in 24 active hours | v1.16.0 | v1.17.0 |
| --- | ---: | ---: |
| Ordinary flights | 779 | 816 |
| Flights with a real tree stop | 225 (28.9%) | 321 (39.3%) |
| Mean time on a branch | 4.67 s | 7.25 s |
| All shared scenes reaching their first cue | 787 | 881 |
| Named P encounters reaching their first cue | 89 | 197 |
| Different named encounters | 13 | 21 |
| Illumise and Volbeat together in P-03 | 0 | 9 |

Flights count once per visitor. Hovering over flowers or water does not
count as perching. Named scenes exclude solo gestures, ordinary conversations,
failed approaches and the rest of the shared scenes. The original 31 scenes
accounted for 136 starts in the new build. The four additions contributed
6 spark exchanges, 11 scented leaves, 36 ripple exchanges and 8 pollen
visits. This gives one named scene per 7.3 minutes across the sample,
up from one per 16.2 minutes. The individual encounters have different
requirements and may be absent from a short visit.

The placement check runs separately. In 6,000 fresh Natural worlds per
version, Sentret began east of the lake in 52 of 305 appearances in
v1.16.0 (17.0%) and 27 of 313 in v1.17.0 (8.6%). Reloading a saved world
keeps the existing visitor in place.

A second check chooses Sentret for the first land slot in 1,200 empty
clearings with seeds 1 through 1,200. The eastern
bank accounted for 280 starts before and 102 after (23.3% and 8.5%).
This measures placement given a particular species. It does not estimate
how often Sentret visits. The [bank tests](../tests/showers.test.mjs)
also exercise both entrances, varied destinations and save restoration.

The [eight-hour Rest test](../tests/rest.test.mjs) recorded 666 brief
stirs, at most one at once. The longest lasted 7.125 seconds. The group
was asleep together for 87.1% of the session. A separate walk and swim
test checks for a yawn before movement and after the return. The rotation
test includes all eight overnight visitors across saved nights. A blocked
trail or a resident lighting the fire keeps the next guest's turn.

![Pikachu, Mareep and Lotad at the first yawn, during the outing, at the second yawn and asleep again](captures/seasons/waking.png)

The [gallery](SIGNATURE_BEHAVIORS.md#named-moments) uses prepared casts.
The recordings for P-03 and P-32 through P-35 come from the live renderer.
The waterline review compared 14 species in both palettes, including
Goldeen in profile, in turns and asleep. Eight species received individual
cuts. The swimmer’s wake stays at the waterline while the body bobs.

The [72-hour test](../tests/soak.mjs) completed for Ultra Chill, Natural
and Lively with 3,833, 8,775 and 14,601 visits respectively. Both Chromium
and WebKit passed the browser suite and opened both standalone files with
network requests blocked. The five gallery scenes completed in Chromium at
1024 × 600 and in WebKit with shiny visitors at a 320 CSS-pixel viewport.
Native Plash on macOS was outside the Linux test environment.

## Showers and the southern crossing in v1.16.0

The [day-long simulation](../tests/world.test.mjs) ran 691,200 steps
at 8 Hz with Natural settings, seed 20261201, the default 28.8-minute
day and automatic weather. There were no invitations or staged scenes.
The run included 325 crossings to the east and 260 to the west, about
one crossing every 2 minutes 28 seconds. During 42 showers the simulation
recorded 103 rain reactions and 908 puddle games in 23,748 seconds of wet
weather. That averages one two-jump game every 26 wet seconds across
the whole clearing. These are counts from one run. A given visitor may
never pass a puddle.

The [route and weather tests](../tests/showers.test.mjs) check all 186
walker and direction combinations, blocked landings, a mid-crossing
reload, a wader fresh out of the pond and Rest mode during a hop.
They check a manual shower and an automatic drizzle, a crowded exit,
21 amphibious species that splash and three Grass-type swimmers that
do not. The tests also measure drying over 60 seconds with a reload,
Ice probabilities across rarity tiers, night flowers, fireflies and
old Plash links.

The [feeding checks](../tests/feeding-browser.mjs) compared body and
berry pixels in 7,648 walking poses and at 3,184 bite points in both
Chromium and WebKit. Both browsers passed the [Rest mode menu checks](../tests/rest-browser.mjs)
and opened the two standalone HTML files with external requests blocked.
Native macOS Plash was outside the Linux test environment.

Each profile passed the [72-hour endurance run](../tests/soak.mjs).
All seven weather states appeared. Population, effects, visitor memories
and special visit spacing stayed within their limits.

| Profile | Seed | Visits | Distinct species | Meetings | Peak land / water / air |
| --- | ---: | ---: | ---: | ---: | --- |
| Ultra Chill | 4100 | 3,802 | 143 | 561 | 3 / 2 / 1 |
| Natural | 4101 | 8,729 | 143 | 1,693 | 5 / 3 / 2 |
| Lively | 4102 | 14,500 | 143 | 2,438 | 7 / 4 / 3 |

## Tap reactions and Slakoth in v1.15.1

The [reaction tests](../tests/tap-reactions.test.mjs) track a walk, a swim,
a flight, a shared route and a legendary visit across a five-tick pause.
They compare two identical orchard visits tick by tick, tapping Torchic in
one of them. The berry, bite timing and next action match. The [conversation
test](../tests/world.test.mjs) checks both participants' clocks.

The [sprite test](../tests/passing-browser.mjs) samples 28 points in each
Slakoth stride plus a wait and a stop, in eight directions and two palettes.
All 480 drawings reach the ground at the expected pixel. The [field note
checks](../tests/resident-card-browser.mjs) verify that each small mark
belongs to the visitor in the card and that both marks fit beside a
conversation at 3× zoom.

The three 72-hour runs without taps reproduced the visit and conversation
counts in the v1.15.0 table below. The standalone viewer and Plash HTML
also loaded in Chromium and WebKit with HTTP and HTTPS blocked.

## Greetings, shinies and campfires in v1.15.0

The [field note checks](../tests/resident-card-browser.mjs) exercise real
clicks and touches in Chromium and WebKit. They check a chat and its reply,
Magikarp, Wooper in the lake, Mew and three extraordinary visitors. A
paused frame stays paused. The shiny check samples 90 seconds of drawing
time. Glints repeat every 14–22 seconds in ordinary activity and every
36–44 seconds during Rest. The magnifier displays a nonempty frame without
changing the size or position of the card. At 3× viewer zoom on a 320 × 480
screen both partners' balloons stay visible. Chromium also checks native
page zoom at 2× and 3×. The [pose checks](../tests/passing-browser.mjs)
sample Pikachu's three sitting frames and Wurmple's resting frame in both
palettes.

The [bedtime tests](../tests/rest.test.mjs) cover an existing host, a new
Charmander, two occupied entrances, rain, waking mid-arrival and reloading.
A separate check ran seeds 1–1,400 with alternating clear and rainy weather.
Every fourth world used Natural and the others used Lively. Every third
world ran for 125 seconds before bedtime. In all 1,400 runs the fire lit
within 22 seconds. In 1,380 runs it was within 32 scene pixels of the
central site. The remaining 20 used a different reachable patch.

In the eight-hour Rest test with seed 5255, five sleepers took 590 turns
stirring. After 22 seconds to settle, the whole group slept together for
89.5% of the remaining time. The longest stir lasted 5.875 seconds. The
test recorded 156 yawns or stretches and 67 passing flights.

The [crossing checks](../tests/passing.test.mjs) use 125 ms steps. A wait
means a walker has a route but its gait has stopped. Intentional stops
to watch a legendary flyover are counted separately from route delays.
The [chase regression](../tests/shared-walk.test.mjs) puts Poochyena and
Spheal at the bend where both used to wait for the other to go first.

| Profile | Seed | Visits in 8 hours | Longest route wait | Visits in 72 hours | Conversations in 72 hours |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ultra Chill | 4100 | 414 | 1.125 s | 3,618 | 568 |
| Natural | 4101 | 950 | 1.125 s | 8,325 | 1,714 |
| Lively | 4102 | 1,569 | 1.75 s | 13,838 | 2,418 |

Across the three eight-hour runs there were no stops inside a faded trail
margin and no sampled pairs of visible ground or lake visitors closer than
eight pixels at their feet. Tails and ears can still brush. These are seeded
observations. To repeat the runs after building, use the commands below.

```sh
PASSING_SECONDS=28800 node --test tests/passing.test.mjs
node --expose-gc tests/soak.mjs 72
```

The browser suite opens both standalone HTML files with HTTP requests
blocked. A native macOS Plash session remains a separate manual check.

## Grounded poses and crossings in v1.14.1

The [browser check](../tests/passing-browser.mjs) samples all 53 idle ticks
in eight directions and a two-second yawn for both Pikachu palettes. It
also compares the actual sprite masks at 16 samples per second as Pikachu
walks past sleeping Eevee. The largest overlap in Chromium was one pixel.
Eevee stayed asleep in the same spot and Pikachu reached the original goal.

The [route tests](../tests/passing.test.mjs) cover head-on and perpendicular
meetings, swimmers, a blocked goal, arrivals and a faster follower leaving
through each trail opening. To repeat the longer check after a build, run
`PASSING_SECONDS=28800 node --test tests/passing.test.mjs`.

The table counts pairs whose ground positions were less than eight scene
pixels apart, sampled every 125 ms over eight hours per profile. A pair
that stays close for a second contributes eight samples. The check excludes
flyers and swimmers with depth above 0.75. Ears and tails can still touch.

| Profile | Seed | Close samples in v1.14.0 | Close samples in v1.14.1 |
| --- | ---: | ---: | ---: |
| Ultra Chill | 4100 | 3,668 | 0 |
| Natural | 4101 | 14,748 | 0 |
| Lively | 4102 | 38,927 | 0 |

Across these runs, 10,736 of the earlier samples involved a sleeper. The
new runs covered 2,902 visits and recorded no stalled trail crossings in
the faded margins. Different routes can change subsequent visits. A
separate test starts seven departures at two crowded openings and checks
that everyone reaches an exit within one minute.

The 72-hour Lively run with seed 4102 reached 13,823 visits and 2,453
meetings. A separate position check over the same run found no pairs
closer than eight pixels and no stops in the trail margins.

## Berry animations and quiet moments in v1.14.0

[Orchard tests](../tests/feeding.test.mjs) sent all 93 eligible species to
the second tree in both palettes. Every guest reached it and began an
ordinary 2.4-second meal. A separate [foraging test](../tests/cozy-neighbors.test.mjs)
checks that the longer scene clock cannot rewind a bite or spend a berry twice.

The [browser contact check](../tests/feeding-browser.mjs) collected the
original alpha masks of the body and the fruit 15 milliseconds before each
bite. Chromium and WebKit each passed 3,184 comparisons across all four
cultivars, two approach directions and both palettes. The check rejects a
visible gap or a scaled drawing. It cannot judge the expression or anatomy.
The [close-ups](../README.md#at-the-berry-trees) show three examples at 4×
viewer zoom with seed 5201, clear weather and autumn selected.

The [eight-hour rest test](../tests/rest.test.mjs) used seed 5255, the Natural
profile, automatic weather and four residents. After eight seconds to settle,
the group was fully asleep for 89.4% of the remaining time. There were 595
solo stirs totaling 3,038.875 seconds. The longest lasted 5.875 seconds.
The residents yawned or stretched during 116 of those stirs. All 68 passing flyers left
without landing. No two residents stirred together. Short trips stayed on
the original terrain, returned to the starting spot and left visit timers
unchanged. The tests also cover an interrupted gesture, waking up and
reloading a sleeping group.

In three one-hour daytime samples with clear skies at 13:00 in autumn,
seeds 5255, 5349 and 5201 produced 65, 56 and 60 quiet gestures respectively.
They occupied 125–145 seconds per hour across the whole group. Actual timing
depends on the visitors and the pauses available between other activities.

All three 72-hour activity profiles retained the visit and meeting counts
in the table below. The automated browser runs include the offline viewer
and wallpaper. The native macOS Plash application was not run in this check.

## Seasons and Rest mode in v1.13.0

The [bedtime tests](../tests/rest.test.mjs) follow four residents for eight
simulated hours with the Natural profile, automatic weather and seed 5255.
After the first eight seconds, the whole group slept together for 97.7% of
the remaining time. One resident stirred at a time, for at most 4.5 seconds.
The run recorded 180 stirs lasting 652.625 seconds in total and 70 passing
flights. No flyer landed. All four original residents kept their identities,
positions and remaining visit time through the run. Reloading the saved habitat
restored the same group. Counts vary with the seed and settings.

Other cases cover a reserved berry, an interrupted Gyarados request, a slow
trail arrival, rain, a fire near the southern opening, the clock crossing the
twelve-hour midpoint on wake, saved settings and a paired hop. The
[browser checks](../tests/rest-browser.mjs) exercise both menus, Plash links,
reloads, isolated previews and changes to the meadow palette. The
[README gallery](../README.md#four-seasons-in-the-clearing) uses seed 43 at
13:00 for the four landscapes and seed 5255 for the goodnight scene.

The ordinary 72-hour runs completed for each profile. Each recorded 143
species in the resident list, including Mew, and all seven weather states.
The seven extraordinary species use separate counters. Population and
effect limits held throughout.

| Profile | Seed | Visits | Meetings | Distinct completed behavior IDs |
| --- | --- | ---: | ---: | ---: |
| Calm | 4100 | 3,735 | 545 | 351 |
| Natural | 4101 | 8,506 | 1,824 | 361 |
| Lively | 4102 | 14,286 | 2,619 | 371 |

## Continuous trail crossings in v1.12.2

An invited Sentret could previously linger for 11 seconds in the north fade
while watching Articuno. The crossing test now checks movement through the
fade during a flyover and a legendary run. Both trail openings are reserved
for crossings, and the first ordinary walking row on either side fully
reveals the largest ground poses in both palettes. A saved arrival continues
from its recorded position. Older walkers saved in the fade resume inside
the clearing. The browser check opens the legendary runner preview and a
field note during the run. [Trail tests](../tests/resident-visits.test.mjs) ·
[Browser checks](../tests/resident-card-browser.mjs)

## Arrivals and farewells in v1.12.0

Ten one-hour Natural runs in clear daylight and at night produced 605 trail
arrivals and 22 grass arrivals. The trail arrivals used both openings, with
315 from the north and 290 from the south. The runs recorded 555 trail and
17 grass farewells. Swimmers that were on the bank returned to the water before
diving, and the engine checks the position and depth of visitors across reload.
[Route tests](../tests/resident-visits.test.mjs)

The animated capture shows the waterline, the shadow under it, a walker at
each trail opening, Joltik behind the grass, and a flight beyond the frame.
The 72-hour engine checks also passed in Calm, Natural, and Lively.
[Rendered examples](captures/pondside/arrivals-and-farewells.gif)

## Brief swimming turns in v1.11.0

All 43 ordinary lake swimmers were inspected at the waterline in their normal
and shiny palettes. The 36 selected swimmers use a quarter-second turn. The
film follows six examples through repeatable strokes in the lake renderer.
The engine tests exercise both headings and palettes, verify the brief change
of pace and sheet fallback, and check that short movements and interruptions
do not start a turn. [Watch the turns](captures/lake-polish/swimming-turns.gif) ·
[Engine tests](../tests/world.test.mjs)

Ten one-hour Natural runs in clear summer daylight and ten at night produced
335 and 318 turns across the lake, respectively. That is about one turn every
two minutes, with less than 0.3% of near-surface swimming time spent in the
turn pose in either set of runs.

## Directional swimming in v1.10.0

The comparison uses the game's lake renderer and existing sheets on the
same four short strokes. All six swimmers were checked moving in both
vertical directions in their normal and shiny palettes. The route checks
cover open water, the return to lateral glides, and sprite-sheet fallbacks.
[Animated comparison](captures/lake-polish/directional-swim.gif)

Ten one-hour Natural runs in clear daylight and ten at night showed vertical
poses for 15.0% and 13.7% of the reviewed species' time in motion while
swimming, respectively. All six appeared in at least one of the two sets.
The 72-hour run per activity profile also passed its capacity and special
visit checks. [Simulation checks](../tests/soak.mjs)

## Mobile settings and invitations in v1.9.2

The mobile fixture checks that the activity labels stay on one line as the
menu moves from three columns to one. It verifies the sprite and label bounds
for every visitor card, scrolls the full list and invites a Pokémon with
enlarged text in a short viewport. [Mobile menu browser checks](../tests/mobile-menu-browser.mjs)

## Field notes on zoomed screens in v1.9.1

On a 320 × 480 mobile viewport at 200% browser zoom, Torchic’s Spanish note
went from covering 90% of the width and 83% of the height to 59% and 46%.
The browser fixture checks the touch target, card size after browser and map
zoom, direct switching between residents, and scrolling a description while
its close button stays in place. [Field-note browser checks](../tests/resident-card-browser.mjs)

## Custom zoom in v1.9.0

At 1920 × 1080, a centered 105% view removed both side borders and cropped
27 pixels from the top and bottom. In Chromium, 300 one-point adjustments of
the Zoom slider from 100% to 400% landed at the same canvas coordinates as
opening the 400% center link directly. The measured difference was zero pixels
on both axes at 1920 × 1080 and 1366 × 768.

The zoom fixture exercises mouse-wheel zoom, two-finger pinch, dragging,
keyboard controls, reset and reopening a copied Plash URL. It also checks
that the browser handles pinch gestures in Whole scene and that both
standalone HTML files can zoom and reset with network access blocked.
[Custom zoom browser checks](../tests/custom-zoom-browser.mjs) · [Display controls](DISPLAY.md#custom-zoom)

With the compiled release, a desktop click through tall grass opened Eevee’s
field note. On a 390 × 844 touch viewport at 200% zoom, taps through grass and
reeds also opened its note. The fixture checks which resident is in front
when two overlap and verifies that empty grass, transparent gaps in a sprite
and a solid tree crown leave the card closed. In a separate Torchic pose,
204 of 204 body pixels could be selected through the grass, up from 119
before the change. The solid tree still blocked all 204.
[Grass and field-note browser checks](../tests/grass-picking-browser.mjs)

## Framed arrivals and field notes in v1.8.0

The default Whole scene view and the optional Adapt to screen view keep all
512 × 300 world pixels. The display checks measure the canvas, sample the
frame on each exposed side and verify that a paused scene stays paused during
rotation and resizing. [Current display checks](DISPLAY.md#verification)

In 353 sampled frames of Articuno and 144 of Suicune, every visible sprite
fit inside the map at an edge adjoining the woodland frame. The side-by-side
recording follows the same Suicune arrival at native size and in a 4:3 window.
[Watch the arrival](captures/framing/edge-arrival.gif)

The resident-card fixture selects pixels that change when a Pokémon is drawn
and uses them to tap the actual scene. It covers ordinary and extraordinary
visitors, switching between two visible residents, dismissal and tapping while
paused. The content checks match each language's entries to the 150-species
roster and check named companions against the encounter data.
[Browser fixture](../tests/resident-card-browser.mjs) · [Field-note coverage](../tests/field-notes.test.mjs)

The simulation ran for 72 hours per profile with seeds 4100–4102. Calm recorded
3,770 visits, Natural 8,689 and Lively 14,734. The population and effect counts
stayed within their limits on all three runs. [Simulation checks](../tests/soak.mjs)

## Adaptive framing in v1.7.0

The comparison shows one Natural world with seed 27 at 13:00 in clear weather,
paused after 75 seconds. Its 512 × 300 canvas stayed byte-identical across the
native, 16:9, 4:3, portrait and ultrawide viewports. Both river mouths retain
deep water between shallow banks as the stream continues past the map.
[v1.7.0 four-screen comparison](https://github.com/Alexmmarin94/pokemon-living-world/blob/v1.7.0/docs/captures/framing/screen-sizes.png) · [Current display checks](DISPLAY.md#verification)

The Fill gesture fixture checks drags, taps on residents, keyboard input,
preset selection, cropping after rotation, reload and a copied Plash URL in a
fresh browser profile. Chromium sends touch input through the browser's native
input protocol. In WebKit, Playwright provides the native touch start and tap,
and the test dispatches the intervening movement. A physical iPhone and the
native Plash app were outside these checks. [Gesture fixture](../tests/fill-pan-browser.mjs)

## Shared actions and the pondside grove in v1.6.1

The Natural comparison counts an exchange between two visible residents
or sustained joint movement. It measures ordinary conversations separately.
The grove tests cover two local visitors picking real branches, eating the
fruit and restoring older saves after the map change.
[Frequency and examples](JOINT_ACTIONS.md) · [Harvest checks](../tests/orchard-offer.test.mjs)

All 107 JavaScript tests and four Python tool tests passed for this release.
Chromium and WebKit exercised the viewer, wallpaper, settings and offline
builds. In 72 active hours per profile, the two pondside trees completed
277 and 240 harvests in Ultra Chill, 451 and 430 in Natural, and 533 and
508 in Lively. [Browser checks](../tests/browser.mjs) · [Endurance checks](../tests/soak.mjs)

In the seven-resident Chromium drawing fixture, the largest p95 across daytime,
night and rain was 2.3 ms on v1.6.0 and 3.1 ms on v1.6.1 when run on its own.
A run alongside other browser jobs reached 8.5 ms. These timings describe the
headless test machine. Native Plash, display power use and a physical 7-inch
monitor were outside this test. [Performance fixture](../tests/meadow-performance.mjs)

## Neighbors and screens in v1.6.0

[Natural frequency and recurrence](LIVING_MEADOW_VALIDATION.md) · [Unedited sessions and blind glances](MEADOW_GALLERY.md) · [Screen and control tests](DISPLAY.md) · [Build, offline and endurance checks](RELEASE_CHECKS.md)

## Signature behaviors: v1.5.0

A 96-hour seeded sample used the normal simulation with no invitations or
fixture casts. It covered three Calm seeds, six Natural seeds and three Lively
seeds for eight active hours each. Medians in the table are medians across the
per-seed results. A shared scene was counted when its actors finished
approaching and began the interaction.

| Profile | Hours | Signature routines per hour | Median gap | Shared scenes per hour | Median gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Calm | 24 | 29.2 | 1 min 55 sec | 4.5 | 11 min 5 sec |
| Natural | 48 | 71.6 | 50 sec | 16.4 | 3 min 32 sec |
| Lively | 24 | 109.9 | 32 sec | 27.5 | 2 min 15 sec |

In Natural, the median per-seed 90th percentile for the gap between signatures
was 69 seconds. For shared scenes it was 5 minutes 19 seconds. The 785 shared
scenes used 48 different scene IDs. The two most common accounted for 22% of
starts. Before this update, the two most common authored pair IDs accounted
for 42% of those pairs across the same Natural seeds. Ordinary conversations
are counted separately. The older build also had regular coarse behavior
markers, so its counts and the new signature-phase completions measure
different things.

Context matters in practice. For Applin, the Natural sample saw about 17 minutes
with a visible, available lead and ten completed apple reveals. A valid,
nearby Noibat pairing was absent from those sampled seconds. Piplup had about
50 lead-opportunity minutes, three minutes with a named partner close by,
38 completed moments and two starts with that partner. Opportunities are
sampled once per second as a context check. Route and slot validation can
narrow them further. Thirty of the 31 named moments appeared in the Natural
sample, and all 31 appeared across the three profiles. Espeon’s wet-weather
moment was absent in the Natural sample. Every named moment was exercised in
a separate fixture.

The 72-hour-per-profile soak checks population ceilings, weather, event and
trail limits, shed objects and rare visit clocks. The four trees each
completed independent harvests. The JavaScript and Python suites cover
the legacy orchard migration, wet channel path recovery, optional sprite
dimensions, campfire hosts and cleanup, normal/shiny palettes, and offline
and wallpaper modes. Browser coverage includes special arrivals and trail
pixels in Chromium and WebKit. A native Plash install and a physical
7-inch display remain on-device checks.

```bash
node tests/signature-frequency.mjs
node --expose-gc tests/soak.mjs 72
node tests/signature-captures.mjs /tmp/signature-captures chromium
```

[Scene recordings and resident demos](SIGNATURE_BEHAVIORS.md)

## Lake stones and legendary trails: v1.4.1

The scenery geometry hash still matches the approved map. The water mask
excludes the stone silhouettes, keeps water in the former cutout corners and
retains the original depth beside each stone. The 60 JavaScript tests and four
Python tests pass.

The browser suite compares each legend's finished canvas with and without its
trail at an identical simulation step. It checks that all six wakes leave
visible pixels of the intended hue after the atmosphere and lighting passes.
See the [new trail examples](COZY_CLEARING.md#legendary-trails). The README's
captures were taken at 1024 × 600 from the updated renderer.

## The Cozy Clearing: v1.4.0

The final static and standalone builds pass all 60 JavaScript tests and four
Python tests. Browser checks cover Chromium and WebKit, including the browser
and wallpaper entry points, visible controls, and both standalone files with
network blocked. The separate WebKit gallery check decoded all 902 declared
sprite sheets and rendered the 21 event and companion previews, the three new
bird species in both directions and palettes, and the original meadow residents
under matched scenery settings. The standalone viewer grew from about 4.94 MiB
to 10.61 MiB. The native Plash app and a physical 7-inch display were not
available for this verification.

Simulation cases cover the 82 partner configurations, completion and release
of the 15 companion demos, all six event types, berry reservation and reload,
bird route margins, watch pauses and recovery, timers, solar migration and
asset compatibility. Shiny selection remains independent at 1/2048 and only
takes place when an individual is created. The approved Magikarp PNG hashes and
navigation geometry match the previous release.

Each profile ran for 72 simulated hours at the production step size. It kept the
original lane caps and reached all 142 ordinary species plus Mew. All seven
extraordinary species appeared across the runs. Special visits waited their
turn and kept their minimum intervals.

| Profile | Visits including Mew | Gyarados | Runners | Sky trio | Peak effect count | GC heap first / last / max (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Calm | 4072 | 36 | 6 | 6 | 5 | 6.78 / 7.48 / 7.50 |
| Natural | 10115 | 35 | 6 | 6 | 9 | 7.60 / 7.71 / 7.75 |
| Lively | 16151 | 35 | 6 | 6 | 12 | 7.78 / 7.77 / 7.86 |

The [raw soak output](captures/cozy/soak.jsonl) records the seeds, special IDs and
completion counts. Heap measurements are from the Node simulation after GC.

### Identical-scene render comparisons

[Raw measurements](captures/cozy/measurements.json) record 300 draw-only calls
after warm-up at 1024 × 600 in WebKit. Each before/after pair uses the same four
residents at identical coordinates, with matching time, weather and season.
These timings use the browser's millisecond timer and exclude presentation
and image loading. They do not measure display FPS, battery use or native Plash
memory.

| Scenario | Baseline P95 (ms) | Updated P95 (ms) |
| --- | ---: | ---: |
| Day | 2 | 3 |
| Dusk | 3 | 4 |
| Night | 1 | 3 |
| Rain | 2 | 5 |
| Spring | 2 | 2 |
| Autumn | 1 | 3 |
| Winter | 3 | 3 |

### Contextual ecology sample

The [six-seed test](../tests/cozy-ecology.mjs) compares the same roster with and
without optional species weights and visit length bonuses, holding Natural
population caps, weather and time fixed. The following counts are sampled once
per simulated second over four hours per seed in each condition. The species
sets are identified in the [raw counts](captures/cozy/ecology.json). Effects
vary by species and seed, especially for infrequent visitors. The results
measure these fixtures rather than a guarantee of how often any individual
will visit.

| Context | Arrivals control / enabled | Visible individual-seconds control / enabled |
| --- | --- | --- |
| Clear night | 174 / 234 | 21,235 / 22,248 |
| Wet dusk | 140 / 149 | 23,868 / 31,701 |
| Winter daylight | 47 / 49 | 7,859 / 9,718 |

To recreate the gallery, run the browser capture script in the built checkout.
It accepts a worktree containing the older built release as a baseline.

```sh
node tests/cozy-captures.mjs /tmp/cozy-before /path/to/v1.3.0 baseline
node tests/cozy-captures.mjs /tmp/cozy-after
python3 scripts/cozy_gallery.py /tmp/cozy-before /tmp/cozy-after
```

## Coordinated special arrivals: v1.3.0

All 52 JavaScript tests and four Python tests pass. New scenarios verify real
movement to distinct off-road slots, clearance before entry, surprise warnings,
fish retreat and submerge fallback, amphibian dry exits, release of the original
residents, one waiting request, duplicate invitations, reloads and cancellation.
A separate 72-case matrix covers natural and invited visits across three
profiles, twelve seeds and both kinds of special visitor. Shiny draws happen
only when the extraordinary actor is created; invitations preserve natural clocks.

WebKit passes the full suite, including actual Entei and Gyarados menu clicks,
new invitation feedback, warning/retreat captures, both legendary directions and
palettes, Gyarados stages, offline builds and responsive controls. Captures wait
for all referenced sprite sheets to load. Chromium runs the same suite in CI.
Native Plash and physical display checks remain on-device.

The final 72-hour simulation per profile keeps ordinary population limits,
scene exclusion and natural intervals intact:

| Profile | Visits | Gyarados | Running legends | Peak effects | GC heap first / last / max (MiB) |
| --- | ---: | ---: | ---: | ---: | --- |
| Calm | 3733 | 36 | 6 | 6 | 5.86 / 6.19 / 6.23 |
| Natural | 9582 | 35 | 6 | 7 | 6.30 / 6.33 / 6.41 |
| Lively | 15619 | 35 | 6 | 12 | 6.39 / 6.40 / 6.46 |

Each profile sees all 61 original species and seven weather states. All four
extraordinary species appear across the three runs. These are deterministic
simulation checks, not measurements of browser memory or native Plash power use.
See the [arrival screenshots and behavior](EXPANSION.md#gyarados-and-the-running-legends).

## Magikarp and special-visit fixes: v1.2.1

The supplied normal/shiny swimming PNGs are byte-identical to their uploaded
counterparts. The existing pixel test verifies mirrored east/west poses, an
unchanging body/head and three distinct tail poses in both palettes. New tests
check the optional per-sheet immersion bound, westward Gyarados orientation,
nearby meadow reactions at emergence and roar, and discoverability/invitation
of each running legend. The reattached visual brief has the same SHA-256 as the
original brief used for v1.2.0; it introduces no additional visual requests.

All 46 JavaScript tests and four Python tests passed. WebKit exercised the
invitation filter, all special palettes and directions, both offline builds,
and the new Magikarp sheets swimming, leaping and diving in both directions.
Real 1024 × 600 captures were reviewed for anatomy, waterline, orientation,
legible surprise bubbles and the five-item Special visits filter. Chromium runs
the same suite in CI. Native Plash and physical display checks remain on-device.

The 72-hour-per-profile run passed with ordinary population limits intact,
no overlapping special visits, bounded effects and stable simulation memory:

| Profile | Visits | Gyarados | Running legends | Peak effects | GC heap first / last / max (MiB) |
| --- | ---: | ---: | ---: | ---: | --- |
| Calm | 3739 | 36 | 6 | 5 | 5.80 / 6.06 / 6.11 |
| Natural | 9577 | 35 | 6 | 6 | 6.16 / 6.23 / 6.28 |
| Lively | 15187 | 35 | 6 | 6 | 6.28 / 6.33 / 6.41 |

See the [current screenshots](EXPANSION.md#updated-art-and-invitations) and
[Magikarp input hashes](third-party/magikarp-swim.json). Existing timers, shiny
probability, navigation and ordinary movement rules remain unchanged. The wider
reaction range intentionally changes what nearby residents do during Gyarados.

## Landscape and extraordinary visits: v1.2.0

Node.js 24 installation, TypeScript/static/offline builds, all 43 JavaScript
tests, all four Python tests, and the complete WebKit browser suite passed.
New checks cover the unchanged navigation geometry and support points, clipped
water mask, solar direction, persistent wetness, real-day seasons, legacy saves,
all 65 shiny variants, independent shiny draws, special clocks, disabled events,
manual invitations, blocked routes, both crossing directions, and native pixels.

Browser checks render Gyarados at emergence, roar and descent in both palettes;
all three legends in both directions and palettes; and the five previously
missing shiny variants. They also exercise the real demo entry points and verify
that demos do not overwrite ordinary saved progress. The previous controls,
responsive corner gear, and offline HTML checks remain enabled. Screenshots
were visually inspected for anatomy, size, waterline, layering and legibility.
Chromium runs the full browser suite in GitHub Actions.

The 72-hour simulation was repeated for each profile after the final engine
changes. Ordinary population limits, one exceptional actor, effect bounds, safe
scene exclusion, and minimum natural intervals held for these seeds. All 61
original species and all seven weather states appeared. Across the three runs,
all four new species also appeared; one particular seed need not select every
legend among its six opportunities.

| Profile | Seed | Ordinary/Mew visits | Conversations | Mew | Gyarados | Running legends | Peak effects | GC heap first / last / max (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calm | 4100 | 3710 | 372 | 2 | 36 | 6 | 4 | 5.80 / 6.04 / 6.12 |
| Natural | 4101 | 9493 | 1594 | 1 | 35 | 6 | 7 | 6.14 / 6.25 / 6.30 |
| Lively | 4102 | 15631 | 2668 | 1 | 35 | 6 | 6 | 6.28 / 6.34 / 6.39 |

### Rendering measurements

`tests/visual.mjs` measures 300 draw-only calls after 30 warm-up calls per scene,
at logical 512 × 300 with a 1024 × 600 WebKit viewport. Seed 5200, initial time,
weather, simulation steps and actor states are fixed. All ten before/after
comparisons retain identical actor IDs, positions and states. See the
[raw results](captures/expansion/measurements.json) and
[populated comparison gallery](EXPANSION.md#visual-comparisons).

| Scene | Median (ms) | P95 (ms) |
| --- | ---: | ---: |
| Day | 2 | 2 |
| Dusk | 1 | 2 |
| Night | 1 | 1 |
| Rain | 1 | 2 |
| Damp dawn | 1 | 2 |
| Mist | 1 | 1 |
| After rain | 1 | 2 |
| Spring / Autumn / Winter | 1 | 1 |

The measured draw P95 remains below the 8 ms target. Timer resolution is about
1 ms; these numbers exclude simulation, image decoding, compositing, presentation
and power use. WebKit does not expose `performance.memory` here, so no browser
heap claim is made. The table above measures the Node simulation heap after GC;
render caches and effect counts are bounded separately. Clock tests verify the
same simulation progress at configured 15, 30 and 60 FPS. Sustained display FPS,
battery consumption and native Plash memory still need measurement on the target
Mac; draw-only timings are not substitutes for those measurements.

The complete separate B/I/E behavior catalog and the proposed Magikarp replacement
are pending and are not covered by this release's completion claims.

## Settings corner fix: v1.1.1

The build, all 32 JavaScript tests, four Python tests, and the complete WebKit
browser suite passed. The browser suite now checks the gear inside the visible
map in both viewer and wallpaper mode at 1024 × 600, 1920 × 1080, 3440 × 1440,
390 × 844, 320 × 240, and 1000 × 590, with device pixel ratios of 1 and 2.
It also checks resizing after loading, corner hover, keyboard focus and Enter,
the A shortcut, and touch visibility and tapping. The existing offline HTML
and saved-profile checks still pass. Chromium runs the same suite in CI.

The map's centering and pixel scaling remain unchanged. The control is positioned
inside a wrapper limited to the visible scene, so slight edge crops cannot hide
it outside the viewport. No simulation, sprites, or persistence changes are included.

## English release: v1.1.0

The interface, documentation, asset credits, HTML language declaration, and
browser-test labels are now English. The simulation logic, sprite images,
landscape images, settings keys, and persistence format are unchanged.
The original `v1.0.0` tag remains available.

The README leads with the existing populated daylight and conversation captures,
which were visually reviewed. It also retains empty night and rain views.
Screenshots are real renders of the same world, not mockups.

Run the current checks with Node.js 24 and Python 3:

```sh
npm ci
npm run build
npm test
python3 tests/tools_test.py
npx playwright install chromium
npm run test:browser -- chromium
```

At v1.1.0, the JavaScript suite had 32 tests and the Python suite had four. Browser checks
cover local HTTP, canvas animation, settings, profile persistence, visitor search,
wallpaper mode, and both standalone HTML files with HTTP requests blocked.
Current remote results are recorded in
[GitHub Actions](https://github.com/Alexmmarin94/pokemon-living-world/actions).
CI also checks that regenerated outputs match their committed copies.

The hosted application uses the same static build. See [HOSTING.md](HOSTING.md)
for its URL and source. Plash itself and a physical 7-inch display require an
on-device check; browser testing does not establish their behavior.

## Original release checks: v1.0.0

During repository preparation, 580 source, asset, and runtime output files were
compared with the approved package and were byte-identical. TypeScript 6.0.3
reproduced its builds. A clean checkout passed all 32 JavaScript and four Python
tests, and the 72-hour-per-profile simulation reproduced the results below.

Chromium checked HTTP rendering and controls at 1024 × 600. WebKit 26.5 checked
both local HTML files with network requests blocked. GitHub Actions also passed
the complete Chromium suite. The managed Cloud Chromium blocked `file://` by
policy; that policy was not changed.

The following hashes identify the original files at `v1.0.0`, **not** the
translated v1.1.0 outputs:

```text
df533a99f56713f9f805124972e8164fbcd2f70d4d12d3866b9c63ce869834a1  Pokemon-Living-World.html
508c00424ce0ce6c31bf912d1922397d5468017718b568160fcca8ee665e3b1b  plash/index.html
```

## Long-running simulation

For engine changes, run:

```sh
node --expose-gc tests/soak.mjs 72
```

The approved simulation advanced 72 hours per profile with a 36-minute day and
automatic weather. Population limits held, and all 61 species and seven weather
states appeared for each tested seed. These are three specific seeded runs.

| Profile | Seed | Visits | Conversations | Mew visits | Weather changes | Berries eaten |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Calm | 4100 | 3726 | 390 | 2 | 785 | 1272 |
| Natural | 4101 | 9475 | 1578 | 1 | 802 | 2313 |
| Lively | 4102 | 15744 | 2689 | 1 | 768 | 2727 |

The Natural profile's two trees completed 338 and 433 harvests. Persistence tests
cover a partially eaten crop and migration from the earlier three-bush state.

## Earlier measurements supplied with the approved package

These results are retained as historical measurements, not new performance claims.
Across 60 one-hour sessions per profile (seeds 1–60, automatic weather, no manual
invitations), the reported conversation rates were:

| Profile | Conversations in 60 hours | Mean interval | Time conversing |
| --- | ---: | ---: | ---: |
| Calm | 324 | 11 min 7 s | 1.5% |
| Natural | 1361 | 2 min 39 s | 6.5% |
| Lively | 2257 | 1 min 36 s | 10.7% |

Conversations last 9–11.5 seconds. The supplied record also reports a render-only
median of 1.5 ms and 95th percentile of 2.4 ms across 300 draws at 512 × 300 with
pixel readback. This excludes simulation, presentation, and initial image decoding.
Power usage and sustained FPS in Plash have not been measured.

## On-device check

Use the public wallpaper URL in the [README](../README.md). Check display filling,
100% zoom, water animation, Browsing Mode controls, and recovery after sleep.
For less activity and drawing work, try Calm at 15 FPS. Confirm the local website
picker separately if you choose that optional offline method.
