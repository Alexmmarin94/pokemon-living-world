# Display and controls

The clearing always measures 512 × 300 world pixels. A 7-inch, 1024 × 600 landscape display shows the entire world at exactly twice its logical size at DPR 1. The clock, species, paths and routines are shared by every framing.

## Choose a view

Open the gear on the map or press **A**. In Plash, enable **Browsing Mode** in its menu to interact with the wallpaper. Select **Quick settings → View → Framing**.

| Framing | What you see |
| --- | --- |
| **Auto · Whole scene** (default) | The largest complete, centered map that fits. The orchard, lake, dock and routes stay visible. A shaded forest surrounds the clearing wherever the screen extends beyond it. |
| **Fill · Crop edges** | The map covers the screen. Choose **Center**, **Meadow** or **Lake** to focus the crop. When less than half the width or height fits, the selector shows the visible percentage. Select Auto to see every entrance again. |
| **Integer pixels** | The largest whole-number physical scale that fits. This keeps texel edges regular. On screens smaller than the world at 1×, the entire scene shrinks proportionally. |

The frame uses cached foliage from the scenery atlas. Its shadows follow the light and weather. It has no inhabitants or hit targets. Pokémon still arrive and depart at the same map boundaries.

Use **Copy Plash URL** in quick settings to take your view, anchor, seed and activity settings to another monitor or browser. The browser address works directly in Plash's **Add Website** field. If copying is unavailable, the panel selects the URL for manual copying. In the standalone file, Quick settings creates a link to the public world. To run fully offline, choose the supplied local website folder in Plash.

### URL options and migration

| Option | Accepted values | Default |
| --- | --- | --- |
| `view` | `auto`, `fill`, `integer` | `auto` |
| `anchor` | `center`, `meadow`, `lake` | `center`. Applies to Fill only. |
| `shortcuts` | `0`, `1` | `1` |
| `controls` | `0` hides the gear and quick panel | Enabled |

Framing, anchor and keyboard shortcuts use their valid URL value first, then their saved preference, then the default. The URL-only controls switch is enabled unless the link includes `controls=0`. Old links and profiles continue to work. Framing does not change habitat storage. A fixed lake crop can be opened directly. [Open lake-focused wallpaper mode](https://pokemon-living-world.smokypanel7.chatgpt.site/?wallpaper=1&view=fill&anchor=lake)

### Pause, touch and keyboard

**Pause** freezes the world and its clock. You can close the panel, rotate the screen or change framing while keeping the paused image. Use **Resume** to continue from that moment. A fresh launch starts moving. Frame rate affects drawing independently of the activity profile.

The gear stays inside the visible map, even in a tight crop. At rest, an 18 × 18 pixel gear with a pale rim sits over the trees. The button background appears on hover or keyboard focus. Its 44 × 44 target stays available for a click or a single tap. [Day and night comparison over the canopy](captures/display/corner-gear.png)

Disable **Keyboard shortcuts** to turn off the letter keys. Search fields accept ordinary typing. **Escape** closes the current dialog. Closing More settings returns to the quick panel. The picker scrolls within the available space when a mobile keyboard opens.

The system's **Reduce Motion** preference lowers atmospheric particle density and the intensity of small sparkle effects. The world still runs and retains ordinary social behavior. Use Pause for a still picture.

## Geometry and verification

For a host of width W and height H in CSS pixels, Auto uses `min(W/512, H/300)` and Fill uses `max(W/512, H/300)`. Integer uses `floor(Auto × DPR) / DPR` whenever at least one physical pixel is available per texel. Both axes use the same scale. The displayed map origin rounds to a physical pixel. At fractional scale or zoom, neighboring texels can occupy different numbers of display pixels.

| CSS viewport | Auto map size (CSS pixels) | Visible result |
| --- | --- | --- |
| 1024 × 600, DPR 1 or 2 | 1024 × 600 | Edge to edge. Physical 2× and 4×. |
| 512 × 300, DPR 2 | 512 × 300 | Edge to edge at a physical 1024 × 600. |
| 1366 × 768 | 1310.72 × 768 | Narrow side margins. |
| 1920 × 1080 | 1843.20 × 1080 | Fill instead displays 1920 × 1125 and crops 45 pixels vertically. |
| 1280 × 800 | 1280 × 750 | Shallow top and bottom margins. |
| 1024 × 768 | 1024 × 600 | Shaded top and bottom frame. |
| 3440 × 1440 | 2457.60 × 1440 | Wide side margins. |
| 390 × 844 | 390 × 228.52 | Canopy above the scene and undergrowth below. |
| 844 × 390 | 665.60 × 390 | Short landscape layout. |
| 320 × 568 | 320 × 187.50 | Whole-scene map with an independently scrollable panel. |

The screen suite measures DOM geometry in Chromium and WebKit. It exercises 102 layout combinations per engine, pointer hits on Wooper, ignored margin taps, 320-pixel reflow at 200% text size, keyboard focus, a resized iframe, and rotation during a paused Piplup and Plusle scene. The Chromium run also changes DPR in place and applies 125% and 200% visual zoom. The standalone viewer and the local Plash HTML are exercised with HTTP requests blocked. These checks cover browser engines on Linux. Native macOS Plash, a hardware monitor change, and a physical mobile keyboard require device testing.

Across 29 measured resizes after warm-up, the 95th percentile for repainting the forest was **1.8 ms in Chromium** and **1.0 ms in WebKit**. On the release verification run with other audits running, the repaint p95 was **8 ms** in both engines. Reusing the cached frame took under 0.004 ms per call at the 95th percentile in both engines. These timings measure CPU-side canvas submissions on the test host. The normal-text and field samples ranged from 3.54:1 for a control border to 7.62:1 for text. [Display measurements, contrast and crossing endpoints](captures/display/verification.json)

In the same-frame comparison, Piplup and Plusle remain beside the dock as the camera rotates. At 1366 × 768 the old desktop frame surrounded the map on all four sides. Auto fills the available height and preserves the orchard and both river mouths. The portrait map sits between overlapping canopies and a lower fern bank. At night the silhouettes shift toward blue and the dock lamp remains visible. In the mobile capture, a lake-focused Fill view exposes 27% of the map width; the picker keeps its close and search controls available at 200% text size.

![The same paused scene on a landscape and portrait display](captures/display/same-world.png)

[Desktop framing before and after](captures/display/desktop-before-after.png) · [Dawn, noon and night in WebKit](captures/display/webkit-forest-light.png) · [Framing and touch controls](captures/display/mobile-controls.png) · [Altaria in portrait](captures/display/altaria-portrait.mp4) · [Articuno on an ultrawide display](captures/display/articuno-ultrawide.mp4)

To repeat the screen audit after building, use the commands below. Playwright needs both browser engines. The motion captures also use FFmpeg. Pass an optional third argument after the output directory with the path to the v1.5.0 standalone viewer to include the historical comparison.

```sh
npm run build
node --test tests/display.test.mjs
node tests/display-browser.mjs chromium /tmp/clearing-display-chromium
node tests/display-browser.mjs webkit /tmp/clearing-display-webkit
```
