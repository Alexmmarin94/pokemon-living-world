# Ampliar Pokémon Living World

La referencia estable es la etiqueta `v1.0.0`. El repositorio incluye la misma
aplicación completa aprobada, con sus recursos y salidas listas para usar.
Antes de cambiarla, lee [AGENTS.md](../AGENTS.md), el
[README](../README.md) y los [créditos y condiciones](../THIRD_PARTY_NOTICES.md).

## Preparar una conversación nueva

Puedes empezar con este mensaje, sustituyendo el cambio deseado:

> Trabaja en https://github.com/Alexmmarin94/pokemon-living-world.
> Lee AGENTS.md y docs/EXTENDING.md. Conserva el aspecto, el ritmo tranquilo y
> la persistencia del mundo aprobado en v1.0.0. Quiero añadir [cambio concreto].
> Revisa el código actual, modifica las fuentes, regenera las salidas y ejecuta
> las comprobaciones pertinentes. Indica qué has probado y qué queda pendiente.

Trabaja en una rama nueva y conserva cualquier edición local previa:

```sh
git status --short
git switch -c feature/mi-cambio
npm ci
npm run dev
```

Usa Node.js 24 (`nvm use` si tienes nvm) y Python 3. El servidor de desarrollo
anuncia su URL. `npm start` sirve la compilación ya generada en el puerto 4173;
no recompila al editar. No hace falta Node para el uso cotidiano del fondo.

## Mapa del proyecto

| Archivo o carpeta | Responsabilidad |
| --- | --- |
| `src/main.ts` | Carga, controles, reloj, dibujo, guardado y recuperación del reposo. |
| `src/world.ts` | Simulación, población, invitaciones, eventos y coordinación. `STEP = .125` segundos; la frecuencia de dibujo es independiente. |
| `src/types.ts`, `settings.ts`, `random.ts` | Tipos, perfiles y límites, parámetros de URL y azar con semilla. |
| `src/behaviour.ts`, `navigation.ts` | Estados de residentes y rutas sin atravesar obstáculos. |
| `src/spawning.ts`, `swimming.ts`, `flight.ts` | Apariciones elegibles, poses del lago y trayectos aéreos. |
| `src/encounters.ts`, `dialogue.ts` | Parejas, acercamiento, turnos y bocadillos. |
| `src/orchard.ts`, `environment.ts` | Cosechas, clima, ciclo y estado persistente del entorno. |
| `src/renderer.ts`, `daylight.ts`, `atmosphere.ts`, `events.ts` | Orden de profundidad, píxeles, luces, agua y efectos. |
| `src/ui.ts`, `quick.ts`, `icons.ts` | Ajustes avanzados, menú rápido y selector manual. |
| `public/art/` | Catálogo, pesos y paisaje; los gráficos y el mapa se generan con `scripts/scenery.py`. |
| `public/local-assets/` | Manifiestos, hojas direccionales y créditos. |
| `scripts/build.mjs` | Comprueba TypeScript, genera `dist/` y los dos HTML autónomos. |
| `tests/` | Simulación, recursos, importación, HTTP, navegador y pruebas prolongadas. |

Edita las fuentes. `dist/`, `Pokemon-Living-World.html` y `plash/index.html`
son resultados generados, versionados para que el proyecto funcione al descargarlo.
No cambies los archivos generados a mano. `npm run build` no regenera el paisaje;
ejecuta `python3 scripts/scenery.py` únicamente si has cambiado su generador.

## Receta 1: añadir un Pokémon

No basta con colocar una imagen. El catálogo, los manifiestos y la conducta
deben concordar. Revisa primero la procedencia y condiciones de cada hoja y
conserva la atribución por animación. Una hoja personal ignorada puede acabar
incrustada en un HTML versionado al compilar: revisa también esas salidas antes
del commit. La licencia MIT del motor no autoriza nuevos sprites.

Esta es la entrada existente de Pikachu, sin cambiar sus valores:

```json
{
  "id": 25, "name": "Pikachu", "heightDm": 4, "source": "collab-recolor",
  "habitats": ["meadow", "grove"], "rarity": "uncommon", "size": 18,
  "speed": 5.8, "period": "day", "weather": "fair", "social": 0.76,
  "special": "greet", "abilities": ["walk"], "visit": [90, 235],
  "cooldown": 145, "art": "25"
}
```

