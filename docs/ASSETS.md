# Gráficos y visitantes

## Terreno y escala

La ruta se compone de un suelo, objetos que se dibujan según su profundidad, agua y efectos de luz. El programa [scenery.py](../scripts/scenery.py) dibuja el terreno y exporta el mapa y las imágenes a `public/art`. Los motivos, los colores y el tamaño de las baldosas toman como referencia el [paisaje de Pokémon Esmeralda](https://github.com/pret/pokeemerald/tree/master/data/tilesets/primary/general). El trazado del claro es propio.

Cada píxel del personaje ocupa un píxel de la escena. El programa amplía el lienzo completo de 512 × 300 al doble en una pantalla de 1024 × 600. La escala es común a todos los fotogramas y no cambia cuando un Pokémon gira o levanta las alas. Las alturas de [PokéAPI](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon.csv) son una referencia del catálogo. La proporción visible es la de cada sprite.

## Procedencia

El catálogo incluye 60 especies habituales, 56 variantes shiny y Mew. Las hojas de [SpriteCollab](https://github.com/PMDCollab/SpriteCollab/tree/ab98894edd19bd1a818308467807445d8554a5bf) usan el estilo de Pokémon Mundo Misterioso. En 19 especies se adaptó una paleta shiny a los colores habituales. Los tonos de esas versiones son aproximados. Los [créditos](../public/local-assets/residents/CREDITS.md) indican las fuentes, las modificaciones y la autoría por especie. Las condiciones de los gráficos son independientes de la licencia MIT del código: consulta [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Cambiar una especie

El [catálogo](../public/art/species.json) define los hábitats, la rareza, los horarios, las habilidades y el tiempo entre visitas. Los [pesos](../public/art/ecology.json) por categoría son 65, 25, 8, 1,8 y 0,2. Se aplican a las categorías elegibles. Mew tiene una espera independiente y queda excluido de este sorteo.

Para añadir una especie, duplica una entrada de comportamiento parecido, usa un número de Pokédex único en `id` y ese mismo número entre comillas en `art`. Importa únicamente hojas que puedas usar. Para reemplazar una especie, conserva su entrada actual.

```sh
python3 scripts/import_sprites.py 25 "/path/to/0025" --shiny "/path/to/0025/0000/0001" --credit "Creator, source URL and terms"
npm run build
```

La carpeta debe contener `AnimData.xml` y `Walk-Anim.png`. Se admiten Idle y Sleep y una carpeta shiny opcional para Walk. Cada animación tiene una fila o bien ocho, en orden sur, sureste, este, noreste, norte, noroeste, oeste y suroeste. El importador conserva el archivo de créditos disponible, copia las imágenes locales y actualiza `overrides.json` sin sobrescribir los originales. Recarga el visor después de importar. Recompila para incorporar los cambios al HTML autónomo o al catálogo de la versión estática.

Si editas el paquete a mano, puedes definir `fly`, `shinyFly` y `shinyIdle` además de `walk`, `shiny`, `idle` y `sleep`. Usa [pack.json](../public/local-assets/residents/pack.json) como referencia de dimensiones, direcciones y puntos de apoyo. El tamaño real de la imagen debe coincidir con la cuadrícula del manifiesto.

## Lago y árboles

Magikarp tiene hojas de natación específicas en las claves `swim` y `shinySwim`. Las direcciones 2 y 6 son simétricas en horizontal. La corona, el ojo y la boca conservan su altura durante las cuatro poses. Si sustituyes sus animaciones, conserva esas dos claves o se usarán los perfiles de natación incluidos. [swimming.ts](../src/swimming.ts) filtra las poses de salto o giro de otras especies mientras están en el agua.

El atlas de `scenery.py` contiene ilustraciones a escala de las bayas Aranja, Meloc, Zidra y Zreza. [orchard.ts](../src/orchard.ts) controla la maduración y el número de frutos. Cada árbol conserva su variedad, el progreso y las ramas ya recogidas. [daylight.ts](../src/daylight.ts) prepara tres siluetas de nubes y un patrón de luz entre las hojas al inicio. La animación desplaza esos patrones en pasos enteros.

[Ver la cosecha en el prado](captures/orchard.png)

## Distribución y futuras incorporaciones

El repositorio v1.0.0 incluye el paquete completo aprobado y las tres salidas
listas para usar. Los avisos también están en
[docs/third-party](third-party/CREDITS-SpriteCollab.md), y los HTML incorporan
los créditos. No se descargan imágenes durante la compilación ni la ejecución.
Las nuevas importaciones a `custom/` se ignoran inicialmente en Git, pero al
compilar se pueden incrustar en las salidas versionadas: revisa su procedencia y
atribución antes de cualquier commit.

Los dibujos de suelo, vegetación y objetos se generan con `scenery.py` y
`pixels.py`; la lluvia, el viento, los reflejos, las sombras y las luces son
procedimientos del motor. El catálogo conserva referencias factuales a PokéAPI;
los datos de comportamiento son configuración propia. Los créditos distinguen
estas partes de las hojas de personajes y las marcas de terceros.

Para ampliar el catálogo, registrar una hoja en el manifiesto y actualizar las
pruebas, sigue la [receta de ampliación](EXTENDING.md#receta-1-añadir-un-pokémon).
