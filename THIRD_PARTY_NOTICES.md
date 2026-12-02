# Licencia y créditos por recurso

El claro es un proyecto de fans no oficial. No está afiliado a los titulares de
Pokémon ni cuenta con su respaldo. La publicación del repositorio y la atribución
no conceden derechos adicionales sobre personajes, marcas u obras de terceros.

## Código y documentación

El código original y su documentación técnica se publican bajo la
[MIT License](LICENSE), conservando el copyright de Alejandro Marín Serrano.
MIT permite también uso comercial del código. No se extiende a los materiales
de terceros que se enumeran aquí ni sustituye sus condiciones.

La lógica de lluvia, viento, ondas, sombras, reflejos, iluminación y bocadillos
está implementada en `src/atmosphere.ts`, `src/daylight.ts`, `src/events.ts`,
`src/renderer.ts` y `src/dialogue.ts`. No utiliza servicios de clima, sonidos,
vídeos ni bibliotecas gráficas externas en tiempo de ejecución. Los iconos del
menú están definidos en `src/icons.ts`.

## Paisaje, datos y marcas

| Material | Procedencia y modificaciones | Alcance |
| --- | --- | --- |
| `public/art/ground.png`, `scenery.png`, `map.json` | Generados por `scripts/scenery.py` y `scripts/pixels.py`; trazado propio del proyecto. Motivos, colores y baldosas toman como referencia [Pokémon Esmeralda](https://github.com/pret/pokeemerald/tree/master/data/tilesets/primary/general). No se distribuye una ROM ni se descarga un tileset durante la compilación. | Se publica la implementación propia. La referencia estética y las representaciones reconocibles de la franquicia no se presentan como una licencia sobre Pokémon. |
| `public/art/species.json` | Nombres y números de Pokédex; alturas referenciadas a [PokéAPI](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon.csv). Hábitats, velocidades, rareza, sociabilidad y horarios configurados para este mundo. | Los nombres y personajes conservan los derechos de sus titulares. Datos referenciados a Paul Hallett y colaboradores de PokéAPI; se conservan sus [avisos BSD de tres cláusulas](docs/third-party/LICENSE-PokeAPI.md). |
| `public/art/ecology.json` | Pesos de aparición configurados en este proyecto. | Configuración original. |
| Nombres Pokémon, Hoenn, personajes y marcas | Sus respectivos titulares, incluidos Nintendo, Game Freak y Creatures. | Sin afiliación ni respaldo; MIT no concede derechos de marca ni sobre los personajes. |
| Capturas y `docs/Residents.png` | Renderizados de esta aplicación; la lámina y las capturas originales pueden incluir sprites. | Mantienen las condiciones de los gráficos representados. Las nuevas capturas `public-*.png` se generan con población cero. |

## SpriteCollab y animaciones de personajes

Se incluye el paquete completo de la versión aprobada en
`public/local-assets/residents/` y su copia en `dist/`. Los HTML autónomos
contienen las mismas imágenes y sus avisos. Estos materiales **no se relicencian
bajo MIT**.

- Fuente fijada: [SpriteCollab, revisión ab98894edd19bd1a818308467807445d8554a5bf](https://github.com/PMDCollab/SpriteCollab/tree/ab98894edd19bd1a818308467807445d8554a5bf).
- [Créditos por especie, animación y autor](docs/third-party/CREDITS-SpriteCollab.md).
  Se conservan los enlaces y etiquetas originales `PMDCollab_1`, `PMDCollab_2`
  y `CC_BY-NC_4`; estas últimas identifican los registros expresamente marcados
  CC BY-NC 4.0. No se reinterpretan las otras etiquetas como MIT.
- [Política de contribución y uso](https://github.com/PMDCollab/SpriteCollab/blob/ab98894edd19bd1a818308467807445d8554a5bf/README.md#submission-and-use-policy): atribución y uso no comercial de las aportaciones, con referencia a CC BY-NC.
- [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) y
  [texto conservado](docs/third-party/LICENSE-SpriteCollab.md). Exige atribución,
  indicación de cambios y uso no comercial; no permite añadir restricciones
  que impidan lo autorizado por esa licencia.

Los autores y registros individuales constan en la tabla de créditos, incluida
la atribución a Chunsoft cuando procede. Los permisos de los colaboradores solo
abarcan sus aportaciones: no acreditan una autorización general de los titulares
para redistribuir los originales de los juegos o los personajes. Esa autorización
no queda establecida por los documentos del paquete. La inclusión de la copia
completa no elimina esta limitación ni certifica derechos de redistribución.

Las hojas se recortaron por sus márgenes transparentes y se reempaquetaron.
En 19 especies se adaptó la paleta shiny sobre fotogramas de Chunsoft para
aproximar los colores normales; el mapa de colores se conserva en
`public/local-assets/residents/palettes.json`. Se seleccionaron poses de vuelo
para las hojas `fly`, `shinyFly` y `shinyIdle`. Magikarp cuenta con una adaptación
de natación en `swim` y `shinySwim`, de perfil, con direcciones horizontales
simétricas. `src/swimming.ts` filtra poses de giro o salto de otros nadadores.
Estas transformaciones no alteran las condiciones de las fuentes.

Las copias de créditos dentro del paquete y el `<template id="asset-credits">`
de los HTML se mantienen. Si se añade una hoja personal, su `CREDITS.txt` se
incorpora también al HTML durante la compilación.

## Herramientas de desarrollo y publicación

TypeScript (Apache-2.0), Vite (MIT) y Playwright (Apache-2.0) son dependencias de
desarrollo fijadas en `package-lock.json`; no se versiona `node_modules/` ni se
incorporan estas bibliotecas al motor del fondo. Sus paquetes conservan sus
propios textos de licencia y dependencias transitivas.

Referencias consultadas el 2 de diciembre de 2026:
[MIT](https://opensource.org/license/mit),
[política de SpriteCollab](https://github.com/PMDCollab/SpriteCollab/blob/ab98894edd19bd1a818308467807445d8554a5bf/README.md),
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/),
[términos de GitHub, contenido del usuario](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#d-user-generated-content).
Un repositorio público puede verse y bifurcarse conforme a los términos del
servicio; publicarlo no convierte los recursos de terceros en código MIT.
