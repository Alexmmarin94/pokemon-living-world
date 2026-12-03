# Validation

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