1. Añade una entrada en `public/art/species.json` con un ID de Pokédex único y
   `art` apuntando a la clave del manifiesto, normalmente ese ID como texto.
   Copia una especie con locomoción semejante, sin inventar etiquetas que el
   motor no reconoce. `Species` en `src/types.ts` describe los campos operativos;
   `source` documenta la procedencia.
2. `habitats` determina lugares elegibles; `abilities` contiene capacidades
   como `walk`, `swim` o `fly`. Comprueba `fits()` en `src/spawning.ts` y las
   reglas de `src/navigation.ts`. Para anfibios revisa las entradas existentes
   de Mudkip o Wooper; no presupongas que cambiar un nombre de hábitat basta.
3. `period` y `weather` ponderan la elegibilidad en `src/environment.ts`.
   `rarity` usa las categorías y pesos de `public/art/ecology.json`;
   `visit` y `cooldown` son segundos, `speed` es velocidad lógica y `social`
   interviene en la probabilidad de encuentros. `size` interviene en distancias
   y espacio entre residentes: no es un multiplicador libre de la imagen.
   `heightDm` es referencia de altura; conserva el píxel nativo de cada hoja.
4. Con la entrada ya creada, importa las animaciones permitidas. Por ejemplo,
   para reemplazar localmente la entrada de Pikachu:

   ```sh
   python3 scripts/import_sprites.py 25 ./mis-sprites/0025 \
     --shiny ./mis-sprites/0025/shiny \
     --credit "Autor, URL de origen, licencia y modificaciones"
   npm run build
   ```

   Se necesitan `AnimData.xml` y `Walk-Anim.png`; `Idle` y `Sleep` son opcionales.
   La carpeta shiny es opcional: omite `--shiny` si no existe. El importador
   recorta los márgenes, valida la cuadrícula, copia a `local-assets/custom/`
   y escribe `public/local-assets/overrides.json`. Si existe `dist/`, también
   actualiza su copia. No añade una entrada al catálogo ni descarga imágenes.
5. El manifiesto base está en `public/local-assets/residents/pack.json`.
   `Assets` en `src/assets.ts` prioriza `overrides.json`, valida rutas y
   dimensiones y dispone de alternativas por animación. Para incorporar una
   especie nueva de forma permanente, registra su `walk` y demás animaciones
   revisadas en `pack.json`, copiando la estructura que devuelve el importador
   y usando rutas de recursos que realmente se incluyan. No confíes solo en el
   override: las pruebas y la simulación prolongada leen también el pack base.
6. Cada `Frame` define `file`, `w`, `h`, `frames`, `dirs`, `anchorX`, `anchorY`,
   `durations` y, cuando procede, `feet`. Las direcciones son sur, sureste,
   este, noreste, norte, noroeste, oeste y suroeste. El PNG debe medir
   `w × frames` por `h × dirs`, con una u ocho filas. Revisa `validFrame()`.
   Para voladores consulta `src/flight.ts`; para el lago, `src/swimming.ts`.
   Conserva `swim` y `shinySwim` de Magikarp y su simetría horizontal.
