# Verificación de El claro

## Preparación de v1.0.0 en GitHub

La versión completa se conserva con sus recursos. Se compararon las fuentes
`src/`, los recursos `public/`, la salida `dist/`, `index.html`, `style.css` y
los dos HTML autónomos con el paquete aprobado: son idénticos byte a byte.
La recompilación con TypeScript 6.0.3 reproduce las salidas originales.

Comprobaciones repetidas en Linux con Node.js 24 y Python 3.12:

- Compilación correcta, 32 pruebas de JavaScript y 4 de Python aprobadas.
- Simulación de 72 horas por perfil con las mismas semillas: coinciden los
  recuentos de visitas, conversaciones, Mew, clima y bayas de la tabla inferior.
- Chromium a 1024 × 600: HTTP local, animación de día/ocaso/noche/lluvia,
  ajustes avanzados, persistencia de perfil, menú rápido y búsqueda de Mudkip.
- Capturas nuevas con `density=0&controls=0`, comprobadas visualmente:
  [día](captures/public-daylight.png), [noche](captures/public-night.png) y
  [lluvia](captures/public-rain.png). No contienen personajes.
- La prueba portátil de Node carga imágenes incrustadas sin red. La prueba
  ampliada `tests/browser.mjs` incluye además apertura de ambos HTML por
  `file://` con todas las peticiones HTTP bloqueadas y créditos incrustados.
  Esa prueba completa pasó con WebKit 26.5, incluido el menú de ambos HTML.

El Chromium administrado del entorno Cloud bloquea `file://` por política;
se utilizó WebKit para verificar ambos archivos, sin alterar esa política.
También se instaló y compiló desde una copia limpia de los archivos que se
versionan, con `npm ci`; pasaron nuevamente las 32 pruebas de JavaScript y
las 4 de Python. El estado de la comprobación adicional de CI está disponible en
[GitHub Actions](https://github.com/Alexmmarin94/pokemon-living-world/actions).
CI no publica capturas, ZIP ni otros artefactos.

No se ha probado Plash ni el monitor CUQI físico durante esta preparación.
Las mediciones de renderizado y las grabaciones descritas abajo proceden de
la documentación recibida; no son nuevas mediciones de consumo o rendimiento.

SHA-256 de las copias aprobadas:

```text
df533a99f56713f9f805124972e8164fbcd2f70d4d12d3866b9c63ce869834a1  Pokemon-Living-World.html
508c00424ce0ce6c31bf912d1922397d5468017718b568160fcca8ee665e3b1b  plash/index.html
```

## Resultados de la copia de partida (2 de diciembre de 2026)

Pasaron 32 pruebas de JavaScript y 4 de Python. Incluyen las rutas de natación y los fotogramas de las 16 especies del lago, la simetría del perfil de Magikarp, los árboles y sus cosechas, 150 trayectos aéreos, las paradas en los árboles, los diálogos por turnos, las invitaciones y los ajustes rápidos, la espera de Mew y su recuperación al reabrir, los cambios de luz, las dimensiones de los sprites y la importación local.

En la simulación prolongada se avanzaron 72 horas por perfil con ciclo de 36 minutos y clima automático. Los límites de población se respetaron. Aparecieron las 61 especies en cada perfil. Los tres perfiles recorrieron los 7 estados del clima. Estas cifras corresponden a tres semillas concretas.

| Perfil | Semilla | Visitas | Encuentros | Visitas de Mew | Cambios de clima | Bayas comidas |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tranquilo | 4100 | 3726 | 390 | 2 | 785 | 1272 |
| Natural | 4101 | 9475 | 1578 | 1 | 802 | 2313 |
| Animado | 4102 | 15744 | 2689 | 1 | 768 | 2727 |

Los dos árboles del perfil Natural completaron 338 y 433 cosechas. La prueba de persistencia incluye un árbol con dos frutos pendientes y la migración desde la versión con tres arbustos.

## Frecuencia de las conversaciones

Para cada perfil se simularon 60 sesiones de una hora, con semillas de la 1 a la 60, clima automático, ciclo de 36 minutos y sin invitaciones. El tiempo medio por diálogo es la duración total de las sesiones dividida entre el número de conversaciones. Los encuentros tienen una duración de 9 a 11,5 segundos y su frecuencia varía con la población y el azar.

| Perfil | Diálogos en 60 horas | Tiempo medio por diálogo | Porcentaje del tiempo conversando |
| --- | ---: | ---: | ---: |
| Tranquilo | 324 | 11 min 7 s | 1,5 % |
| Natural | 1361 | 2 min 39 s | 6,5 % |
| Animado | 2257 | 1 min 36 s | 10,7 % |

## Comprobaciones visuales

A 1024 × 600 en el navegador se comprobaron el menú y su atajo, la selección de perfil, el ocaso, la lluvia, la vuelta al modo automático y la búsqueda de Mudkip por número y hábitat. También se abrió el fondo portátil con sus recursos incrustados y se invitó a Mew.

La grabación de las conversaciones contiene 792 fotogramas del motor. Muestra a Torchic con Eevee y a Magikarp con Wooper en dos escenas independientes. La grabación anterior de 504 fotogramas documenta una cosecha acelerada y dos cambios de sentido en el lago.

[Diálogo](captures/encounter.png) · [Día](captures/daylight.png) · [Atardecer](captures/dusk.png) · [Noche](captures/night.png) · [Lluvia](captures/rain.png)

En 300 dibujos de un lienzo de 512 × 300, con lectura de un píxel para completar la rasterización, la mediana fue 1,5 ms y el percentil 95 fue 2,4 ms. La medición excluye simulación, presentación y decodificación inicial de imágenes. No se han medido el consumo de energía ni los FPS sostenidos en Plash.

## Cómo repetirlo

Desde la raíz del proyecto, con Node y las dependencias instaladas, ejecuta los siguientes comandos.

```sh
npm run build
npm test
python3 tests/tools_test.py
node --expose-gc tests/soak.mjs 72
```

## Comprobación pendiente en el CUQI

El monitor físico y Plash no se han configurado ni verificado. Con la URL del fondo Natural del [README](../README.md), comprueba que la imagen llega a los cuatro bordes del CUQI, que el agua se anima sin controles visibles y que al volver del reposo continúa el ciclo. Para reducir el consumo, prueba Tranquilo a 15 FPS.
