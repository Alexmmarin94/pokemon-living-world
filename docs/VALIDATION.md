# Validation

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

The JavaScript suite has 32 tests and the Python suite has four. Browser checks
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
