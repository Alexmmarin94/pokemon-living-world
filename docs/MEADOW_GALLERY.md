# Observing the clearing

[Open five-minute recordings](https://pokemon-living-world.smokypanel7.chatgpt.site/observations/) · [Display comparisons](DISPLAY.md) · [Session measurements](LIVING_MEADOW_VALIDATION.md)

## A moving window on ordinary life

Each profile uses seed 67081 from a fresh start at simulated timestamp zero.
Minutes 4–9 were fixed before inspection. The later Natural sample uses minutes
17–22. The builds run the same world, sprite loader and renderer used by the
wallpaper. Video advances world time at the production step and encodes the
full map at 15 frames per second, with no speed-up. No visitor was invited,
no cast was supplied and no time was removed from these windows. The preset,
weather and daylight cycle run normally. The camera covers all 512 × 300 world
pixels at 2× scale.

In the release recording, Lotad's green leaf floats just beyond the end of the
dock at the start. At 2:30 it is still close to the dock, while Wooloo stands on
the far eastern bank and a strip of mist crosses the northern lake. By the end
Lotad is farther from the dock and Wooloo has reached the grass near the outlet.
These landmarks make it easy to find the same neighbors after looking away.

### Reproduce a session

With Chromium installed for the pinned Playwright version and FFmpeg on the
path, run `node tests/meadow-recordings.mjs . /tmp/clearing-films` after the
production build. The recorder writes one WebM per profile and one for the later
Natural window. The public player uses H.264 MP4 for Safari and Plash. For example:

```sh
ffmpeg -i /tmp/clearing-films/natural.webm -an -c:v libx264 -preset veryfast -crf 25 -pix_fmt yuv420p -movflags +faststart natural.mp4
```

An optional third argument takes a JSON array with a name, seed, preset and a
list of [start second, duration] pairs. For example, `[[240,9],[285,9]]`
records two short glances without changing world time between them.

## Two glances at past and present

For each case, the first nine seconds start just before a measured response.
The second nine seconds start 45 seconds after the first. Four windows in each
reel are controls. Each 18-second pair in the reel has a hard cut at nine
seconds. The selection rule takes the earliest distinct casts by habitat,
then fills any remaining slots in order. Although the camera includes the
whole clearing, a neighbor sometimes overlaps foliage, reeds or another body.
[Selection script](../tests/meadow-glances.mjs) · [Recorder](../tests/meadow-recordings.mjs)

### v1.5.0 reference

[Play all 16 cases](captures/glances/v1.5.0.mp4). A second reviewer inspected
uncropped frames at approximately 1.7-second intervals without the key. It
identified a possible lead/follow sequence at the northern fence (08), a pair
beside the dock (14) and a path crossing (16). It also interpreted a line of
swimmers in control 06 as a school. A real conversation in the second glance of
13 was visually clearer than the selected earlier response on the shoreline.
The benchmark does not credit unrelated activity. [Blind notes for every case](REFERENCE_GLANCES.md)

### First candidate

The first candidate increased measured Natural response coverage to 90.5%.
In a separate blind reading, the pale fox and its guest on opposite sides of a
fire were visible (03), as was a pair remaining at the western orchard (15).
The observer could not distinguish the passage of one berry between them.
Ordinary chats and a neighboring lake resident sometimes drew attention away
from the selected role. These observations prompted a further pass on fruit
transfer, flyby responses and swimming lanes before release.
[First candidate blind notes](BLIND_GLANCES.md) · [First candidate engine](https://github.com/Alexmmarin94/pokemon-living-world/commit/3bce3dc7ef16b72290e31ef7167f132e3c82b888)


### Released build

[Play all 16 unlabelled cases](captures/glances/v1.6.0.mp4) · [Play the six return visits](captures/glances/v1.6.0-lasting.mp4) · [Read the observations before unblinding](RELEASE_GLANCES.md) · [Compare against the timestamps and casts](validation/living-meadow-glances.json)

An independent reviewer sampled both nine-second glances every 1.5 seconds at
1024 × 600, before consulting the trace. To credit a case we required the notes
to connect the selected initiator or physical cue to a change in the selected
neighbor. Colors, location and direction were sufficient to identify a body.
A correctly described conversation from the other side of the clearing earned
no credit for the selected event.

**Seven of twelve** selected interactions had a recognizable cause and reply
(cases 05, 07, 08, 09, 12, 13 and 14). The goal was nine. In case 09 Lotad
stopped near Wooper, which turned back toward it. In 12 the note came from Lapras
before Wooper changed course. In 13 Pichu turned toward the crossing bird and
waited. In contrast, the readily visible Goldeen and Wooper conversation in
case 03 drew attention away from the selected land encounter. A passerby just
turning its head was easy to miss. In control 10 the sequence at the bank could
also have been interpreted as one resident moving another out of its way.

**Three of six** longer returns retained an identifiable clue associated with
the selected event (03, 04 and 05). The goal was four. A sheep was still at
the dock in 03, the pair in 04 remained near the same spot and the depleted
orchard in 05 was still bare after the cut. In 06 the bare orchard was visible
again, but it belonged to a different episode. A single observer and sampled
frames cannot establish a typical human recognition rate.

The prepared orchard and campfire clips show additional detail. The offered
berry rests on clear ground before the guest walks up. In the upper grove the
small fruit can blend with flowers at native size. Between the fire and two
sitting visitors, the warm core remains visible even in the compact WebKit view.
[Prepared clips and their actual casts](SIGNATURE_BEHAVIORS.md)
