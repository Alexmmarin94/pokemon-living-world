# Display and controls

The clearing measures 512 × 300 world pixels. A 7-inch, 1024 × 600 display at
DPR 1 shows each pixel as an exact 2 × 2 square. All views preserve the
proportions of the Pokémon, the dock and the map. The same residents carry on
when you change views or turn your phone.

## Choose a view

Open the gear on the map or press **A**, then go to **Quick settings → View →
Framing**. In Plash, enable **Browsing Mode** in the menu bar first.

| Framing | When to use it |
| --- | --- |
| **Auto · Adapt to screen** (default) | On a similar landscape screen, trimming a little outer scenery lets the map reach the edges. As the screen shape changes further, the crop eases away. Portrait, 4:3 and ultrawide displays show the full map with forest around it. |
| **Whole scene · Fit** | Keep the orchard, both stream openings and every entrance in view. The complete map is centered at the largest size that fits. |
| **Fill · Drag to explore** | Cover the whole screen. Choose **Center**, **Meadow** or **Lake** in **Focus**, or drag the scene into place. A narrow portrait crop gives a close view of individual Pokémon. |
| **Integer pixels** | Display each world pixel as an equal, whole number of physical pixels. If even 1× is too large, the whole map shrinks proportionally. |

### Move and save a Fill view

1. Select **Fill** and close Quick settings. Drag the map with the primary
   mouse button or one finger. The scenery follows your hand until the map edge
   reaches the screen. A short tap still gets a Pokémon's attention.
2. With a keyboard, use **Tab** to focus the map, then the **arrow keys** to move
   the view. Panning also works while paused. At the original aspect ratio the
   whole map is already visible.
3. Reopen the gear. **Focus** shows **Custom position** after a drag. Choose
   **Center**, **Meadow** or **Lake** at any time to return to a named position.
4. The regular viewer remembers your view on that device. To use it as wallpaper,
   select **Copy Plash URL** and paste the link in Plash's **Add Website…** field.
   If your Plash website already has an explicit view or focus in its URL, replace
   it with the copied link to keep your new framing on reload.

If clipboard access is unavailable, the panel selects the URL for manual
copying. The standalone file makes a link to the public world. For offline use,
open the bundled Plash version locally. [Plash and offline setup](../README.md#use-it-in-plash--no-download-or-local-server)

### Show the same position in a link

| Option | Values | Effect |
| --- | --- | --- |
| `view` | `auto`, `fit`, `fill`, `integer` | Defaults to Auto for a new viewer. |
| `anchor` | `center`, `meadow`, `lake` | The named Fill focus. Center is the default. |
| `pan` | Two numbers separated by a comma, such as `0.8,0.5` | Custom Fill position. On an axis with cropping, 0 shows the left or top edge, 1 the right or bottom edge. |
| `shortcuts` | `0`, `1` | Letter shortcuts are enabled by default. |
| `controls` | `0` | Hide the gear and quick panel for this URL. |

A valid URL option takes precedence over a saved preference. A named anchor
in the link selects that preset. If the link includes a custom position as well,
the custom position takes priority in Fill. Old links using `view=auto` use the
new adaptive framing. Use `view=fit` for the previous full-map behavior.
[Open Auto](https://pokemon-living-world.smokypanel7.chatgpt.site/?view=auto) ·
[Open a lake-focused Fill view](https://pokemon-living-world.smokypanel7.chatgpt.site/?view=fill&anchor=lake) ·
[Open the whole scene](https://pokemon-living-world.smokypanel7.chatgpt.site/?view=fit)

### What fits on different screens

| Screen | Auto result |
| --- | --- |
| 1024 × 600 | The full clearing reaches all four edges. |
| 1920 × 1080 (16:9) | The central 512 × 288 world pixels fill the display. Six pixels recede at the top and six at the bottom. |
| 1280 × 800 (16:10) | The central 480 × 300 world pixels fill the display. Sixteen pixels recede on each side. |
| 1024 × 768 (4:3) | The complete map sits between the upper and lower stretches of path and stream. |
| 3440 × 1440 | The complete map sits between two woodland margins. |
| 390 × 844 | The complete map is about 229 CSS pixels tall. The woods, path and stream extend above and below it. Fill on the same screen shows about 27% of the map width at once. |

For a viewport of width W and height H, Fit uses the smaller of W/512 and H/300
as a uniform scale. Fill uses the larger. If Fill would hide at most **6.5%**
of one map dimension, Auto uses Fill's scale with a centered crop. Between
**6.5% and 13%**, it progressively restores the outer scenery. At **13%** or
above it uses Fit. These limits are choices for this particular clearing.
Integer rounds the physical Fit scale down when at least one device pixel fits
per world pixel. The origin snaps to the physical pixel grid in all four views.

![The same paused group of Pokémon at the native size, in widescreen, at 4:3 and in portrait](captures/framing/screen-sizes.png)

[Full portrait screenshot](captures/framing/portrait-390x844.png)

The path narrows beyond the north and south entrances. The stream retains
its blue channel and shallow banks on each side of the join. Where the screen
extends sideways, rock shelves reach into the trees. The woods follow the
clearing’s season and light. The extra terrain has no collision or tap targets. Pokémon still arrive
and depart at the edges of the original map.

### Pause, touch and keyboard

**Pause** freezes the world and its clock. Close the panel, rotate the screen or
change framing while keeping the paused scene. Use **Resume** to continue.
A fresh launch starts moving.

An 18 × 18 gear with a pale rim sits inside the visible map. Hover over the
corner or use **Tab** to reveal the button. Its 44 × 44 target opens Quick
settings with one click or tap. [Day and night comparison over the canopy](captures/display/corner-gear.png)

Disable **Keyboard shortcuts** to turn off the letter keys. Search fields accept
ordinary typing. **Escape** closes the current dialog. Closing More settings
returns to the quick panel. The picker scrolls within the available space when
a mobile keyboard opens.

The system's **Reduce Motion** preference lowers atmospheric particle density
and the intensity of small sparkle effects. Use Pause for a still picture.

## Verification

The display suite measures the actual canvas, its crop and the gear in 152
layouts per engine, across the four views and five device-pixel ratios. It
samples the path and water at both ends of the clearing. It also checks input coordinates,
rotation while paused, keyboard focus, a resized iframe, and both standalone
files with network requests blocked. The Chromium run changes DPR in place and
applies visual zoom. These are Linux browser tests. Native Plash on macOS and a
physical iPhone still need on-device verification.

After building, run these checks with Playwright's Chromium and WebKit
installed. The motion captures also use FFmpeg. Supply a v1.5.0 standalone HTML
path after the output directory to include the historical comparison.

```sh
npm run build
node --test tests/display.test.mjs
node tests/display-browser.mjs chromium /tmp/clearing-display-chromium
node tests/display-browser.mjs webkit /tmp/clearing-display-webkit
```

[Previous release's forest and screen audit](https://github.com/Alexmmarin94/pokemon-living-world/blob/v1.6.3/docs/DISPLAY.md)
