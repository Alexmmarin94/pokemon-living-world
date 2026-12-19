# Filming the clearing

[Watch the trailer](https://pokemon-living-world.smokypanel7.chatgpt.site/trailer/) ·
[Open the MP4](https://pokemon-living-world.smokypanel7.chatgpt.site/trailer/clearing.mp4)

The 28.8-second cut uses the game’s 512 × 300 renderer with a 16:9 camera.
The camera records 30 frames per second with nearest-neighbor sampling.
The actors and camera are staged for the film. The simulation supplies the
poses, expressions, rain, splashes, lighting and timing within each scene.
Several encounters play faster to fit the edit. The [full scenes](SIGNATURE_BEHAVIORS.md#named-moments)
can also be watched at their usual pace.

| Time | Picture |
| --- | --- |
| 0:00 | Pikachu and Eevee chat beneath the title. |
| 0:03 | The same view moves through spring dawn, summer day, autumn dusk and winter night. |
| 0:10 | Torchic and Eevee hop in turn, Psyduck levitates stones and two halves of a heart meet. |
| 0:16 | Wooper splashes in a puddle. Suicune runs down the path. |
| 0:21 | Gyarados rises from the lake. Staryu and Chinchou answer each other after dark. |
| 0:26 | A few friends sleep around Charmander’s fire. |

*By the Stepping Stone* is a 36-beat instrumental at 75 BPM. The score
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
  -c:v libx264 -preset slow -threads 3 -crf 18 -g 90 \
  -af volume=-2dB -c:a aac -b:a 192k -movflags +faststart \
  -metadata title="Pokémon Living World — The Clearing" \
  -metadata comment="Original music: By the Stepping Stone" public/trailer/clearing.mp4
cp "$work/poster.jpg" public/trailer/poster.jpg
cp "$work/stone.png" docs/captures/showers/stone.png
npm run build
node tests/trailer-browser.mjs chromium
node tests/trailer-browser.mjs webkit
```

For a quick look, use `--scout` for raw game frames every half second or
`--proof` for three framed stills per shot. The edit in [trailer.mjs](../scripts/trailer.mjs)
specifies the shot lengths in beats and the start and end ages in game seconds.
[trailer-art.mjs](../scripts/trailer-art.mjs) draws the type, stars, captions
and cover. The cover and MP4 belong in `public/trailer/`. Leave the raw
frames and WAV in the temporary directory.

GitHub displays a linked poster in the README. The Site player starts on
a tap or click and includes a direct MP4 link and a scene description.
Test both whole-file and byte-range responses after changing the player.
