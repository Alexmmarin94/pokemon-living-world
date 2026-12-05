# Visible joint actions in an ordinary Natural session

This comparison asks how often a glance could catch two Pokémon doing something substantial together. Ten preselected seeds ran uninterrupted for eight active hours in each build. Ordinary talk is counted independently. For a joint episode the observer requires measurable work by both participants, or a real shared object changing hands or place.

| Natural build (80 h) | Qualified episodes | Joint /h | Talks /h | 5-min bins with an onset | Joint action time | Foreground-free time¹ | Joint onset gap p50 (min) | Gap p90 (min) | Scene families | Species pairings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Previous v1.6.0 | 143 | 1.79 | 25.28 | 14.1% | 0.2% | 21.1% | 20.2 | 75.0 | 16 | 118 |
| Current | 1149 | 14.36 | 23.83 | 75.5% | 1.9% | 19.3% | 3.1 | 8.7 | 16 | 579 |

¹ Foreground-free time is the union of production steps with no visible conversation, solo program, witnessed response, shared scene, atmospheric scene or extraordinary visit. Ordinary walking, swimming, independent flight, water and weather can continue. A gap between joint onsets can contain conversations and solo activity. Joint-action time includes observed qualifying portions of a completed physical pattern. It omits the approach, selection delay and subsequent passive company.

