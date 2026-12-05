# Release checks for v1.6.0

The deployed world, portable viewer and Plash HTML are built from the same
source modules. The tagged GitHub revision identifies the release. The Site's
publishing checkout records the full Git SHA in its SOURCE.json.
[Tagged source](https://github.com/Alexmmarin94/pokemon-living-world/tree/v1.6.0) ·
[Hosting procedure](HOSTING.md)

## Measuring render and simulation costs

The performance fixture uses seven identical residents, weather animation on,
the full 1024 × 600 frame, DPR 1 and Chromium in the same Linux environment.
For each condition it warms 30 frames and measures 100 frames on each of
three runs. Draw time covers the renderer call. The frame interval includes
headless browser scheduling. Simulation timing separately measures one active
hour of ordinary world ticks per run (three measured after warm-up).
These measurements do not measure display power or native macOS frame pacing.

| Scene | v1.5.0 draw p95 (ms, three runs) | v1.6.0 draw p95 (ms, three runs) | p95 frame interval, median run (ms, before → after) | One simulated hour, median wall time (ms, before → after) |
| --- | --- | --- | --- | --- |
| 13:00 clear | 1.8 / 1.7 / 1.4 | 2.2 / 2.3 / 1.6 | 16.9 → 16.8 | 155.6 → 202.1 |
| 22:00 clear | 1.6 / 1.5 / 1.2 | 3.2 / 3.2 / 4.5 | 18.8 → 19.3 | 166.7 → 218.1 |
| 13:00 rain | 1.5 / 1.4 / 1.4 | 3.4 / 2.5 / 3.2 | 16.8 → 17.7 | 179.5 → 214.2 |

The reference draw budget is 8 ms per frame. The interval column also includes the
browser waiting for the next desktop refresh. Rerun with
`node tests/meadow-performance.mjs /path/to/checkout` for each built checkout.
[Resize measurements, contrast and screen matrix](DISPLAY.md)

## Endurance and compatibility

Node 24.22.3 ran the release unit suite (97 passing) and all four Python tools
tests. Each activity profile ran for 72 active hours. A sample each second
checked ordinary occupancy, visit intervals and bounded resources. All profiles
stayed within two meadow traces, two active witnesses, 28 remembered individuals
and three acquaintances per individual.
[Soak test](../tests/soak.mjs) · [Storage migration and identity tests](../tests/neighborhood.test.mjs)

| Profile | Visits | Gyarados | Runners | Legendary birds | Node heap after 1 h / 72 h / peak (MiB) |
| --- | ---: | ---: | ---: | ---: | --- |
| ultra-chill | 3757 | 36 | 6 | 6 | 8.08 / 9.34 / 9.46 |
| natural | 8820 | 35 | 6 | 6 | 9.57 / 9.73 / 9.89 |
| lively | 14780 | 35 | 6 | 6 | 9.83 / 10.01 / 10.13 |

The original frequency script completed all 12 eight-hour trials. The extended
audit repeats the original seed matrix plus two reserved seeds for each profile.
[Natural session results](LIVING_MEADOW_VALIDATION.md)

| Target | Check |
| --- | --- |
| Hosted entry in dist | Chromium and WebKit load the production viewer and wallpaper routes, open settings and exercise manual invites. |
| Pokemon-Living-World.html | A file URL loads the self-contained viewer with HTTP requests blocked. |
| plash/index.html | The local file starts directly in wallpaper mode with embedded artwork. Its quick panel, framing and copied URL are exercised offline. |
| Native Plash and physical 7-inch display | Native macOS window behavior, power use and display hardware require an on-device check. |

```sh
npm ci
npm run build
npm test
python3 tests/tools_test.py
node tests/browser.mjs chromium
node tests/browser.mjs webkit
node tests/signature-frequency.mjs . 8
node --expose-gc tests/soak.mjs 72
node tests/display-browser.mjs chromium /tmp/clearing-display-chromium
node tests/display-browser.mjs webkit /tmp/clearing-display-webkit
```
