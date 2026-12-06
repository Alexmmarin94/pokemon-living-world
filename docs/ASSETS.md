# Graphics and visitors

## Optional gesture sheets

`public/local-assets/residents/gestures.json` contains 41 normal/shiny pairs.
The manifest records pixel dimensions, delays, anchors and supported compass
directions. Sit faces north and has one row. The importer adds transparent
padding for stable anchors and retains the original native pixels and palettes.
The runtime checks sheet dimensions, preserves the resident’s current palette
and uses ordinary movement if a matching gesture is missing. Run
`scripts/import_signature_sprites.py` with the pinned SpriteCollab source
checkout when updating these clips.
[Per-clip provenance](third-party/signature-sprites.json)

## Terrain and scale

The scene combines ground, depth-sorted objects, water, and lighting.
[scripts/scenery.py](../scripts/scenery.py) draws the terrain and exports the
map and images to `public/art/`. Motifs, colors, and tile sizes reference
[Pokémon Emerald's landscape](https://github.com/pret/pokeemerald/tree/master/data/tilesets/primary/general);
the clearing's layout is original to this project.

One sprite pixel occupies one logical scene pixel. The 512 × 300 canvas scales
exactly 2× at 1024 × 600, particularly suited to a small 7-inch display. Sprite
scale stays consistent across poses and directions. Heights from
[PokéAPI](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon.csv)
are catalog reference data, not a rescaling rule.

## Provenance

There are 60 regular species, Mew, and four extraordinary visitors, with shiny
resources for all 65 species. The directional sheets
use the Pokémon Mystery Dungeon style and come from
[SpriteCollab revision ab98894edd19bd1a818308467807445d8554a5bf](https://github.com/PMDCollab/SpriteCollab/tree/ab98894edd19bd1a818308467807445d8554a5bf).
For 19 species, shiny contributions were recolored to approximate normal palettes.
[Credits](../public/local-assets/residents/CREDITS.md) retain authors, animation
sources, license labels, and modifications. See [third-party notices](../THIRD_PARTY_NOTICES.md)
for the distinction between original code, landscape, data, characters, and sprites.

## Replace or add a species

The [catalog](../public/art/species.json) defines habitats, rarity, activity
periods, abilities, sociability, and visit timing. Category
[weights](../public/art/ecology.json) are 65, 25, 8, 1.8, and 0.2 across eligible
rarity categories. Mew and the four extraordinary visitors use separate timers
rather than this lottery.

For a new species, first create a catalog entry with a unique Pokédex `id` and
matching string `art` key. To replace a species, keep its existing entry.

```sh
python3 scripts/import_sprites.py 25 "/path/to/0025" --shiny "/path/to/0025/0000/0001" --credit "Author, source URL, terms, and modifications"
npm run build
```

The folder must contain `AnimData.xml` and `Walk-Anim.png`. Idle, Sleep, and a
shiny Walk folder are optional. Rows run south, southeast, east, northeast,
north, northwest, west, southwest; one-row sheets are also accepted. The importer
keeps supplied credits, writes custom images, and updates `overrides.json` without
overwriting the original sheets. Rebuild both standalone and HTTP versions.

Manual manifests can also define `fly`, `shinyFly`, `shinyIdle`, `swim`, and
`shinySwim`, `shinySleep`, `rearUp`, and `shinyRearUp`. See [pack.json](../public/local-assets/residents/pack.json) for frame
sizes, directions, timing, and anchors. PNG dimensions must match the declared
grid. Follow the [extension recipe](EXTENDING.md#recipe-1-add-a-pokémon) to
register new species in the base pack and update the tests.

## Lake, crops, and atmospheric effects

Magikarp has dedicated `swim` and `shinySwim` sheets. Directions 2 and 6 mirror
horizontally, preserving the crown, eye, and mouth height across its four poses.
Keep these keys when replacing its animation.

The swimming profiles name the exact normal and shiny sheets reviewed at
the lake's waterline. The 36 turning profiles use one front and one back
frame. The wake softens and continues to follow the sideways motion during
the brief turn. Six swimmers also have frame cycles for a sustained stroke
toward the near or far bank, where the wake follows that stroke. Temporary
asset fallbacks keep the side pose. [Swimming code](../src/swimming.ts) ·
[Brief turns](captures/lake-polish/swimming-turns.gif) ·
[Sustained strokes](captures/lake-polish/directional-swim.gif)

The scenery atlas includes original drawings of Oran, Pecha, Sitrus, and Cheri
berries. [orchard.ts](../src/orchard.ts) tracks ripening, variety, and remaining
fruit. [daylight.ts](../src/daylight.ts) prepares cloud silhouettes and leaf-light
masks; animation moves them in integer steps. Rain, wind, reflections, waves,
and lights are implemented by the project's rendering code.

![A visitor beside the berry trees](captures/orchard.png)

## Distribution

The complete approved sprite pack, notices, and ready-to-use builds are tracked.
Credits are also available in [docs/third-party](third-party/CREDITS-SpriteCollab.md)
and embedded in the standalone HTML. Nothing automatically downloads new sprite
material during building or running the application. The hosted version serves
the same packaged assets over HTTPS.

New personal imports under `custom/` are initially ignored by Git, but a build
may embed them in tracked outputs. Review their conditions and attribution before
publishing a new build. Keep such customizations backed up separately.

## Expansion provenance

Gyarados uses genuine Idle and RearUp poses; the three legendary runners use
genuine directional Walk poses at native pixel size. Mew's blue variant uses
Float, as does shiny Noibat. Missing shiny Walk/Idle/Sleep resources for Purrloin,
Foongus, and Clauncher were imported from the same pinned revision. These sheets
were trimmed and repacked without resizing, rotation, or palette replacement.
Per-sheet hashes, source actions, dimensions, and author/license records are in
[expansion-sprites.json](third-party/expansion-sprites.json). Their full credit
tables are embedded in both offline builds.

In v1.2.1, the owner supplied the selected upright Magikarp proposal for integration.
Its normal and shiny swim PNGs are preserved byte for byte: eight directions,
four 27 × 28 frames, anchor (13, 26), with only the tail changing. `surfaceCut: 7`
sets its immersion; `Frame.surfaceCut` is optional and must be an integer from
zero through `anchorY`. Other sheets retain their previous defaults. Routes,
water poses, jumps and dive logic remain unchanged. The quick-settings portrait
uses the same swim sheet. Source references are in the credits and exact input
hashes in [magikarp-swim.json](third-party/magikarp-swim.json).

## Cozy Clearing sprite import

The 85 additions use the same pinned SpriteCollab revision. Each keeps its
separate normal and shiny Walk, Idle and Sleep. Lake residents also have repacked
Swim sheets and sky visitors have separate Fly sheets. Clefairy provides Dance.
A build uses these checked-in files directly. The importer takes a local audited
source tree and requires Pillow.

```sh
python3 scripts/import_cozy_sprites.py /path/to/SpriteCollab
```

[Import inputs](../scripts/cozy-sources.json) name the base forms, action choices,
and catalogue metadata. [Per-sheet provenance](third-party/cozy-sprites.json)
identifies the exact source PNG, input hash, source frame indices, and author
records. The importer trims transparency and repacks without resampling or
recoloring. It corrects the east/west Float profiles for Squirtle, Totodile,
Spheal and Piplup and chooses oblique Staryu profiles. Shellder can swim
backwards in its native pose. Lotad uses Idle frames 0 and 2, with a per-sheet
waterline that exposes the horizontal leaf and upper face. Goldeen uses stable
Idle poses. Land Walk sheets remain available on dry ground.

Large Mantine and Lapras use wide, central water routes. Slowpoke, Vaporeon,
Lombre, Ludicolo, Corphish, Bibarel and Politoed use shallow profiles rather
than full diving behavior. A ground sprite is never stretched to imitate
swimming or flight. Pidgey uses FlapAround 0–1, Illumise uses Hover 2–11 and
Altaria holds an extended-wing pose between brief native flaps. Unverified
optional gestures use the original Idle or Sleep and small separate visual cues.
Magikarp's original approved replacement remains byte-identical.