The compiled module bytes were matched against the source commits. [Previous build](https://github.com/Alexmmarin94/pokemon-living-world/tree/47e850f52c236456fbc39dd0d2d371abd8ef127b) · [Measured build](https://github.com/Alexmmarin94/pokemon-living-world/tree/9d193a643562c7204ac1ee420f9b333a8164fc10)

## What was counted

The selector, population, weather, daylight cycle, rarity and simulation ran normally. No invitation, preview cast, forced encounter or clock change was used. The observation starts in summer at 10:00 with timestamp zero, Natural defaults, a 36-minute day and the full 512 × 300 world displayed at 2×. Seeds 15683 and 85219 were added before measuring these changes. Fixed five-minute bins contain new qualified onsets. Gaps are measured between onsets within a seed, excluding unresolved session edges.

The same observer reads both distributions at the production 125 ms step. Actors must be separately visible and no farther than 75 logical pixels apart. Each body needs five of nine projected sample points on screen and in front of opaque static scenery. Separation must exceed 30% of the two sprite sizes added together. Hidden, deeply submerged, arriving and departing participants are excluded. Both bodies are observed after scene staging. For incidental witnesses the source must still be performing its own controlled action and the witness must have reacted.

| Required action | Independent evidence |
| --- | --- |
| Coordinated travel | Both bodies physically move in broadly the same direction for at least 2.5 seconds and each covers at least 12 logical pixels during the overlapping steps of a 12-second window. Direction agreement requires a normalized dot product of at least 0.35. Independent flight, an approach to a staging point, or a follower walking while the lead stands still earns no travel credit. |
| Gesture exchange | Two native, direction-supported major poses (or a real dance) run for at least one second each, or one such pose is paired with at least 10 pixels of controlled movement by the other participant within the same 12 seconds. |
| Dive and partner movement | One actor changes visible depth by at least 0.30 and the other actually travels at least 10 pixels within the same 12 seconds. |
| Shared fruit or meal | The donor carries a particular fruit, places it for at least one visible second, and the other Pokémon eats that same tree/slot fruit. Alternatively, both actors visibly eat separate real fruit for at least a second each, no more than 12 seconds apart, during a shared meal. |
| Object exchange | Two different assigned participants visibly create or move the same type of shared object at close range. The second displacement must be at least five logical pixels from the preceding manipulation and occur within 12 seconds. |
| Gather at a lit fire | A guest physically covers at least 10 visible pixels and joins the host in resting or sleeping within 36 pixels of a lit fire. Both hold their seats for two seconds. Only the arrival and establishment of the seats can qualify. |

A scheduled scene name, two neighbors at the same spot, a head turn, a lone effect, a conversation icon or a single body pose earns no joint episode on its own. Multiple qualifying mechanisms in one episode share one episode ID. The observer can miss quiet but legible stories. Screen-scale causality and participant identity still require a human reading of the actual pixels. These strict results use a different acceptance rule from the v1.6.0 witnessed-action audit. [Earlier meadow measurement](LIVING_MEADOW_VALIDATION.md)

## What happens after opening the wallpaper?

A separate sample started 24 fresh worlds with seeds 61000–61023, reserved before the release run. Each ran for its first 15 minutes with the same ordinary defaults and observer. Opening a world does not guarantee an encounter. Empty sessions are retained in the denominators. The clock stops at physical confirmation, after enough visible evidence accumulates. The first-confirmation median is conditional on seeing an action in 15 minutes. [Paired first-15-minute results by seed](validation/joint-actions-first-15.csv)

| First 15 min | Joint action by minute 5 | By minute 10 | By minute 15 | No joint action | First confirmation p50 (min), eventful sessions | Joint episodes | Ordinary talks |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Previous v1.6.0 | 8/24 | 11/24 | 11/24 | 13 | 2.2 | 12 | 150 |
| Current | 20/24 | 22/24 | 24/24 | 0 | 1.9 | 88 | 133 |

## Family counts and quiet intervals

| Shared family | Previous episodes | Current episodes | New seeds with a qualified example /10 |
| --- | --- | --- | --- |
| C-E03 | 2 | 2 | 2 |
| C-E06 · campfire | 10 | 10 | 8 |
| G-02 · fruit delivery | 7 | 5 | 4 |
| G-04 · playful pursuit | 1 | 87 | 10 |
| G-14 · along the bank | 17 | 14 | 8 |
| G-15 · swimming in formation | 0 | 396 | 10 |
| G-16 | 1 | 7 | 5 |
| G-17 | 2 | 0 | 0 |
| G-18 | 0 | 2 | 1 |
| G-20 · shared timber | 1 | 2 | 2 |
| G-24 · orchard meal | 37 | 297 | 10 |
| G-28 · shared object | 20 | 182 | 10 |
| G-29 · walking together | 9 | 114 | 10 |
| P-04 | 1 | 0 | 0 |
| P-10 | 0 | 2 | 2 |
| P-15 | 23 | 16 | 9 |
| P-24 | 1 | 0 | 0 |
| P-30 | 1 | 1 | 1 |
| P-31 | 10 | 12 | 6 |

| Observed mechanism | Previous episodes | Current episodes |
| --- | --- | --- |
| coordinated travel | 66 | 652 |
| gather at lit fire | 10 | 10 |
| gesture exchange | 2 | 2 |
| object exchange | 21 | 183 |
| shared fruit | 7 | 20 |
| shared meal | 37 | 282 |

The count of qualifying scene families and species pairings measures variety. A story may have multiple physical mechanisms. The following seed rows preserve long quiet stretches and variability between independent populations.

| Seed | Joint episodes before → after | Ordinary talks before → after | Bins with a joint onset before → after /96 | Longest interval without verified joint action before → after (min) | Current foreground-free time |
| --- | --- | --- | --- | --- | --- |
| 4101 | 24 → 116 | 209 → 194 | 21 → 74 | 87.8 → 18.7 | 18.3% |
| 5200 | 13 → 106 | 195 → 176 | 11 → 71 | 115.7 → 17.5 | 19.7% |
| 6954 | 11 → 135 | 209 → 205 | 11 → 81 | 114.6 → 10.7 | 18.1% |
| 321 | 7 → 114 | 197 → 191 | 7 → 72 | 164.1 → 21.1 | 19.9% |
| 42 | 15 → 116 | 210 → 193 | 15 → 69 | 63.3 → 21.8 | 19.4% |
| 777 | 10 → 114 | 193 → 186 | 9 → 74 | 122.8 → 19.1 | 19.9% |
| 67081 | 18 → 120 | 219 → 193 | 17 → 68 | 80.4 → 19.9 | 17.3% |
| 90703 | 10 → 116 | 205 → 194 | 10 → 72 | 106.8 → 19.4 | 19.2% |
| 15683 | 19 → 104 | 196 → 193 | 19 → 74 | 74.8 → 15.1 | 20.2% |
| 85219 | 16 → 108 | 189 → 181 | 15 → 70 | 139.9 → 22.7 | 20.8% |

## Reproducible ordinary examples

The table takes the first qualifying example in the fixed seed order for each of the three featured movements and for each manipulation category represented below. The times identify a 1× replay from the beginning of that seed. Travel distances and time refer to the first qualifying overlap window, rather than the whole scene.

| Seed | Start | Family | Participants | Measured result |
| --- | --- | --- | --- | --- |
| 4101 | 01:31:14 | G-04 | Poochyena and Wooloo | 20.67 and 20.26 px over 2.5 s of overlapping motion |
| 4101 | 00:07:17 | G-29 | Pikachu and Wurmple | 19.29 and 38.46 px over 2.5 s of overlapping motion |
| 4101 | 00:03:21 | G-15 | Magikarp and Goldeen | 21.5 and 21.5 px over 2.5 s of overlapping motion |
| 4101 | 01:52:53 | G-24 | Rockruff and Bunnelby | fruit from tree 5, slot 2, set down for 7.63 s before the recipient ate it |
| 4101 | 00:16:39 | G-24 | Bidoof and Wimpod | both diners ate fruit from trees 6 and 6 (slots 0 and 1) |
| 4101 | 00:02:03 | G-28 | Fomantis and Eevee | two actors handled a leaf with 8.16 px between manipulations |
| 4101 | 02:16:52 | C-E06 | Vulpix and Corphish | guest covered 39.91 px and the pair held distinct seats by the lit fire |
| 90703 | 00:12:35 | P-10 | Politoed and Poliwag | native pose 2.25 / 0 s and 0 / 12.87 px of movement |

## Orchard activity by tree

Each successful call that picked a real crop slot is counted once. The two social columns count picks made while G-02 or G-24 executed its shared scene logic. An unrelated resident picking fruit at the same time is excluded from those columns. Two same-tree picks can supply two diners. These counts describe tree use and use a different denominator from shared meals or transfers in the episode totals.

| Tree (logical map point) | All picks before → after | G-02 picks before → after | G-24 picks before → after |
| --- | --- | --- | --- |
| 1 (58, 196) | 1222 → 1050 | 2 → 0 | 38 → 70 |
| 2 (86, 196) | 1480 → 1324 | 2 → 1 | 22 → 79 |
| 3 (216, 268) | 1462 → 1411 | 3 → 1 | 24 → 70 |
| 4 (244, 272) | 1389 → 1311 | 2 → 0 | 16 → 49 |
| 5 (244, 105) | 0 → 1521 | 0 → 2 | 0 → 193 |
| 6 (272, 105) | 0 → 1462 | 0 → 2 | 0 → 210 |

Across the ten Natural runs, G-24 diners picked 193 berries at the western new pondside tree and 210 at its eastern neighbor. Together these two trees supplied 403 of 671 G-24 picks (60.1%). Each count refers to fruit actually removed from a crop slot.

## Repeat the audit

Run the probe from the current checkout against each distribution. The release worktree includes the compiled assets. The full machine-readable output contains the seed, revision, module SHA-256, family and physical evidence for each qualified episode. [Before and after data](validation/joint-actions.json)

```sh
git worktree add --detach ../meadow-v160 47e850f
npm ci
npm run build
node tests/joint-action-frequency.mjs ../meadow-v160 /tmp/joint-before 8
node tests/joint-action-frequency.mjs . /tmp/joint-after 8
node tests/joint-action-report.mjs /tmp/joint-before /tmp/joint-after docs
```

The optional intake directories contain the 24 fresh sessions. The fixed --fresh preset runs seeds 61000–61023 for 15 minutes each.

```sh
node tests/joint-action-frequency.mjs ../meadow-v160 /tmp/fresh-before --fresh
node tests/joint-action-frequency.mjs . /tmp/fresh-after --fresh
node tests/joint-action-report.mjs /tmp/joint-before /tmp/joint-after docs /tmp/fresh-before /tmp/fresh-after
```
