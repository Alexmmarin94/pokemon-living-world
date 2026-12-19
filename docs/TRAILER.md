# Filming the clearing

[Watch the trailer](https://pokemon-living-world.smokypanel7.chatgpt.site/trailer/) ·
[Open the MP4](https://pokemon-living-world.smokypanel7.chatgpt.site/trailer/clearing.mp4)

The film opens with a few seconds of life by the water. Buneary crosses
the stream, a drifting tuft of cotton draws Skitty into a game and a
lullaby puts Munchlax to sleep. These things happen on their own while
you work or take a break. The seasons begin 16 seconds into the film.

The 51.2-second cut uses the game’s 512 × 300 renderer with a 16:9 camera.
Every shot keeps the same center and whole-number scale from start to finish.
The film runs at 30 frames per second. Each game pixel always covers the same
square of output pixels within a shot, including on close views of the pond.
The cast and framing are staged for the film. The simulation supplies the
poses, expressions, rain, splashes, lighting and timing within each scene.
Several encounters play faster to fit the edit. The [full scenes](SIGNATURE_BEHAVIORS.md#named-moments)
can also be watched at their usual pace.

| Time | Picture |
| --- | --- |
| 0:00 | Pikachu and Eevee chat beneath the title. |
| 0:03 | **A living wallpaper for your desk** introduces the pond and the stepping stone. |
| 0:07 | **Pokémon meet and play on their own** follows Skitty and Cottonee. |
| 0:12 | **Just sit back and unwind** accompanies Jigglypuff’s lullaby. |
| 0:16 | **Through the seasons** takes the same clearing from pink spring blossoms to summer, autumn and winter. |
| 0:22 | **As the day goes by** shows dawn, day, dusk and night over the summer meadow. |
| 0:29 | Torchic and Eevee hop for joy. |
| 0:32 | Psyduck lifts three stones and Eevee steps back. |
| 0:34 | Togepi and Pichu bring two halves of a heart together. |
| 0:37 | Wooper jumps in a puddle and sprays water in both directions. |
| 0:39 | Suicune races down the trail, leaving a blue shimmer. |
| 0:42 | A shadow grows under the water and Gyarados rises from the lake. |
| 0:45 | Staryu flashes red. Chinchou answers in gold, then both lights shine together. |
| 0:48 | A few friends sleep around Charmander’s fire. |

The two landscape chapters share one continuous take. A soft wipe reveals
each new look across the clearing. Both sides come from the same world at
the same instant. The four seasons hold the time at 1 pm, then the light
changes over one summer landscape. Watch the little bird cross the pond
without breaking its flight as the colors change.

*By the Stepping Stone* is a 64-beat instrumental at 75 BPM. The score
synthesizes electric piano, chimes, a soft reed, bass and brushed percussion.
There is no dialogue. The film uses the [existing credited artwork](../THIRD_PARTY_NOTICES.md).

## Reproduce the cut

Use the project’s Node version, Playwright Chromium, Python with NumPy and
SciPy, and FFmpeg with libx264 and AAC. These are production tools for the
film. Viewers only need a browser.

```sh
npm ci
npm run build
npx playwright install chromium webkit
work=$(mktemp -d)
node scripts/trailer.mjs "$work"
python3 scripts/trailer-score.py "$work/score.wav"
ffmpeg -y -framerate 30 -i "$work/frame-%04d.png" -i "$work/score.wav" \
  -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
  -c:v libx264 -preset slow -threads 3 -crf 22 -g 90 \
  -af volume=-2dB -c:a aac -b:a 160k -movflags +faststart \
  -metadata title="Pokémon Living World — The Clearing" \
  -metadata comment="Original music: By the Stepping Stone" public/trailer/clearing.mp4
cp "$work/poster.jpg" public/trailer/poster.jpg
cp "$work/stone.png" docs/captures/showers/stone.png
node tests/trailer-stability.mjs
npm run build
node tests/trailer-browser.mjs chromium
node tests/trailer-browser.mjs webkit
```

For a quick look, use `--scout` for raw game frames every half second or
`--proof` for three framed stills per shot and one per beat in the landscape
chapters. The edit in [trailer.mjs](../scripts/trailer.mjs) specifies the
shot lengths in beats, start and end ages in game seconds, camera center
in world pixels and integer magnification. Keep the 1,536 frames in sync
with the 16 bars of the score. Check the sign and the pier in adjacent
frames to catch any camera movement.
[trailer-art.mjs](../scripts/trailer-art.mjs) draws the type, stars, captions
and cover. The cover and MP4 belong in `public/trailer/`. Leave the raw
frames and WAV in the temporary directory.

The Site player starts on a tap or click and includes a direct MP4 link
and a scene description. Keep the film, music and cover out of the wallpaper.
Test both whole-file and byte-range responses after changing the player.

## GitHub playback

The README opens with GitHub’s video player. Use the speaker control to
hear the score. To update the film, upload the final MP4 as an attachment
to this public repository and put the GitHub attachment URL alone in its
own paragraph below the title. Keep the permanent URL that begins with
`https://github.com/user-attachments/assets/`. The URL in the rendered
player can expire. Keep the MP4 in `public/trailer/` as well for the Site,
offline viewing and future edits. Check playback on the repository page
and confirm that a signed-out visitor can load the same file.
