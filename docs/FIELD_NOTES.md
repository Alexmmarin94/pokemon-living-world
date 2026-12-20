# Resident field notes

The resident card pairs a short observation with the Pokémon you selected. English is the default, with a Spanish note available for every species. The 150 entries include Mew, Gyarados and all six legendary travelers. A note can point out something easy to miss, such as Magikarp facing upstream as it slips backward or Bibarel approaching the twig Bidoof just nudged. Each note describes something you might see over several visits. [English notes](../src/field-notes.ts) · [Spanish notes](../src/field-notes-es.ts) · [Playable species and scenes](SPECIES_ROUTINES.md)

## Greetings and shiny visitors

Tap a visitor for a quick look of surprise and a small **?** above its head.
After a little over half a second it carries on. If it was chatting, its
partner looks over with a **!** before the pair resume their conversation.
The marks appear on their own. Speech bubbles are for chatting.

A Pokémon eating a berry shows only a **!** and keeps eating. A sleeper
can stir without waking up. While paused, the mark appears without moving
the visitor. Turning off **Show Pokémon notes** keeps these greetings.
Walkers in the trail fade keep moving without opening a note.

The header shows the meadow, the lake or the sky. A shiny visitor has a
cluster of gold stars beside its name. Tap the magnifier to switch between
the note and a close-up of the actual drawing you selected. This also works
with the Spanish description and while paused.

| Wooper in the lake | Torchic under the magnifier |
| --- | --- |
| ![A lake illustration over shiny Wooper's field note](captures/framing/lake-note.png) | ![Shiny Torchic in the same card with the close-up active](captures/framing/shiny-closeup.png) |

[Try the three shiny visitors](https://pokemon-living-world.smokypanel7.chatgpt.site/?preview=encounter&time=13&weather=clear&notes=1&shinyChance=1).
This isolated preview leaves your saved visitors and normal shiny odds alone.

## Sources

The [two new encounters](SIGNATURE_BEHAVIORS.md#new-in-v1200) pair details
from the game Pokédex. Crystal describes Squirtle spraying water from its
mouth. Platinum describes the damp soil on a healthy Turtwig’s shell. In
Diamond, Vulpix controls balls of fire. Ruby describes Skitty chasing moving
objects. Watering a friend and playing with the wisp are original scenes
for this clearing. The other six helpers in the watering scene can each learn
[Water Gun by leveling up](https://github.com/PokeAPI/pokeapi/blob/564c498e77c5127dba2524e2fbca896de2843b40/data/v2/csv/pokemon_moves.csv)
in at least one game (move 55, learn method 1).

Seven notes in both languages follow the [pond and meadow stories](SIGNATURE_BEHAVIORS.md#new-in-v1190).
Psyduck’s headaches, Pachirisu’s charged fur, Bunnelby’s digging ears,
Tympole’s vibrating cheeks, Munchlax’s forgotten food, Lapras’s song and
Staryu’s luminous core are species traits. The individual replies, such as
Eevee returning after the stones fall, are inventions for this meadow.

The notes are original writing for this meadow. Species traits were checked against English Pokédex entries from the games, as transcribed in PokéAPI’s species flavor-text data. The actions, companions and timing come from the simulation. Pokémon and the original Pokédex material belong to their respective owners. [Pokédex on Pokémon.com](https://www.pokemon.com/us/pokedex) · [PokéAPI game-text source](https://github.com/PokeAPI/pokeapi/blob/564c498e77c5127dba2524e2fbca896de2843b40/data/v2/csv/pokemon_species_flavor_text.csv) · [Credits](ASSETS.md)

## Adding a note

1. Find the species’ National Pokédex number in the roster. Choose one recognizable trait and check it in an English game entry. [Species roster](../public/art/species.json)
2. Select a detail a viewer can recognize in the meadow. For a named companion, check the lead and partner roles, medium and conditions in the scene or species profile. Extraordinary visitors have dedicated arrival and departure sequences. [Daily habits](../src/daily-habits.ts) · [Signature scenes](../src/signatures.ts) · [Species profiles](../src/cozy-profiles.ts) · [Special visits](../src/special-visits.ts)
3. Give the entry the same number in both language tables. Aim for two short sentences, up to 220 characters in each language. Mention the species and frame occasional interactions as possibilities. Use idiomatic Spanish for the same observation, keeping the visible action and partners aligned. Both tables ship with the app and the standalone HTML. [English notes](../src/field-notes.ts) · [Spanish notes](../src/field-notes-es.ts)
4. Run `npm run build` and `node --test tests/field-notes.test.mjs`, then open the card in each language on a small viewport. The tests compare both tables to the roster, check that they name the same neighbors and verify the corresponding scene or species profile. [Coverage checks](../tests/field-notes.test.mjs)
