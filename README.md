# Pokémon Living World · El claro

Una pequeña ruta inspirada en Hoenn. El terreno y la cámara permanecen fijos. Cambian los visitantes, las plantas, el agua, la luz y el tiempo. No hay tareas, avisos, sonido ni acciones necesarias.

![El claro de día, con población cero](docs/captures/public-daylight.png)

[Guía de ampliación](docs/EXTENDING.md) · [Licencia y créditos](#licencia-y-créditos) · [Versión v1.0.0](https://github.com/Alexmmarin94/pokemon-living-world/tree/v1.0.0)

## Descargar y preparar una vez

Descarga la [versión aprobada v1.0.0](https://github.com/Alexmmarin94/pokemon-living-world/archive/refs/tags/v1.0.0.zip)
y extrae el ZIP, o clona el repositorio:

```sh
git clone https://github.com/Alexmmarin94/pokemon-living-world.git
cd pokemon-living-world
```

Esta versión **incluye el paquete completo de 61 Pokémon**, los créditos y las
copias ya compiladas. El ZIP público de GitHub contiene todos los archivos
versionados. No necesitas instalar Node ni recompilar para usarlo. Conserva la
carpeta en un lugar estable; Python 3 solo es necesario para servir la URL local.

## Uso cotidiano: Plash primero

### Plash por URL en el CUQI

1. Abre la carpeta extraída o clonada del proyecto.
2. Abre **start.command** con doble clic. Hace falta Python 3. Si el servidor ya está activo, pasa al siguiente paso. Deja abierta su ventana de Terminal. No hace falta instalar paquetes ni compilar.
3. Abre [el claro](http://127.0.0.1:4173/) en el Mac. Pulsa **S**, elige un perfil y pulsa **Copiar** junto a **URL para Plash**. Si tu navegador restringe el portapapeles, selecciona el campo y pulsa **⌘C**.
4. En el icono de [Plash](https://sindresorhus.com/plash) de la barra de menús, elige **Add Website…**, pega la dirección y confirma con **Add**. En **Show on**, selecciona el CUQI. Deja el zoom al 100 %, la opacidad al máximo y la recarga periódica desactivada.

Para comenzar con el ciclo de 36 minutos, el clima automático y el perfil Natural, puedes pegar directamente esta dirección.

```text
http://127.0.0.1:4173/?wallpaper=1&preset=natural&time=cycle&cycleMinutes=36&weather=auto&fps=30
```

Para menos movimiento y menor frecuencia de dibujo, prueba esta otra.

```text
http://127.0.0.1:4173/?wallpaper=1&preset=ultra-chill&time=cycle&cycleMinutes=36&weather=auto&fps=15
```

[Cosecha y natación](http://127.0.0.1:4173/?preview=orchard&time=13&weather=partly-cloudy&seed=5201) · [Magikarp y Taillow](http://127.0.0.1:4173/?preview=flight&preset=natural&time=13&weather=clear&seed=5200) · [Torchic y Eevee](http://127.0.0.1:4173/?preview=encounter&seed=6954&time=13&weather=clear) · [Ajustes rápidos](http://127.0.0.1:4173/?quick=1) · [Guía del autor de Plash](https://sindresorhus.com/guides/website-wallpaper-mac)

### Plash sin servidor (pendiente en la aplicación real)

Si tu versión de Plash permite seleccionar una web local, elige la carpeta **plash** o su archivo **index.html**, según el selector. Esta copia contiene las imágenes y el programa, arranca en Natural a 30 FPS y mantiene oculto el engranaje hasta que acercas el cursor. La apertura desde el selector de Plash está pendiente de verificación. Si no carga, usa la dirección HTTP.

### Navegador, con o sin conexión

Abre **Pokemon-Living-World.html** con **Abrir con → Safari** desde Finder.
Contiene el programa y sus imágenes y funciona sin conexión. Con el servidor
activo, abre [el visor HTTP](http://127.0.0.1:4173/); pulsa **S** para copiar una
URL personalizada para Plash. El enlace de GitHub sirve para obtener el proyecto;
`127.0.0.1` funciona en el Mac que ejecuta el servidor.

El archivo **index.html** de la raíz es la entrada de desarrollo y no debe abrirse
con doble clic. `dist/index.html` se sirve por HTTP. La carpeta `plash/` contiene
una copia autónoma que arranca directamente en modo fondo.


### Problemas de arranque

- Si Finder no inicia el script, abre Terminal en la carpeta del proyecto y ejecuta `python3 scripts/serve.py`. Detén el servidor manual con **Control-C**.
- Si el puerto está ocupado, comprueba primero si [el claro ya está activo](http://127.0.0.1:4173/). Si hay otra aplicación, ejecuta `python3 scripts/serve.py --port 4180` y usa ese puerto en el navegador y Plash.
- Si ves una versión anterior, recarga la página una vez. Si no hay animación, comprueba si Plash está desactivado por la batería. Si la escena se recorta, restablece el zoom y revisa que el monitor use 1024 × 600.
- El servidor solo escucha en `127.0.0.1`. Una vez extraídos los recursos, la escena no necesita internet, cuentas ni servicios meteorológicos.

## Lo que ocurre en el claro

- Los peces nadan de perfil, con la parte inferior del cuerpo bajo la superficie y una estela al moverse. Magikarp puede saltar. Los anfibios pueden pasar del agua a tierra.
- Los dos árboles del suroeste dan tres bayas cada uno. Pasan por brote, flor y fruto verde antes de madurar. Los visitantes se acercan y se las comen una a una. Tras la última, el árbol da una variedad diferente de la anterior y de la del árbol vecino. El crecimiento tarda de 5 a 8 minutos en seco y se acelera con la lluvia. Los árboles siguen creciendo durante el reposo.
- Las sombras de las nubes se desplazan con el viento. De día hay claros de sol en la arboleda y reflejos sobre el lago. Puedes reducir su intensidad con **Movimiento ambiental**. De noche o con lluvia fuerte estos efectos se apagan.
- Los voladores entran por un borde y salen por el opuesto. Algunos se posan en la copa de un árbol durante 2,5 a 6,5 segundos.
- Cuando se cruzan en tierra o en el lago, dos Pokémon pueden parar frente a frente unos 10 segundos. Se turnan para hablar y responder con corazones, sonrisas, notas musicales o destellos. Si pasa un rato sin conversaciones, dos vecinos pueden acercarse por un camino libre. A veces se siguen un trecho después. Solo conversa una pareja a la vez.
- El ciclo completo dura 36 minutos. Con clima automático, cada estado dura entre 3 y 8 minutos y la transición tarda 22 segundos. Si tu enlace anterior incluye `time=local`, reemplázalo por el del apartado Plash o usa `time=cycle`.
- Mew cruza el claro en unos 10 segundos. Hay una espera aleatoria de 48 horas de funcionamiento en promedio, con un mínimo de una hora. La espera se pausa en reposo o si desactivas los eventos o la población. Mew espera a que haya espacio en el cielo.

En la demo de la cosecha, las bayas maduran en 9 segundos durante los primeros 25 segundos. Las otras demostraciones preparan un vuelo o adelantan la escena hasta poco antes de un encuentro. Su progreso se mantiene separado del fondo. La opción `wallpaper=1` ignora las demostraciones.

## Qué puedes cambiar

Pulsa **A** o acerca el cursor a la esquina superior izquierda y haz clic en el engranaje. Los cambios se aplican al instante. Pulsa **Esc** o haz clic fuera del menú para cerrarlo. En Plash, activa [Browsing Mode](https://sindresorhus.com/plash) y abre el menú sobre el propio fondo. Los cambios en otra ventana del navegador no se transmiten a Plash en directo.

- **Actividad** permite elegir Natural (predeterminado), Tranquilo o Animado. La población se ajusta gradualmente.
- **Hora** fija el alba, el día, el ocaso o la noche. Con **Ciclo** el reloj vuelve a avanzar.
- **Clima** ofrece siete estados. Con **Auto** el tiempo vuelve a cambiar solo.
- **Invitar a un Pokémon** muestra las 61 especies. Filtra por prado, lago o cielo, o escribe un nombre o número de Pokédex. Para un anfibio puedes elegir dónde empezará la visita. Los voladores entran por el borde. Invitar a Mew conserva la espera para su próxima visita espontánea.

El visor también ofrece **Más ajustes**. Puedes abrirlo con **S**, la tecla de coma o una pulsación larga sobre el paisaje. Al hacer clic sobre un Pokémon, reacciona. Un clic sobre el agua dibuja una onda y sobre la hierba mueve las hojas. Con `wallpaper=1` el menú avanzado y la depuración quedan desactivados. Para desactivar también los ajustes rápidos, añade `&controls=0`.

| Perfil | Terrestres como máximo | Acuáticos como máximo | Voladores como máximo | Velocidad |
|---|---:|---:|---:|---:|
| Tranquilo | 3 | 2 | 1 | 0,63× |
| Natural | 5 | 3 | 2 | 1× |
| Animado | 7 | 4 | 3 | 1,17× |

Las invitaciones manuales permiten dos plazas extra y una visita en espera por hábitat. Son temporales. La tabla indica los límites naturales de visitas activas, incluidos los Pokémon ocultos, sumergidos o de camino a la salida. Una especie anfibia puede cambiar de medio. La velocidad base al caminar varía entre 3,3 y 7,2 píxeles lógicos por segundo, con variación individual y pausas. Hay intervalos tranquilos sin nuevas llegadas.

| Parámetro de URL | Valores |
|---|---|
| `wallpaper` / `settings` | `1` para el fondo o para abrir el panel al cargar. El fondo tiene prioridad. |
| `quick` / `controls` | `quick=1` abre los ajustes rápidos al iniciar el visor. `controls=0` los desactiva. |
| `preset` | `ultra-chill`, `natural`, `lively` |
| `time` | `local`, `cycle`, `fixed` o una hora como `18:45` |
| `hour` / `cycleMinutes` | Hora decimal fija o inicial del ciclo. Un día acelerado dura 36 minutos por defecto, ajustable de 2 a 1440. |
| `weather` | `auto`, `clear`, `partly-cloudy`, `overcast`, `breeze`, `drizzle`, `rain`, `mist` |
| `fps` / `seed` | 15, 30 o 60 FPS. Semilla entera de 0 a 4294967295. |
| `density` / `speed` / `spawns` | Densidad entre 0 y 1,8, velocidad entre 0,3 y 1,8 y ritmo de llegadas entre 0,1 y 2. |
| `events` / `ambient` | Frecuencia de sucesos entre 0 y 3. Movimiento ambiental entre 0 y 1,6. |
| `shinyChance` | Probabilidad por visita elegible entre 0 y 1. Por defecto 1/4096. |
| `debug` | `1` solo en el visor. |

Usa punto decimal en la URL. Cada vez que recargas la página, los parámetros explícitos prevalecen sobre el perfil y las preferencias guardadas. Una dirección copiada lleva los ajustes a otro navegador, sin compartir la evolución del claro. **Reiniciar el mundo** restablece el entorno de la semilla actual. Para repetir un inicio, fija también la hora y el clima.

La configuración y el entorno de la última semilla se guardan en el almacenamiento local si está disponible. Persisten las bayas, la floración, las setas, el clima automático, la fase del ciclo y el tiempo que falta para Mew. Las visitas empiezan de nuevo al recargar. Durante una suspensión se pausa a los residentes y, al volver, se recuperan como máximo cuatro horas de maduración y ciclo. El reloj local vuelve a la hora del Mac. El navegador, los archivos locales y Plash pueden tener almacenamientos independientes.

## Arranque automático opcional

El paquete no instala servicios. Si quieres que la URL esté disponible tras iniciar sesión, usa un agente de usuario de macOS. Coloca primero el proyecto en una ruta permanente, por ejemplo `~/Applications/pokemon-living-world`. Las carpetas Documentos o Descargas pueden tener restricciones de acceso en segundo plano. Cierra el servidor manual y abre Terminal en la carpeta definitiva.

```sh
mkdir -p "$HOME/Library/LaunchAgents"
agent="$HOME/Library/LaunchAgents/local.pokemon-living-world.plist"
python3 scripts/login_plist.py > "$agent" && launchctl bootstrap "gui/$(id -u)" "$agent"
```

El agente utiliza el Python y la ruta actuales y escucha en el puerto 4173. Si cambias la carpeta, desactívalo y vuelve a generarlo. Para desactivarlo y conservar la configuración en la carpeta actual, ejecuta lo siguiente.

```sh
agent="$HOME/Library/LaunchAgents/local.pokemon-living-world.plist"
launchctl bootout "gui/$(id -u)" "$agent"
mv -i "$agent" ./local.pokemon-living-world.plist.disabled
```

[Guía de Apple sobre agentes de inicio](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/CreatingLaunchdJobs.html)

## Para modificar el proyecto

La aplicación usa TypeScript y Canvas 2D. El visor HTTP carga la compilación estática de `dist/`. Vite se usa solo en desarrollo. Los HTML autónomos incorporan el mismo código y los recursos en el documento.

Para recompilar, instala Node.js 24 y npm. Solo la instalación inicial de dependencias necesita red.

```sh
npm ci
npm run build
npm test
python3 tests/tools_test.py
node --expose-gc tests/soak.mjs 72
```

`npm run dev` abre el servidor de desarrollo en la interfaz local. `npm run build` genera `dist/`, `Pokemon-Living-World.html` y `plash/index.html`. Los recursos de `public/local-assets/` también se incluyen en estas copias. Las salidas se versionan para poder usar el fondo directamente al descargarlo; revisa cualquier importación personal antes de subir una nueva compilación.

- [Guía de ampliación y próximas conversaciones con Codex](docs/EXTENDING.md)
- [Instrucciones del repositorio](AGENTS.md)
- [Historial de versiones](CHANGELOG.md)
- [Especies y recursos gráficos](docs/ASSETS.md)
- [Lámina de las 60 especies habituales](docs/Residents.png)
- [Pruebas y verificación en Plash](docs/VALIDATION.md)
- [Créditos por especie y animación](public/local-assets/residents/CREDITS.md)

## Licencia y créditos

El claro es un proyecto de fans no oficial, creado para uso personal y sin ánimo
de lucro. No está afiliado a los titulares de Pokémon ni cuenta con su respaldo.
El código original y su documentación técnica se publican bajo
[MIT](LICENSE), que permite también el uso comercial. Los nombres, marcas,
personajes, sprites y demás recursos de terceros conservan sus propios derechos
y condiciones. Las animaciones de lluvia, luz y sombras se generan en el código
del proyecto. Esta distribución incluye el paquete de sprites de la versión
aprobada; su inclusión y atribución no acreditan permisos generales sobre los
originales de los juegos ni los personajes.

Consulta los [créditos y condiciones por recurso](THIRD_PARTY_NOTICES.md), los
[créditos por especie y animación](docs/third-party/CREDITS-SpriteCollab.md) y el
[texto CC BY-NC 4.0 conservado](docs/third-party/LICENSE-SpriteCollab.md).

![Noche sin personajes](docs/captures/public-night.png)
![Lluvia sin personajes](docs/captures/public-rain.png)

Las tres capturas `public-*` muestran la aplicación real con población cero.
Las capturas originales y la lámina de residentes incluidas en la documentación
contienen gráficos sujetos a los avisos anteriores.
