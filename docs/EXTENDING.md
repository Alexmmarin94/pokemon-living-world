# Extending Pokémon Living World

The small envelope shares the gear’s `.corner` styles and follows the right
edge of the visible map. Keep the two links in `index.html`. The contact
dialog in `src/contact.ts` uses screen coordinates and has no network
requests of its own. Verify touch, Escape, the keyboard shortcuts and
`controls=0` in the viewer and wallpaper after changing either corner.

The README starts with a [native GitHub video](TRAILER.md#github-playback). Keep all
film assets separate from the renderer, the offline viewers and saved worlds.

## Extend a signature

Add habitat-appropriate groups and timed beats in `src/signatures.ts`. Shared
beat handling in `src/signature-phases.ts` controls facing, changes of pose, and
small environmental effects. `CozyScenes` reserves routes and resources,
runs the phases, and releases them on completion or interruption. Use the same
entry point for isolated fixtures in `src/signature-preview.ts`.

Use `tests/signature-frequency.mjs` to compare natural cadence across several
seeds. Record opportunities by habitat and available partners before changing
timers. Preserve the existing clocks for extraordinary visits and use
`Navigation.lakeSouthLimit` for water routes near the channel. Berry stages
and harvested slots belong to each tree’s entry in the existing save.
[Signature catalog and live demos](SIGNATURE_BEHAVIORS.md)

For a new P scene, add both the solo and shared sequences, a matching
fixture and an entry in `scripts/catalog-routines.mjs`. Leave the original
v1.5 comparison casts intact. Regenerate the catalog after building.
For effects that travel between residents, use the scene clock and both
interpolated positions in `sharedSignals()`. Check a tap mid-flight, the
shorter program used on a passing flight, and the reduced-motion setting.
Use `node tests/night-frequency.mjs . 4` to count actual branch stops and
named encounters across six Natural seeds. The final placement probe
chooses Sentret explicitly and runs separately from the traffic sample.

P-52 and P-53 use `drawBreath()` for both solo and shared effects. Check the
mouth against the grounded idle rows in both palettes. A solo watering needs
a visible flower and a clear line to it. Keep the receiving hop on the same
clock as the droplets or wisp. Reduced motion keeps the sprite grounded.

The dock lantern’s glass is ten native pixels above the prop’s foot.
`Navigation.lamp` supplies the center to the renderer and movement code.
Reserve the inner cells around the glass all day, including saved arrivals,
so no visitor has to move when the light comes on. Keep the halo accessible.
Check `wideWater()` for the larger swimmers and apply `skirtLamp()` after
altitude and formation offsets for flyers. [Lantern tests](../tests/lantern.test.mjs)

For a close exchange such as P-41, set `reach` in the moment definition.
The pair needs a clear line across the same habitat. Check the available
roles against the roster and choose an approach that leaves room for
both silhouettes. Add the prop to `src/encounter-art.ts`. Use the shared
clock and interpolated positions so a tap holds the prop with the actors.
For paw prints and wakes, keep at most 24 actual positions on each
participant. Draw them beneath the sprites and release them with the scene.
Add the fixture to `tests/signature-captures.mjs`, update both field-note
tables and check the new scene in ordinary sessions as well as a demo.

To adjust night lighting, use `firefly()` in `src/atmosphere.ts`. Both
passing groups and ambient lights use this curve. Keep the small shimmer
separate from the long fade. Run `node --test tests/fireflies.test.mjs`
to check speed, changes in brightness and the number of visible lights
in each season.

The complete original release is preserved at `v1.0.0`. The English website and
interface are introduced in `v1.1.0`. Read [AGENTS.md](../AGENTS.md), the
[README](../README.md), and [asset notices](../THIRD_PARTY_NOTICES.md) first.

## Vary visitor entrances

When testing new arrival routes, preserve the current visit on reload.
`visitRandom` carries the ordinary visit stream forward, `lastTrails` records
the last trail end for each species and `lastEast` remembers the most recent
visitor to the far bank. They are optional in older saves. Keep trail
reservations ahead of entrance preferences and let an east-bank resident
return even if it made the previous crossing.

## Extend a local reaction

Follow the landed petal through the engine. A blossom and wind create a world
point, the petal drifts there, and the landing calls
`w.cozy.notice(w, point, 'petal', event.id)`. The witness code checks for a
nearby available resident. The responding resident can interrupt a walk, turn
to the landing and recover its previous goal. Keep the trigger and the point
together when adding an environmental signal. A lake variant must use a
reachable water cell and ripple at the waterline. A land variant can leave a
short-lived object on open ground. Check both with the witness absent and a
departure already in progress.
[Weather cues](../src/meadow-weather.ts) · [Witness responses](../src/cozy-witnesses.ts)

For a new resident, start with the species recipe below. As a worked example,
trace Lotad (270) through the species data, its signature groups, its
shallow-water home and the leaf moment P-08. Register a new species in its
own name with an appropriate travel mode and genuine normal/shiny sprites.
Add a compatible role to the appropriate group and test a clear slot, a blocked
shore and a missing native pose. The renderer can use an ordinary compatible
idle or swim sheet while the body turns or waits. Assign a native clip only
when its direction, offsets and paired shiny frames have been checked.
[Resident identities](../src/signatures.ts) · [Neighborhood code](../src/neighborhood.ts) · [Home and bond rules](NEIGHBORS.md) ·
[All 150 rendered routines](SPECIES_ROUTINES.md) · [Moment routes](../src/moment-direction.ts) · [Asset requirements](ASSETS.md)

For coordinated movement, give both residents a reachable lane and a reason to
join. G-29 starts from a destination the leader has already chosen. G-04
preflights the outward and return routes, then triggers the follower after the
leader has really moved. G-28 transfers one object only when the resident is
within reach. G-15 reserves a separate water lane for each swimmer before either
one turns. Exercise both completed and interrupted scenes, checking the bodies'
displacements, their separation, and the final object or destination.
[Paired walks](../src/shared-walk.ts) · [Leaf contacts](../src/leaf-pass.ts) ·
[Schooling](../src/schooling.ts) · [Physical regression tests](../tests/shared-walk.test.mjs) · [Natural frequency audit](JOINT_ACTIONS.md)

Camera settings belong to presentation. Project input through the displayed map
rectangle into the 512 × 300 world and send only accepted world points into the
simulation. `src/display.ts` defines the optional stretch limit and the transforms
for each view. Custom zoom multiplies both axes of the Whole scene scale by
the same factor. Fill and Custom zoom store pan as a fraction of the available
travel on each axis, so a saved view can be reopened at a different resolution.
Keep the playable boundary legible when revising the woodland frame. Check an
actual arrival at a margin in motion. Use the resize, gesture and camera-invariance
tests when extending framing.
[Display guide and test matrix](DISPLAY.md) · [Adding a species field note](FIELD_NOTES.md)

For a cue that changes swimming lanes, see how `water-replies.ts` searches for
a second leg that is both visible and safe near the shore. To extend berry
hand-offs, carry the existing fruit record through each phase in `orchard-offer.ts`
and `CozyScenes`. A single harvested slot should correspond to one edible item.
Append new trees to the orchard's saved order, even when adding a tree between
two older trees on the map. Test migration with a partially picked crop.
[Water replies](../src/water-replies.ts) · [Offer positions](../src/orchard-offer.ts) ·
[Transfer tests](../tests/orchard-offer.test.mjs)

## Start a future Codex conversation

Copy this prompt and replace the requested change:

> Work on https://github.com/Alexmmarin94/pokemon-living-world.
> Read AGENTS.md and docs/EXTENDING.md. Keep all text in English and preserve
> the approved pixel art, quiet pacing, and saved-world compatibility.
> I want to add [specific change]. Review the current code, edit the sources,
> regenerate the distributable builds, and run the relevant checks. Report
> what you tested and any remaining limitations. See docs/HOSTING.md for the
> existing live Site; reuse its identity when publishing an authorized update.

Keep existing edits safe and create a feature branch:

```sh
git status --short
git switch -c feature/my-change
npm ci
npm run dev
```

Use Node.js 24 (`nvm use` if available) and Python 3. The development server
prints its address. `npm start` serves the existing build on port 4173; it does
not rebuild changes. End users do not need Node for a downloaded prebuilt copy.

## Project map

| File or directory | Responsibility |
| --- | --- |
| `src/main.ts` | Loading, controls, render loop, saving, and sleep recovery. |
| `src/world.ts` | Simulation, population, invitations, and coordination. `STEP = .125` seconds; drawing FPS is independent. |
| `src/rest.ts`, `rest-fire.ts` | Bedtime cues, choosing a host, walking to the fire, sleep, brief stirs, rare flights and waking. |
| `src/resident-picking.ts`, `resident-card.ts`, `note-art.ts` | Body pixels, bilingual cards, habitat headers, shiny stars and the close-up. |
| `src/quiet-poses.ts` | Species-specific stretches, yawns, facial details and the scheduler for ordinary pauses. |
| `src/feeding.ts` | Per-species bite timing, beak or mouth position, fruit movement and crumbs. |
| `src/types.ts`, `settings.ts`, `random.ts` | Shared types, profiles and bounds, URL options, and seeded randomness. |
| `src/behaviour.ts`, `navigation.ts` | Resident states and obstacle-aware movement. |
| `src/passing.ts` | Personal space, continuous route checks, yielding, detours and trail pacing. |
| `src/resident-visits.ts` | Trail entrances, covered grass positions, and return routes to the lake. |
| `src/spawning.ts`, `swimming.ts`, `flight.ts` | Eligible arrivals, water poses, and airborne paths. |
| `src/encounters.ts`, `dialogue.ts` | Pair selection, approach, conversational turns, and speech bubbles. |
| `src/special-visits.ts` | Independent active-time clocks, a bounded request queue, Gyarados and legendary routes. |
| `src/special-arrival.ts` | Warning, reachable retreat slots, scene reservations and release of the original residents. |
| `src/landscape.ts`, `water.ts`, `seasons.ts`, `season-art.ts` | Water masks, seasonal time and overrides, cached terrain palettes, fallen leaves and weather particles. |
| `src/orchard.ts`, `environment.ts` | Crops, weather, clock, and persistent environment state. |
| `src/rain.ts`, `spawning.ts` | Shower reactions, amphibian replacements, puddles, type preferences and recent visitors. |
| `src/stepping-stone.ts`, `resident-visits.ts` | Two-stage hops, shoreline approaches, trail arrivals and departures. |
| `src/renderer.ts`, `daylight.ts`, `atmosphere.ts`, `events.ts` | Depth order, pixels, lighting, water, and effects. |
| `src/ui.ts`, `quick.ts`, `icons.ts` | Advanced settings, quick controls, and the visitor picker. |
| `public/art/` | Species, ecology weights, terrain, and map. `scripts/scenery.py` generates the landscape. |
| `public/local-assets/` | Directional sheets, integration manifests, and credits. |
| `scripts/build.mjs` | TypeScript checking, static build, and standalone HTML generation. |
| `tests/` | Simulation, assets, tools, HTTP, browser, and long-running checks. |

Edit sources rather than generated files. `dist/`, `Pokemon-Living-World.html`,
and `plash/index.html` are tracked outputs so downloads work immediately.
`npm run build` does not redraw the terrain: run `python3 scripts/scenery.py`
only when changing that generator. All interface and documentation text is English.

The trail entrances start at paved cells along the top and bottom of the map.
Keep the first walking row at each opening clear of the fade for the largest
ground poses in both palettes. The trail and its shoulders inside the margin
are reserved for crossings. The vertical fade for dry ground poses follows
the crossing itself. Use `crossingTrail()` for both greetings and field notes.
An ordinary approach to the exit is still interactive until the final leg.
Use [residentEdges](../src/frame-edges.ts) for both the body and its shadow.
Walkable banks remain opaque right up to the trees. Test the crossing with
and without the forest frame in [bank-browser.mjs](../tests/bank-browser.mjs).
For a new grass visitor, check the normal and shiny resting
poses against a foreground tuft at native scale and in the wind. The saved
visit can carry a pending arrival so a reload resumes it at the same place.
[Arrival and departure routes](../src/resident-visits.ts) ·
[Route and reload tests](../tests/resident-visits.test.mjs)

For a walking or swimming scene, give each resident a path and use
`advanceRoute(world, resident, dt, speed)`. It checks every segment the
resident could cover, including fast retreats. A detour replaces the start
of the same path array, so a scene can keep its reference. If the destination
is occupied, ordinary walkers and swimmers may stop a little short. Check
the actual distance before triggering an action that requires contact.
An exit can take another route. When a landing is crowded, the navigation
search accepts a predicate to find the nearest free place to wait away
from the opening. Flying visitors travel above this layer.

The footprint follows the feet and stays stable through animation changes.
Keep the extra clearance around sleepers. On land, one walker can yield for
0.4–0.9 seconds while the other turns. Use `walkSpeed()` for pacing a shared
route and let `advanceRoute()` handle every obstruction. A second stop
condition can leave both partners waiting for each other. Use the actual
gait change to decide whether to draw a step or a quiet stance.
Check both directions at normal speed and with the camera zoomed in.
[`?preview=passing`](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=passing&time=13&weather=clear&seed=5256&view=zoom&zoom=3&pan=0.26,0.52)
starts with a direct route through a sleeping neighbor. The simulation
chooses the detour. See [crossing tests](../tests/passing.test.mjs) and
[sprite checks](../tests/passing-browser.mjs).

### The southern crossing

The rock at the outlet anchors `Navigation.crossing`. On this map the feet
move from (380, 252) to (398, 248) to (420, 252), or in reverse. Keep the
outlet closed to ordinary land and swimming routes. The dry tile at
(484, 108) connects the northeastern clearing to the eastern landing.
If you move a tree, check every dry tile on that bank.

Use `approachStone()` for an outing or a return to the trail. While the
visitor approaches on land, `crossing.elapsed` is negative. At the bank
`SteppingStone.control()` checks the landing and reserves the route.
The first pause takes 0.625 seconds, each flight takes 0.625 seconds,
and the stone gets a half-second pause. `stoneLift()` changes only the
rendered height. Paint the visitor after the rock and keep the shadow
under its feet. A saved visit resumes on a dry bank. Rest waits for
an airborne visitor to touch down.

Use [the west bank](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=stepping-stone&species=287&seed=287&view=zoom&zoom=3&pan=0.92,0.96)
or [the east bank](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=stepping-stone&from=east&species=161&seed=161&view=zoom&zoom=3&pan=0.92,0.96).
Change `species` to any ordinary walker's Pokédex number.

### Showers, puddles and winter visitors

Use [the shower preview](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=showers&seed=5282&view=zoom&zoom=2.6&pan=0.285,0.52)
to see a walker leave, a Grass type stay and a wader splash. It starts
with damp soil. In normal use the first drops wet the ground gradually.

- `Environment.showers` covers rain and drizzle outside Rest mode and
  the snowy part of winter. The forecast and the visible rain intensity
  are separate. At the first visible drops, `Rain.step()` releases scene
  partners and reserves departing walkers. Each departure starts once so
  a crowd can give way. A replacement becomes due after the walker leaves.
- Add both `walk` and `swim` to amphibians. Keep `grassTypes` and
  `iceTypes` in `spawning.ts` current for either type slot. Grass takes
  precedence over puddle play. A snow bonus applies to the probability
  after rarity weights, with a ceiling of 100%. The special sky visit
  chooses Articuno half the time in full snow. The timer stays unchanged.
- `pools` and `poolSize()` define both the visible ellipses and the
  contact test. Keep them on dry walkable tiles outside the trail fade.
  `landings` drives both jump timing and spray. Wetness and `dryLeft`
  survive reloads. A dry minute clears the ground regardless of solar speed.
- `DAY_MINUTES` sets the default to 28.8. The clock still stores linear
  phase, so the existing dawn and dusk curves retain their proportions.
  Legacy Plash links and saved defaults at 36 migrate once. Explicit new
  36-minute choices carry `clock=custom`.

Run `node --test tests/showers.test.mjs` after rebuilding. For new
carriers, check the reach and mouth height in `feeding.ts`. `berryGrip()`
caches a contact point from the alpha mask for each direction and frame.
The rear views draw the berry first so only the outside edge shows. The
[feeding browser test](../tests/feeding-browser.mjs) compares the original
body and fruit pixels in both palettes.

### Greetings and field notes

`World.react()` records a temporary greeting for the selected visitor.
`World.holding()` pauses its activity for five 125 ms ticks. Keep its path,
heading, animation and remaining visit time intact. A chat partner or shared
scene waits on the same clock. A berry meal and a paused viewer get the
mark alone. Check [the tap tests](../tests/tap-reactions.test.mjs) when
adding another activity with a separate timer.

In [dialogue.ts](../src/dialogue.ts), `tapPose()` supplies a short glance
and lift. `tapMark()` draws an outlined glyph above the actual painted body,
including the waterline and flight height. Use `balloon()` for conversation.
The card reserves space for the bodies and marks, then fits inside the
visual viewport. Keep its close button and magnifier at 44 CSS pixels on
the visible screen.

[`note-art.ts`](../src/note-art.ts) paints the three headers and shares the
gold star drawing with the map. A shiny's glint clock starts on its first
visible frame and uses its existing phase. Keep the shiny roll and movement
random stream independent of the drawing rate. The magnifier copies the
selected frame directly into a canvas inside the note. Test a visitor with
an unusually long name, a swimmer, a flying visitor, a paused encounter
and a touchscreen at 3× zoom. [Browser test](../tests/resident-card-browser.mjs)

## Recipe 1: add a Pokémon

The catalog, sprite manifests, and behavior must agree. Review each new sheet's
source, conditions, and attribution. An ignored personal PNG can become embedded
in a tracked HTML build; review generated outputs as well as source files.

Here is Pikachu's existing catalog entry, with its current values:

```json
{
  "id": 25, "name": "Pikachu", "heightDm": 4, "source": "collab-recolor",
  "habitats": ["meadow", "grove"], "rarity": "uncommon", "size": 18,
  "speed": 5.8, "period": "day", "weather": "fair", "social": 0.76,
  "special": "greet", "abilities": ["walk"], "visit": [90, 235],
  "cooldown": 145, "art": "25"
}
```

1. Add an entry to `public/art/species.json` with a unique Pokédex `id` and an
   `art` key matching its manifest entry, normally the ID as a string. Start from
   an existing species with similar movement. `Species` in `src/types.ts`
   describes the operational fields; `source` records provenance.
2. `habitats` selects eligible locations. `abilities` contains capabilities such
   as `walk`, `swim`, or `fly`. Read `fits()` in `src/spawning.ts` and the navigation
   rules before choosing them. For amphibians, inspect Mudkip or Wooper; changing
   a habitat label alone does not define a new movement mode.
3. `period` and `weather` affect eligibility in `src/environment.ts`. `rarity`
   uses the categories and weights in `public/art/ecology.json`. `visit` and
   `cooldown` are seconds; `speed` is logical movement speed; `social` influences
   encounters. `size` helps determine spacing, rather than freely scaling the
   sprite. `heightDm` is reference data. Preserve native sprite pixels.
4. Create the catalog entry **before** importing its permitted sheets. For example,
   to replace Pikachu locally:

   ```sh
   python3 scripts/import_sprites.py 25 ./my-sprites/0025 \
     --shiny ./my-sprites/0025/shiny \
     --credit "Author, source URL, license, and modifications"
   npm run build
   ```

   `AnimData.xml` and `Walk-Anim.png` are required; Idle and Sleep are optional.
   A distributed species must have a reviewed shiny counterpart; do not omit it
   from the universal 1/2048 selection. The importer validates and trims the
   sheets, copies them to `local-assets/custom/`, and updates
   `public/local-assets/overrides.json`. It also updates `dist/` if a build exists.
   It neither adds catalog entries nor downloads images.
5. The base manifest is `public/local-assets/residents/pack.json`. `Assets` in
   `src/assets.ts` prioritizes overrides, validates paths/dimensions, and selects
   animation fallbacks. For a permanent new species, register its reviewed `walk`
   and other sheets in `pack.json`, using the importer-returned structure and
   paths to resources that will actually ship. Tests and the soak simulation
   read the base pack too; an override alone is insufficient.
6. Each `Frame` has `file`, `w`, `h`, `frames`, `dirs`, `anchorX`, `anchorY`,
   `durations`, and optionally `feet`. Rows are south, southeast, east, northeast,
   north, northwest, west, and southwest. The PNG must be `w × frames` wide and
   `h × dirs` high, with one or eight rows. See `validFrame()` in `src/assets.ts`.
   Read `src/flight.ts` for flyers and `src/swimming.ts` for water poses. Add a
   turning profile after checking the exact normal and shiny sheets at the
   waterline. Review a sustained vertical frame cycle separately. Preserve
   Magikarp's `swim`/`shinySwim` sheets and horizontal symmetry.
7. Update the pack credits and their documentation copy, plus
   [ASSETS.md](ASSETS.md) and [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
   The builder embeds notices in both standalone HTML files.
8. Check natural arrivals and manual invitations by name, ID, and habitat. Inspect
   both directions, scale, resting, swimming, and flight as appropriate. Use fixed
   seeds and time settings for comparisons.

`tests/world.test.mjs` checks every sheet against `pack.json` and covers the
**43 ordinary swimmers** and their turn poses. Update the counts in the catalog
and swimming tests when adding species. Preserve coverage for sheets, pose
selection, and the visitor picker.

## Recipe 2: add an interaction

Follow an existing greeting through the complete path:

1. `Encounters.update()` in `src/encounters.ts` selects available residents.
   `meetingSpots()` checks a clear path, shared medium, visibility, and spacing.
   Both residents enter `approach` toward facing positions. Plans expire, and
   quiet intervals keep encounters occasional.
2. `startConversation()` calls `meet()` in `src/behaviour.ts` to check distance and availability, clear paths,
   turn the residents toward each other, and set `partner`, `interaction`, and
   `social`. Current interactions are `bow`, `play`, and `follow`, selected with
   the seeded generator. Duration is 9–11.5 seconds.
3. `World.step()` in `src/world.ts` advances simulation and waits, and invokes
   encounter checks periodically. Movement and `decide()` in `behaviour.ts`
   return residents to ordinary activity. New interactions must handle a
   departing partner, cancellation, sleep, and population limits without
   teleporting residents or leaving them stuck.
4. `topicFor()` selects a shared story when the pair meets. The story stays
   the same through a weather change. To add one, put three related symbols
   in `stories`, include the topic in a habitat or weather choice, and draw
   any new icons in `src/dialogue.ts`. Follow `garden` for the sequence from
   sprout to flower to butterfly. `lineFor()` alternates the replies.
   The previous subject is excluded before selection. Use the existing pair
   key and duration to choose among candidates without extra random draws.
   `exchange()` ties the physical reply to that same clock. A short lean,
   pause or bow can give the other speaker time to respond. Keep the final
   offset at zero, cap lift in the water and honor reduced motion.
5. `src/renderer.ts` draws the bubbles after the lighting pass, above the
   resident's head, while the pair remains valid. Keep integer coordinates,
   readable contrast, and crisp pixels.

Try `?preview=encounter&topic=race`, `duet` or `shade` for repeatable
examples. Run `node tests/conversation-frequency.mjs . 12` to count starts,
topics, consecutive repeats and time spent chatting in six Natural sessions.
The [validation notes](VALIDATION.md) explain the sample and give a baseline.

For a new social action, extend `Resident.interaction`, selection in `meet()`, and
responses in `lineFor()`. Use a seeded demo to inspect it rather than changing
the global encounter frequency just to make a screenshot easier.

Extend the existing “A natural crossing…” and “Aquatic visitors…” tests to check
approach without crossing obstacles, mutual orientation, turn order, duration,
separation, and return to normal movement. Include a departing partner and
blocked paths, and retain the one-pair-at-a-time behavior. Check that 15, 30, and
60 FPS do not alter simulation timing. The viewer demo is
`?preview=encounter&seed=6954&time=13&weather=clear`.

For other systems, start with `orchard.ts` (berries), `environment.ts` (weather
and clock), `daylight.ts` (light), and `settings.ts` (values and bounds). A new
setting needs validation, defaults, controls, URL support, and old-save handling.

## Persistence and compatibility

Current keys are `living-world.settings.v2` and `living-world.habitat.v1`.
`readPrefs()` migrates v1 preferences; `cleanHabitat()` validates the environment.
Crops, the weather cycle, extraordinary clocks and bounded neighborhood records persist.
Ordinary active visits can resume with their identity and flight. Scene reservations and
witness reactions are rebuilt from valid local conditions. Sleep
recovery is capped at four hours. Demos keep their progress separate from the
wallpaper, and `wallpaper=1` ignores demo setup. Do not clear storage to avoid
writing a migration. Changing language must not change these keys or URL values.

## Validate and deliver

```sh
npm ci
npm run build
npm test
python3 tests/tools_test.py
npx playwright install chromium
npm run test:browser -- chromium
node --expose-gc tests/soak.mjs 72
git diff --stat
git status --short
```

The browser test also accepts `webkit` (the default): install it first with
`npx playwright install webkit`. An existing Chromium can be selected with
`WORLD_BROWSER_EXECUTABLE=/path/to/chromium`. Captures go to a temporary directory
unless a second argument supplies another path. The test checks HTTP controls
and both local HTML files with HTTP requests blocked. Automated WebKit is not
the same as testing the native Plash application.

Update [VALIDATION.md](VALIDATION.md) with observed results and limits. Use a new
release tag rather than replacing an old one. Review generated HTML, new images,
notices, and private information before committing. CI checks the build, output
synchronization, simulation tests, Python tools, and browser behavior; it does
not publish artifacts. Hosting updates use the existing Site described in
[HOSTING.md](HOSTING.md).

## Update or recover on another computer

For a clean working copy, `git pull --ff-only` updates the project. Preserve
personal changes on a branch or in an external backup before pulling; do not
force an update over them. The approved sprite pack is already in the repository.
After source changes, use `npm ci` and `npm run build`.

Download a release ZIP into a separate folder to restore that version, or use
`git worktree add ../pokemon-living-world-v1 v1.0.0` for the original snapshot.
Do not overwrite newer code with an old ZIP. Keep personal `custom/` sheets,
`overrides.json`, credits, and added catalog/manifest records together when
moving customizations. Browser and Plash progress lives in their local storage,
not in Git or a ZIP; a new computer starts a separate world.

## Adding a berry animation

Start with [the orchard close-ups](../README.md#at-the-berry-trees). Set
`species` to a walking or amphibious visitor’s number. Compare both palettes
by adding `shinyChance=1` to the isolated preview. The guest approaches the
second tree using the normal pathfinder. A missing entry falls back to Pikachu.

1. In [feeding.ts](../src/feeding.ts), add a `bites` entry for the species.
   Choose a style and one to three bite times within the 2.4-second meal.
   Allow the first 0.6 seconds for pickup and the last 0.6 for swallowing.
2. Measure the mouth from the foot anchor at native resolution. Reach is
   horizontal distance in pixels and height is measured up from the soles.
   Zero reach uses the front view. Positive reach selects the profile facing
   the fruit. Check both directions. Use the final optional fields to choose
   a chewing frame and follow a change in mouth height or reach.
3. Use a paired `Eat` clip where available. Otherwise, check the idle poses
   for that species. A shiny walking sheet can stand in for a missing idle
   pose, so keep its neutral frame. Draw the subject at its original scale.
4. Preserve the `Snack` origin, cultivar and slot. The orchard or gift owner
   transfers one whole berry once. The visible bites never spend another fruit.
   Keep the eating clock separate from a longer solo action in `CozyScenes`.
5. Rebuild and run [feeding tests](../tests/feeding.test.mjs). Both browser
   suites [check contact](../tests/feeding-browser.mjs) between the actual
   sprite and the remaining fruit before every bite. Inspect the result too.
   A pixel touching an ear would pass the contact check.

## Changing seasons and bedtime

The saved `Seasons.phase` advances on real timestamps. Read `season.blend`
for the visible season, including a manual choice. Mix both contributions
for effects that should appear gradually. Keep new inks in `season-art.ts`
and restrict recoloring to the terrain and scenery atlases. Inspect the same
seed at midday in all four seasons, including the outer frame. Check that
the lake remains navigable and that the shoreline still covers each swimmer.

`Settings.rest` temporarily overrides the displayed hour. The underlying
activity profile and time settings stay intact. `World.step` runs the nighttime
controller in place of the ordinary encounter and spawn timers. Let an incoming
walker clear the trail margin and an airborne leap finish before taking control.
Release shared props and fruit through `CozyScenes`. Keep the sleep schedule
on its own random stream and clear transient cues on wake.

[`NightCamp`](../src/rest-fire.ts) chooses the nearest eligible resident,
including an arriving Fire-type. If none is available, one overnight
visitor from `campHosts` can enter even at capacity. Start at a seeded
offset and advance the saved `campCursor` only after a successful arrival.
Reuse the normal trail reservation and save the visitor's identity.
If both entrances are full, let a neighbor step
aside. Reserve the host's walk, keep the logs clear of props and water,
and try the grass beside the central path first. A crowded site can shift
to the next reachable spot. The host lights the fire after arriving.
Rest keeps rain outside the clearing. Waking clears the camp and resumes visit timers.

Use [quiet-poses.ts](../src/quiet-poses.ts) for a yawn or stretch that fits
an existing idle interval. Each entry lists the original frames in order.
Repeat a frame to hold the full stretch or the top of a breath. Use world
time because a resident’s visit clock pauses in Rest mode. Limit eyelid and
mouth details to the exact drawings they fit. Moving or joining another
scene clears the pose. The daytime scheduler has its own random stream.
Pikachu's bundled idle sheet includes a jump in frames 1–5. Keep its idle
and yawn on the neutral first frame, with the eyes and mouth aligned to
the feet. Check the shiny walking sheet too, as it supplies the shiny idle.
For long pauses `idleDrawing()` uses the three north-facing Sit frames.
Their soles are at rows 23, 25 and 28. Wurmple uses its flat first drawing
between steps. Check both palettes in `tests/passing-browser.mjs`.

[Slakoth's walk](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=slakoth&time=13&weather=clear&seed=287&view=zoom&zoom=3&pan=0.22,0.54&notes=1)
uses the original sheets in both palettes. `slakothFrame()` selects frames
3 and 0 for diagonal pulls. It holds frame 3 for diagonal stops and uses
idle frame 1 for straight stops. The seven-pixel stride follows distance
traveled, so a stopped walker keeps its paws planted. Keep these indices
specific to the bundled artwork.

The first stir is due after 23–36 seconds. Later starts are 29–58 seconds
apart when events are enabled. A single resident can stir at a time. A short
walk or drift goes 4–7 scene pixels along a clear stretch of the same terrain,
then returns. Reserve 1.625 seconds at each end for a native yawn or
a sleepy speech bubble. Stretching visitors can use both their pose and
the bubble. Check that regular visitors, the fire and trail margins stay
clear, and that stopping Rest mode during a stir releases the resident.

Review poses in the normal and shiny palettes. In `swimming.ts`, each
waterline entry gives the rows submerged at the side, during a turn and
on the sleeping sheet. Keep the eye visible and leave custom imports
on their own anchors. Use `floatAsleep` in
`renderer.ts` for swimmers whose resting art lies flat on land. A resident
without a matching sleep clip keeps its own colors. For social actions use
`exchange()` in `dialogue.ts` to align the body and bubble with the reply.
Interpolate between simulation steps and round once at the final drawing
position so the original pixels stay sharp.

Run `node --test tests/rest.test.mjs` after rebuilding. The browser suite
also checks the settings round trip and captures the four seasons, goodnight
bubbles and the settled fire. Use `?preview=rest&season=autumn&seed=5255`
for a resident host, `?preview=campfire&weather=rain&seed=5255` for an
arriving Charmander, `?preview=campfire&species=37` for Vulpix,
and `?wallpaper=1&season=autumn&rest=1` for a normal
sleeping habitat with its own residents.

## Landscape and extraordinary visits

Read [EXPANSION.md](EXPANSION.md) for completed features, demo parameters, and
pending scope. Keep `Prop.k` as the semantic navigation/support identity;
`Prop.visual` only selects a crown variant. Render-only randomness belongs to
`Landscape`, never the population RNG. Cache image readback during construction;
do not call `getImageData()` inside a frame. Seasons use real timestamps, while
special timers use simulation steps only. Do not fast-forward visits after sleep.

New extraordinary actors use `appearance: "extraordinary"`, remain outside the
ordinary lottery, and reserve one shared transient place. Check paths and space
before creating the actor or consuming a shiny roll. Preserve natural timers on
manual invitations. A scene must wait for conversations and Mew to finish.
`SpecialVisits.start()` accepts a request; it does not immediately create an actor.
Keep warning, clearing and running phases separate. `SpecialArrival` plans
cardinal grid routes once per attempt, reserves distinct goals, and moves actors
through the existing `move()` function. Give amphibians priority for dry exits;
only pure swimmers may use the submerge fallback. Wait for every retreat before
entry, reserve the scene against newcomers, and pause participants' lifetimes
until release. Never teleport or replace residents. A stalled preparation must
release everyone before retrying. Persist only the pending request, not transient
actor references; older saves without a request remain valid.

`World.rollShiny()` owns the independent, persisted shiny sequence. Never test
asset availability to remove a species from the lottery. Supply matching variants
and fail explicitly on broken assets. Shiny pose fallbacks must stay shiny.
Legacy ordinary RNG draws are retained for the original 56 eligible species so
this refactor does not independently reorder existing arrivals.

The expansion importer accepts an already downloaded, pinned SpriteCollab tree:

```sh
python3 scripts/import_expansion_sprites.py /path/to/SpriteCollab
```

It records per-sheet source hashes, transformations, and author/license records
in `docs/third-party/expansion-sprites.json`. Review that record and both credits
copies before rebuilding. No build or runtime operation downloads new art.

## Cozy Clearing profiles and new scenes

The [complete catalog](CATALOG.md) records each addition's individual actions
and partner choices. To extend it, add an entry to `src/cozy-profiles.ts` with
two distinct action keys, a choreography key, and compatible partner IDs.
`src/cozy-sites.ts` maps actions to reachable existing features and rejects
positions with insufficient space. Keep the two existing trees and use their
actual ripe-fruit counter for all gifts. The drop is a bounded world object.
A reserved gift has one recipient and is removed once eaten.

`src/cozy-scenes.ts` runs the approach, pose, cue and release stages. The
participants keep their UID and palette. Pairs use separate slots when a route
exists, and releases clear temporary state and reservations. Add a demo in
`src/cozy-preview.ts` if a new scene is difficult to observe naturally. Viewer
demos may place fixtures and start the same controller. Do not write their
progress into a normal wallpaper save.

Keep species biases within the chosen rarity tier. `contextBias()` caps the
product of the optional preferences at 1.50. An upper state timer must always
let a flight leave at its edge. Lake poses and ground poses use different
anchors where necessary, and large swimmers require a broad route.

The sky trio uses `SpecialState.skyLeft` and `skyRandom`. Its observers pause
without losing their own remaining routes or visit timers. Keep flight margins
large enough for both source palettes, use the same flight interpolation for
manual and natural visits, and use the shared scene exclusion rather than
starting a second rare visitor. Save any pending visit by ID and direction.

`Environment.cycleHour` is the linear phase. `solarHour()` maps it to the displayed
hour. `virtualDay` distinguishes new saves and maintains the eight-night moon
cycle. Legacy values are migrated through `solarPhase()` to preserve the saved
hour. Real seasons, visit clocks, crop growth and weather still use their
existing time bases. See [Cozy Clearing](COZY_CLEARING.md) for the new URL examples.
