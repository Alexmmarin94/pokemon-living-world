# Display and controls

The clearing measures 512 × 300 world pixels. A 7-inch, 1024 × 600 display at
DPR 1 shows each pixel as an exact 2 × 2 square. The default **Whole scene**
view preserves this shape at other sizes. The same residents carry on when you
change the framing or turn your phone.

## Choose a view

Open the gear on the map or press **A**, then go to **Quick settings → View →
Framing**. In Plash, enable **Browsing Mode** in the menu bar first.

| Framing | When to use it |
| --- | --- |
| **Whole scene** (default) | Keep the complete clearing centered at the largest size that fits its original proportions. A dark woodland frame appears wherever the screen extends past the map. |
| **Adapt to screen** | Give the entire picture up to 7% extra width or height. Nearby landscape ratios fill the screen. Larger differences still leave space for the frame. |
| **Fill · Drag to explore** | Cover the whole screen. Choose **Center**, **Meadow** or **Lake** in **Focus**, or drag the scene into place. A narrow portrait crop gives a close view of individual Pokémon. |
| **Integer pixels** | Display each world pixel as an equal, whole number of physical pixels. If even 1× is too large, the whole map shrinks proportionally. |

### Move and save a Fill view

1. Select **Fill** and close Quick settings. Drag the map with the primary
   mouse button or one finger. The scenery follows your hand until the map edge
   reaches the screen. A short tap on a Pokémon still opens its field note.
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
| `view` | `fit`, `adapt`, `fill`, `integer` | Defaults to Whole scene. `auto` is a legacy alias for `fit`. |
| `noteLanguage` | `en`, `es` | The language of field-note descriptions. A fresh viewer starts in English. |
| `notes` | `0`, `1` | Enable or disable Pokémon field notes. Enabled by default. |
| `anchor` | `center`, `meadow`, `lake` | The named Fill focus. Center is the default. |
| `pan` | Two numbers separated by a comma, such as `0.8,0.5` | Custom Fill position. On an axis with cropping, 0 shows the left or top edge, 1 the right or bottom edge. |
| `shortcuts` | `0`, `1` | Letter shortcuts are enabled by default. |
| `controls` | `0` | Hide the gear and quick panel for this URL. |

A valid URL option takes precedence over a saved preference. A named anchor
in the link selects that preset. If the link includes a custom position as well,
the custom position takes priority in Fill. Older links and saved settings using `auto` now open the whole scene.
[Try Adapt to screen](https://pokemon-living-world.smokypanel7.chatgpt.site/?view=adapt) ·
[Open a lake-focused Fill view](https://pokemon-living-world.smokypanel7.chatgpt.site/?view=fill&anchor=lake) ·
[Open the whole scene](https://pokemon-living-world.smokypanel7.chatgpt.site/?view=fit)

### What fits on different screens

| Screen | Whole scene (default) | Adapt to screen |
| --- | --- | --- |
| 1024 × 600 | The full clearing reaches all four edges. | Same 2× view at DPR 1. |
| 1920 × 1080 (16:9) | The whole scene fits the height, with a slim frame on either side. | About 4.2% extra width fills the screen. |
| 1280 × 800 (16:10) | The whole scene fits the width, with 25 CSS pixels above and below. | About 6.7% extra height fills the screen. |
| 1024 × 768 (4:3) | The clearing is 1024 × 600, framed above and below. | The clearing is 1024 × 642, still framed above and below. |
| 3440 × 1440 | The clear boundary separates the meadow from the side margins. | The picture uses a little more of each side. |
| 390 × 844 | The complete map is about 229 CSS pixels tall in its woodland frame. | The map is about 245 CSS pixels tall. Fill offers a closer view of a chosen part of the meadow. |

Whole scene scales both axes by the smaller of the available width divided by
512 and the available height divided by 300. Adapt starts at the same scale,
then adds up to 7% on the axis that still has unused space. Both modes show every row and column of
the original map. Fill uses the larger scale and lets you move the resulting
crop. Integer rounds the physical Whole scene scale down when at least one
device pixel fits per world pixel.

![The same paused group of Pokémon at the native size, in widescreen, at 4:3 and in portrait](captures/framing/screen-sizes.png)

[Full portrait screenshot](captures/framing/portrait-390x844.png)

The clearing is the inhabited area. Across its boundary, woodland shapes and
muted colors pick up the light of the scene. The soft shadow at the edge marks
where residents come and go.

![Suicune entering from the north, shown at 1024 × 600 and with a woodland frame at 1024 × 768](captures/framing/edge-arrival.gif)

### Read a field note

Tap a visible Pokémon to open its note. Tap another to switch, or dismiss it
with **×**, **Esc** or a tap outside the card, including the frame. Use **Field note language → Español** in Quick settings for Spanish
descriptions. Choose **English** to switch back. Switch off
**Show Pokémon notes** in Quick settings if you prefer the ordinary tap
reactions on their own. Both preferences travel in a copied Plash URL.
[About the field notes](FIELD_NOTES.md)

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

The display suite measures the actual canvas, framing and gear across four
views and five device-pixel ratios. It also checks input coordinates,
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

[Earlier woodland frame (v1.6.3)](https://github.com/Alexmmarin94/pokemon-living-world/blob/v1.6.3/docs/DISPLAY.md)