7. Actualiza los créditos del paquete y su copia documental; el constructor
   conserva los avisos dentro de los HTML. Añade la procedencia a
   [ASSETS.md](ASSETS.md) y [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
8. Comprueba en el navegador la aparición natural y la invitación por nombre,
   ID y hábitat, marcha en ambas direcciones, escala, descanso, agua y vuelo
   según corresponda. Usa una semilla y hora fijas para comparar.

`tests/world.test.mjs` comprueba cada hoja contra `pack.json` y contiene
expectativas de **61 especies** y **16 nadadores**. Al ampliar el catálogo,
actualiza esos recuentos con su razón y conserva las comprobaciones de todas
las hojas, orientación y selección. Añade cobertura de la capacidad nueva;
no elimines pruebas ni las saltes para aceptar un PNG que falta.

## Receta 2: añadir una interacción

Sigue primero un saludo real antes de crear otro comportamiento:

1. `Encounters.update()` en `src/encounters.ts` busca una pareja disponible.
   `meetingSpots()` exige espacio, línea libre y el mismo medio; se calculan
   dos posiciones enfrentadas y el estado pasa a `approach`. Hay caducidad
   del plan y un intervalo tranquilo entre encuentros.
2. `meet()` en `src/behaviour.ts` comprueba la distancia y disponibilidad,
   vacía las rutas, orienta a ambos y asigna `partner`, `interaction` y estado
   `social`. Los tipos actuales son `bow`, `play` y `follow`, elegidos con el
   generador con semilla. La duración actual es de 9 a 11,5 segundos.
3. `World.step()` en `src/world.ts` actualiza la simulación y las esperas;
   llama a los encuentros periódicamente. El avance y `decide()` en
   `behaviour.ts` permiten abandonar el diálogo y retomar la actividad.
   Una interacción nueva debe respetar cancelación, salida del compañero,
   reposo y límites de población, sin teletransportar ni bloquear residentes.
4. `lineFor()` en `encounters.ts` usa una línea de tiempo compartida y los
   identificadores de pareja para alternar pregunta y respuesta. Un nuevo
   símbolo se declara en `SymbolKind` y se dibuja en `src/dialogue.ts`.
5. `src/renderer.ts` coloca los bocadillos después de la iluminación, sobre
   la altura del personaje y solo cuando la pareja sigue siendo válida.
   Mantén coordenadas enteras, contraste y nitidez del pixel art.

Para un nuevo saludo, amplía el tipo de `interaction` en `Resident`, su
elección en `meet()` y la respuesta en `lineFor()`. El símbolo `happy` ya
ofrece un ejemplo de dibujo propio. No cambies la frecuencia global de las
conversaciones para probar una animación: usa una semilla o una demostración.

Las pruebas existentes «A natural crossing…» y «Aquatic visitors…» verifican
el contacto en tierra y agua. Extiéndelas para el acercamiento sin atravesar
obstáculos, orientación mutua, turnos, duración, separación y regreso al
movimiento. Comprueba también un compañero que sale, caminos bloqueados y
que no conversan dos parejas a la vez. Compara 15, 30 y 60 FPS sin cambiar el
tiempo de simulación. Para la vista local usa `?preview=encounter&seed=6954&time=13&weather=clear`.

Para otras dinámicas, comienza por `orchard.ts` (bayas), `environment.ts`
(clima y reloj), `daylight.ts` (luz) y `settings.ts` (valores y límites).
Una opción nueva necesita validación, valor por defecto, controles, URL y
compatibilidad con preferencias antiguas.

## Persistencia y compatibilidad

Las claves actuales son `living-world.settings.v2` y `living-world.habitat.v1`.
`readPrefs()` migra las preferencias v1; `cleanHabitat()` valida el entorno.
Persisten cosechas, clima, ciclo y espera de Mew, pero no las visitas activas.
La recuperación de crecimiento y ciclo está limitada a cuatro horas. Las
demostraciones se mantienen separadas del fondo; `wallpaper=1` las ignora.
No uses un reinicio de almacenamiento como solución a una migración.

## Validar y entregar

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

La prueba de navegador también admite `webkit` (predeterminado): instala antes
`npx playwright install webkit`. Para usar un Chromium existente se puede definir
`WORLD_BROWSER_EXECUTABLE=/ruta/al/chromium`. Las capturas de prueba se guardan
por defecto en una carpeta temporal; se puede indicar otro destino como segundo
argumento. No confundas WebKit automatizado con una prueba real de Plash.

Actualiza [VALIDATION.md](VALIDATION.md) con resultados observados y limitaciones.
No sobrescribas `v1.0.0`; usa una versión posterior para las ampliaciones.
Antes de subir, revisa también HTML incrustados, créditos, nuevas imágenes y
datos personales. CI comprueba compilación, sincronización de salidas, pruebas
y navegador, sin publicar artefactos ni habilitar alojamiento web.

## Actualizar y recuperar en otro Mac

`git pull --ff-only` actualiza una copia sin cambios locales. Si has personalizado
el proyecto, guarda esos cambios primero en una rama o en una copia externa;
no fuerces el pull. Las hojas del paquete aprobado ya están en el repositorio.
Para cambios de fuentes, ejecuta `npm ci` y `npm run build`.

Para recuperar exactamente la versión inicial, descarga el ZIP de la etiqueta
`v1.0.0` en una carpeta separada o crea un worktree con
`git worktree add ../pokemon-living-world-v1 v1.0.0`. No restaures un ZIP completo
encima de código más reciente. Conserva aparte `public/local-assets/custom/`,
`overrides.json`, sus créditos y las entradas de catálogo/manifiesto añadidas
para trasladar personalizaciones. El progreso de Safari o Plash reside en su
almacenamiento local, no en Git ni en el ZIP; el nuevo Mac comenzará otro mundo.
