# How often does the meadow answer?

These are uninterrupted runs of the ordinary selector in the compiled browser engine. Each build contributes 144 active hours, 18 profile/seed combinations and 1,728 fixed five-minute windows. No Pokémon were invited. No visit clock, encounter cast, season or rarity was overridden in these runs.

The six original Natural seeds on v1.5.0 reproduce 1,163 ordinary conversations, 785 shared scenes that reached performance, 76 P performances across 15 of 31 P families, and 85/576 windows containing any part of a P (14.8%). That historical marker counts scene time. The tables below require a changed participant and two seconds with both bodies visible. [Original probe](../tests/signature-frequency.mjs) · [Baseline commit](https://github.com/Alexmmarin94/pokemon-living-world/tree/3298aea75f790982f968437c2b1eab73689dad78)

The compiled module SHA-256 is `1dbd1f6756e4bc8267ae6540a56b5227bee76306c54be270659a49adc1a3482a` before and `bd64cca8d6f6e1e828fba82b2ee954757570e84ca09600b939f8f08c17e9c6cf` after. The tested engine commit contains the shipped simulation and the three builds. [Tested build](https://github.com/Alexmmarin94/pokemon-living-world/tree/d64f10c7a98fe0991f83edfe4a30ef2260412db8) · [Full-map glance review and natural footage](MEADOW_GALLERY.md) · [Glance timestamps and answer keys](validation/living-meadow-glances.json) · [Display checks](DISPLAY.md) · [Regression and performance checks](VALIDATION.md)

## Five-minute coverage

| Profile | Build | Windows | Distinctive episode | Exact shared P | Foreground duty | Continuation only |
| --- | --- | --- | --- | --- | --- | --- |
| Ultra Chill | before | 480 | 14 (2.9%) | 14 (2.9%) | 3.2% | 0 |
| Ultra Chill | after | 480 | 232 (48.3%) | 62 (12.9%) | 3.7% | 7 |
| Natural | before | 768 | 81 (10.5%) | 81 (10.5%) | 10.6% | 5 |
| Natural | after | 768 | 723 (94.1%) | 333 (43.4%) | 9.9% | 6 |
| Lively | before | 480 | 82 (17.1%) | 82 (17.1%) | 15.7% | 2 |
| Lively | after | 480 | 477 (99.4%) | 281 (58.5%) | 14.4% | 1 |

Proposed bands for distinctive/exact/foreground are ≥40/≥10/≤15% in Ultra Chill, ≥70/≥30/≤25% in Natural and ≥80/≥40/≤35% in Lively. A quiet interval is allowed. These thresholds evaluate a distribution of sessions.

**Ultra Chill** meets all three pooled bands.

**Natural** meets all three pooled bands.

**Lively** meets all three pooled bands.

Ultra Chill varied most relative to its target. Seed 4100 produced 42/96 distinctive windows and offered 388 original-cast opportunity-seconds across P families. Seed 90703 produced 52/96 and offered 771. Distinctive episodes include nearby witnesses as well as exact casts. An available specialist can fail to reach the partner or leave without a two-second reply.

## What the first blind pass missed

The first integrated build reached the numerical bands, but its full-map review missed the target of 9/12 recognizable causes and replies. Eight of its 12 selected replies were orientation changes. In nine cases the source signal occurred 1.8–2.9 seconds into the first nine-second glance. Knowing the time or species from a counter was insufficient to identify what the viewer saw. The repeat uses the same sampling rule, seeds, clock, camera, unlabelled controls, glance lengths and interval. [First engine revision](https://github.com/Alexmmarin94/pokemon-living-world/tree/3bce3dc7ef16b72290e31ef7167f132e3c82b888) · [Blind observation evidence](MEADOW_GALLERY.md)

| Profile | First pass distinctive | First pass exact | First pass foreground |
| --- | --- | --- | --- |
| Ultra Chill | 42.1% | 11.5% | 3.9% |
| Natural | 90.5% | 43.9% | 9.9% |
| Lively | 98.5% | 56.3% | 14.4% |

## Reading the counters

An exact P uses the lead and partner lists pinned to v1.5.0, an initiating cue and a measured physical reply. A species witness reacts to a P performance, an individual S action, or a performed native pose or species-directed move within a group routine through a changed route, visible native pose, held orientation, stop, food interaction or bodily response. An additional cast such as Eevee responding to Piplup receives witness credit. A generic neighbor answering an exact P can also witness that episode. A shared routine requires a physical reply from a participant in a G, I, C or ordinary company scene. The union deduplicates common episode IDs and excludes the independent conversation counter. A solo program counts only after its first performed beat. Opportunistic ambient effects without an initiating Pokémon earn no species credit.

The observer runs after each 125 ms production step. It measures the response beat and short readable interval after it (up to four seconds per verified change, or the duration of a supported pose). A projected body must have at least five of nine sample points on screen and in front of opaque scenery. Deeply submerged, hidden or sheltered bodies are excluded. The renderer’s pixel silhouette, animation contrast, overlaps between moving residents and a viewer’s recognition can differ from this proxy. The blind full-map review is a separate check. Foreground duty is a union of one-second bins with visible conversation, dance, salient native gesture or social effect, excluding extraordinary scenes. The one-second bins round briefly occupied seconds up.

The reference used Auto/full clearing at 1024 × 600, starting at virtual 10:00, summer, timestamp zero, 36-minute day and automatic weather. Seeds 67081 and 90703 were reserved in every profile before tuning. The original profiles use 4100/5200/321, 4101/5200/6954/321/42/777 and 4102/5200/321, respectively. All settings and starting conditions are in the JSON. The raw revision field records the parent commit at measurement start. The module hash resolves the exact compiled simulation.

On the original six Natural seeds alone, the identical strict test rose from 63/576 distinctive windows to 542/576. Strict exact windows changed from 63/576 to 243/576.

## Episode inventory

| Profile | Build | Ordinary conversations | Exact P | Species witnesses | Shared routines | Episode union | Solo jobs | Union involving a regular |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ultra Chill | before | 265 | 14 | 0 | 100 | 114 | 1063 | 0 |
| Ultra Chill | after | 355 | 64 | 263 | 218 | 539 | 1532 | 377 |
| Natural | before | 1544 | 78 | 0 | 611 | 689 | 4181 | 0 |
| Natural | after | 1637 | 366 | 1483 | 1095 | 2825 | 4548 | 1670 |
| Lively | before | 1516 | 86 | 0 | 651 | 737 | 4081 | 0 |
| Lively | after | 1504 | 343 | 1667 | 1071 | 2944 | 4228 | 1308 |

## Paired seed results

Each row covers 96 windows. Column pairs read before → after. Visible time is distinctive episode-seconds, deduplicated across roles of the same episode. The gap is between successive responses. Duration quantiles refer to the distinct active response episode. Visit quantiles exclude the unresolved tail of a visit still present at shutdown. Fill loss is distinctive episode time in the final build when either participant failed the same visibility test inside the central 390 × 844 crop.

| Profile | Seed | Distinct /96 | Exact /96 | Visible s | Gap p50/p90 s | Episode p50/p90 s | Visit p50/p90 s | Fill loss |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ultra Chill | 321 | 2 → 50 | 2 → 11 | 16.2 → 558.8 | 214.5 / 890.2 | 8.4 / 9.1 | 195 / 510 | 89.4% |
| Ultra Chill | 4100 | 2 → 42 | 2 → 5 | 8.2 → 352.6 | 448.6 / 1144.1 | 8.2 / 9.1 | 186 / 286 | 88.7% |
| Ultra Chill | 5200 | 4 → 43 | 4 → 14 | 20.5 → 400 | 359.1 / 995.5 | 8.1 / 9.1 | 182 / 279 | 84.6% |
| Ultra Chill | 67081 | 2 → 45 | 2 → 18 | 8.2 → 485.5 | 286.1 / 893.4 | 6.2 / 11.9 | 190 / 518 | 73.5% |
| Ultra Chill | 90703 | 4 → 52 | 4 → 14 | 40.5 → 588.1 | 227.8 / 719.2 | 8.1 / 9.1 | 192 / 295 | 86.2% |
| Natural | 321 | 7 → 92 | 7 → 38 | 56.9 → 1569.2 | 103.1 / 295 | 8.1 / 9.2 | 180 / 279 | 80.6% |
| Natural | 4101 | 11 → 93 | 11 → 46 | 74.6 → 1768.2 | 106.1 / 251.4 | 8.2 / 12.8 | 172 / 281 | 81.9% |
| Natural | 42 | 9 → 86 | 9 → 50 | 66.4 → 1722.2 | 89.4 / 249.6 | 7.5 / 12.8 | 172 / 280 | 79.8% |
| Natural | 5200 | 11 → 89 | 11 → 31 | 107.2 → 1543 | 93.6 / 301.1 | 7.1 / 11.5 | 183 / 279 | 84.6% |
| Natural | 67081 | 12 → 91 | 12 → 45 | 111.4 → 1785 | 99.9 / 257.8 | 7.5 / 12.4 | 172 / 279 | 82.8% |
| Natural | 6954 | 13 → 93 | 13 → 40 | 80.6 → 1626 | 111.1 / 270.5 | 6.9 / 12.4 | 181 / 287 | 82.6% |
| Natural | 777 | 12 → 89 | 12 → 38 | 94.9 → 1556.8 | 98.4 / 312.4 | 7.9 / 10.9 | 176 / 274 | 82.6% |
| Natural | 90703 | 6 → 90 | 6 → 45 | 57.8 → 1797.2 | 91.9 / 263.8 | 8.1 / 12.4 | 177 / 277 | 79.7% |
| Lively | 321 | 23 → 95 | 23 → 54 | 177 → 2846 | 56.8 / 146.9 | 7.4 / 12.4 | 174 / 275 | 80.7% |
| Lively | 4102 | 21 → 96 | 21 → 54 | 213.8 → 2664.9 | 60 / 170.1 | 7.1 / 11.5 | 174 / 273 | 76.2% |
| Lively | 5200 | 12 → 96 | 12 → 56 | 103.1 → 2797.2 | 59.5 / 161.1 | 7 / 12.2 | 171 / 272 | 82.5% |
| Lively | 67081 | 13 → 95 | 13 → 60 | 123.4 → 2908.1 | 53.8 / 158.5 | 6.9 / 12.5 | 166 / 275 | 78.7% |
| Lively | 90703 | 13 → 95 | 13 → 57 | 140.2 → 2783.8 | 60.4 / 159.9 | 7.2 / 12.4 | 174 / 271 | 85.8% |

## Repetition, space and return visits

**Ultra Chill**. Leading distinctive families changed from P-14 (8), P-31 (2), P-15 (1) to P-08 (92), P-07 (28), G-14 (27). Distinct starters represented 84 species across the episode union. Back-to-back matching distinctive families occurred 50 times. Unique visible species per seed ranged from 49–64 in meadow, 28–38 in grove, 49–57 in bank, 32–36 in water, 21–25 in air. The most frequent visiting species was Wooper (4.8% of visit UIDs). Regulars participated in 69.9% of the episode union.

**Natural**. Leading distinctive families changed from P-08 (18), P-14 (18), P-31 (13) to P-08 (413), P-14 (157), G-14 (132). Distinct starters represented 115 species across the episode union. Back-to-back matching distinctive families occurred 179 times. Unique visible species per seed ranged from 75–77 in meadow, 48–57 in grove, 69–83 in bank, 39–42 in water, 29–31 in air. The most frequent visiting species was Wooloo (4.2% of visit UIDs). Regulars participated in 59.1% of the episode union.

**Lively**. Leading distinctive families changed from P-08 (29), P-14 (23), P-30 (11) to P-08 (319), G-14 (155), P-07 (148). Distinct starters represented 115 species across the episode union. Back-to-back matching distinctive families occurred 111 times. Unique visible species per seed ranged from 81–87 in meadow, 54–59 in grove, 83–90 in bank, 41–43 in water, 30–31 in air. The most frequent visiting species was Wooloo (3.6% of visit UIDs). Regulars participated in 44.4% of the episode union.

Across 64 hours of Natural, 14/31 families produced an original-cast exact reply, up from 11/31 under the same test. The most frequent was P-08 at 201/366 exact episodes. The Lotad–Wooper cast supplied 192 of those. Across the entire 144-hour current sample, 20/31 exact families appeared. Lower-density sessions can still have long quiet stretches. An individual seed's ranges are shown above.

In the first integrated pass, the Lotad–Wooper pair accounted for 178/370 exact Natural scenes (48.1%) and 18 distinct original P families appeared. The corrective pass still concentrates roughly half the exact performances in that pair, even while the cast of ordinary conversations, witnessed actions and generic routines is broader.

Eight Natural seeds were observed for their first two complete cycles (72 active minutes). Recognition requires persistent individual IDs, a previously recorded bond on another physical visit and a changed route or wait when the original individuals meet. Opportunity and recognition columns count unordered physical-visit pairs once in this interval. Home returns require another physical visit in a different cycle and a landing within 18 logical pixels of the prior place.

| Natural seed | Incoming physical visits | Returning identity | Same corner on return | Prior-friend opportunities | Changed decisions |
| --- | --- | --- | --- | --- | --- |
| 321 | 137 | 23 | 2 | 11 | 11 |
| 4101 | 158 | 31 | 3 | 11 | 11 |
| 42 | 156 | 28 | 3 | 8 | 8 |
| 5200 | 150 | 26 | 1 | 13 | 13 |
| 67081 | 153 | 30 | 3 | 10 | 10 |
| 6954 | 141 | 29 | 4 | 17 | 17 |
| 777 | 157 | 30 | 0 | 14 | 14 |
| 90703 | 156 | 38 | 5 | 17 | 17 |

Prior-friend opportunities and changed decisions both occurred in 8/8 seeds. A qualifying same-corner return occurred in 7/8. An individual visiting another corner, or returning to the same corner in the same cycle, does not satisfy this last check.

Seed 321 at 405.4 s: Wooper identity 4 (visit 4) recognized Marill identity 9 (visit 21). Their earlier bond recorded visits 4/9. The new state was **swim** at (399, 151), heading to (316, 156).

Seed 4101 at 1200.4 s: Marill identity 40 (visit 52) recognized Lotad identity 9 (visit 50). Their earlier bond recorded visits 43/50. The new state was **swim** at (384, 190), heading to (332, 180).

The matched familiar/stranger control and a first-time friendship use prepared cast tests. [Individual-memory tests](../tests/neighborhood.test.mjs)

## Rare residents and exact opportunities

The following ten ordinary species had the fewest observed visits across the baseline Natural runs. Ties use Pokédex order. Availability counts one second per eligible body, and neighbor-seconds require another visible, available actor within 81 logical pixels (115 for a flight). Several eligible neighbors in the same second count once per lead.

| ID | Species | Before visits | After visits | Before neighbor-s | After neighbor-s | After initiating roles |
| --- | --- | --- | --- | --- | --- | --- |
| 196 | Espeon | 6 | 10 | 197 | 575 | 2 |
| 387 | Turtwig | 9 | 11 | 527 | 584 | 2 |
| 427 | Buneary | 10 | 12 | 602 | 555 | 1 |
| 650 | Chespin | 10 | 11 | 755 | 532 | 3 |
| 280 | Ralts | 11 | 14 | 579 | 868 | 3 |
| 147 | Dratini | 12 | 7 | 804 | 519 | 1 |
| 417 | Pachirisu | 12 | 16 | 694 | 1547 | 6 |
| 470 | Leafeon | 12 | 16 | 691 | 3342 | 11 |
| 674 | Pancham | 12 | 10 | 428 | 390 | 3 |
| 753 | Fomantis | 12 | 10 | 413 | 496 | 0 |

For each authored P, co-availability is sampled at whole seconds with the proper lead passing its clock, weather and habitat gates and an eligible designated partner nearby. It is an opportunity to attempt a path. Selected attempts include real failures at the route or performance stage. Conversion uses confirmed two-second episodes divided by attempts. The selector can act between whole-second samples.

| Family | Natural seeds with opportunity /8 | Available s | Cast attempts | Exact replies | Conversion | Solo jobs | Lead-ready s | Largest pre-cast obstacles (lead-seconds) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P-01 | 2 | 22 | 0 | 0 | — | 13 | 14956 | original partner absent (14,460), outside perception radius (458) |
| P-02 | 0 | 0 | 0 | 0 | — | 1 | 171 | original partner absent (102) |
| P-03 | 0 | 0 | 0 | 0 | — | 0 | 781 | original partner absent (419) |
| P-04 | 0 | 0 | 0 | 0 | — | 6 | 1618 | original partner absent (1,618) |
| P-05 | 6 | 860 | 8 | 4 | 50.0% | 42 | 10748 | original partner absent (6,987), outside perception radius (1,986) |
| P-06 | 6 | 443 | 4 | 4 | 100.0% | 26 | 5988 | original partner absent (3,166), outside perception radius (1,586) |
| P-07 | 0 | 0 | 0 | 0 | — | 121 | 25239 | original partner absent (25,296) |
| P-08 | 8 | 20564 | 206 | 201 | 97.6% | 283 | 59120 | original partner absent (21,740), partner busy or hidden (11,783) |
| P-09 | 7 | 865 | 11 | 10 | 90.9% | 24 | 7359 | original partner absent (2,828), outside perception radius (2,436) |
| P-10 | 2 | 16 | 0 | 0 | — | 9 | 2180 | original partner absent (2,037), partner busy or hidden (75) |
| P-11 | 5 | 163 | 4 | 1 | 25.0% | 7 | 2315 | original partner absent (1,320), partner busy or hidden (480) |
| P-12 | 1 | 39 | 1 | 1 | 100.0% | 8 | 1356 | original partner absent (1,196), partner busy or hidden (73) |
| P-13 | 0 | 0 | 0 | 0 | — | 15 | 1752 | original partner absent (1,752) |
| P-14 | 8 | 4521 | 61 | 57 | 93.4% | 244 | 69374 | original partner absent (46,279), outside perception radius (13,289) |
| P-15 | 8 | 1793 | 30 | 25 | 83.3% | 73 | 9501 | original partner absent (5,912), partner busy or hidden (1,132) |
| P-16 | 0 | 0 | 0 | 0 | — | 1 | 355 | original partner absent (337), outside perception radius (12) |
| P-17 | 0 | 0 | 0 | 0 | — | 0 | 287 | original partner absent (287) |
| P-18 | 0 | 0 | 0 | 0 | — | 73 | 15785 | original partner absent (15,553), outside perception radius (193) |
| P-19 | 1 | 8 | 0 | 0 | — | 48 | 9030 | original partner absent (8,621), outside perception radius (424) |
| P-20 | 4 | 87 | 2 | 2 | 100.0% | 26 | 3334 | original partner absent (2,963), partner busy or hidden (153) |
| P-21 | 6 | 383 | 4 | 4 | 100.0% | 30 | 5160 | original partner absent (3,442), outside perception radius (966) |
| P-22 | 0 | 0 | 0 | 0 | — | 0 | 267 | original partner absent (267) |
| P-23 | 0 | 0 | 0 | 0 | — | 0 | 75 | original partner absent (75) |
| P-24 | 5 | 15 | 1 | 0 | 0.0% | 31 | 5898 | original partner absent (5,622), outside perception radius (186) |
| P-25 | 1 | 40 | 2 | 0 | 0.0% | 14 | 3360 | original partner absent (2,857), outside perception radius (304) |
| P-26 | 8 | 887 | 19 | 17 | 89.5% | 47 | 7373 | original partner absent (4,854), partner busy or hidden (1,075) |
| P-27 | 2 | 58 | 2 | 2 | 100.0% | 5 | 908 | original partner absent (664), outside perception radius (118) |
| P-28 | 0 | 0 | 0 | 0 | — | 1 | 35 | original partner absent (35) |
| P-29 | 0 | 0 | 0 | 0 | — | 0 | 352 | original partner absent (352) |
| P-30 | 7 | 252 | 5 | 5 | 100.0% | 88 | 11319 | original partner absent (10,698), partner busy or hidden (259) |
| P-31 | 8 | 2047 | 34 | 33 | 97.1% | 69 | 8920 | original partner absent (5,020), partner busy or hidden (1,151) |

In 64 active Natural hours, original-cast opportunities were absent in P-02, P-03, P-04, P-07, P-13, P-16, P-17, P-18, P-22, P-23, P-28, P-29. P-02 adds a recent local effort, P-04 needs a short Noibat visit to overlap Applin at the orchard, P-16 needs rain or an imminent transition, P-22 needs a perched owl just after an hour change, P-23 requires a recently startled neighbor in range, and P-28 requires a clear full moon. P-29 requires Altaria and Swablu to overlap during their own brief unguided flights. Their deterministic cases use a prepared cast and do not enter these rates. [Moment definitions and demonstrations](SPECIES_ROUTINES.md) · [Deterministic P/G checks](../tests/signatures.test.mjs)

Full machine-readable results include every species’ visits, available body-seconds, neighbor-seconds, lead roles, solo jobs, each P’s available lead/partner seconds, rejected candidates, stage counts, per-seed duration and diversity, and individual examples. [v1.5.0 data](validation/living-meadow-before.json) · [Current data](validation/living-meadow-after.json)

An independent one-hour replay used Natural seed 4101 to export every attempted path, body response, abandonment and recorded consequence as newline-delimited JSON. The first completed qualifying episode with both arrivals, path, reply and consequence can be followed by its episode ID. The opportunity and path-acceptance entries share a probe ID. [One-hour episode trace](validation/living-meadow-trace.jsonl)

## Fixed-context diagnostics

Separate one-hour Natural runs use seed 4101 and fixed clock/weather/season. The ordinary visitors and pathfinder remain active. Habitat availability and pair overlap can change with the setting. None of these 12-window diagnostic runs enter the acceptance totals.

| Context | Build | Fixed hour | Weather | Season | Distinct /12 | Exact /12 | Families with eligible partner |
| --- | --- | --- | --- | --- | --- | --- | --- |
| winter-night | before | 22 | clear | winter | 2 | 2 | 5 |
| winter-night | after | 22 | clear | winter | 11 | 3 | 4 |
| spring-dawn | before | 7 | drizzle | spring | 1 | 1 | 5 |
| spring-dawn | after | 7 | drizzle | spring | 10 | 3 | 3 |
| autumn-dusk | before | 18.5 | mist | autumn | 0 | 0 | 2 |
| autumn-dusk | after | 18.5 | mist | autumn | 12 | 2 | 4 |

## Reproduce the comparison

Use Node 24, Python 3 and Pillow. Build the working tree and check out the reference in a separate directory. Keep both distributions in place while the audit reads their assets. For optional per-stage event logs, set `MEADOW_AUDIT_TRACE=1` for one seed. The argument after hours selects a seed and the next selects a profile. Omit those arguments for the full cohort.

```sh
git worktree add --detach ../meadow-reference 3298aea75f790982f968437c2b1eab73689dad78
npm ci
npm run build
node tests/meadow-audit.mjs ../meadow-reference /tmp/meadow-before 8
node tests/meadow-audit.mjs . /tmp/meadow-after 8
node tests/meadow-glances.mjs /tmp/meadow-after /tmp/meadow-current
MEADOW_AUDIT_TRACE=1 node tests/meadow-audit.mjs . /tmp/meadow-trace 1 4101 natural
for climate in winter-night spring-dawn autumn-dusk
do
  MEADOW_CLIMATE="$climate" node tests/meadow-audit.mjs ../meadow-reference "/tmp/meadow-before-$climate" 1 4101 natural
  MEADOW_CLIMATE="$climate" node tests/meadow-audit.mjs . "/tmp/meadow-after-$climate" 1 4101 natural
done
python3 tests/meadow-report.py /tmp/meadow-before /tmp/meadow-after docs
cp /tmp/meadow-trace/natural-4101.trace.jsonl docs/validation/living-meadow-trace.jsonl
```
