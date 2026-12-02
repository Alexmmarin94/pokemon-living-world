# Pokémon Living World

Lee [README.md](README.md), [docs/EXTENDING.md](docs/EXTENDING.md) y
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) antes de modificar el proyecto.

- `v1.0.0` conserva la aplicación aprobada. Mantén su aspecto, escala de píxeles,
  ritmo tranquilo y comportamiento salvo que el usuario pida un cambio concreto.
- Edita `src/`, `index.html`, `style.css` y los datos de `public/`. Los scripts
  están en `scripts/`; no edites manualmente `dist/` ni los HTML autónomos.
- Usa Node.js 24 y `npm ci`. Regenera las tres salidas con `npm run build`.
  En este repositorio se versionan las salidas y el paquete completo aprobado.
- La interfaz y las guías van en español; los comentarios y mensajes técnicos
  nuevos de los scripts, en inglés.
- Conserva las claves y migraciones de `src/persistence.ts` y
  `cleanHabitat()` en `src/environment.ts`. No borres el mundo guardado al
  añadir una opción; comprueba recarga, reposo y datos de versiones anteriores.
- Cada recurso nuevo requiere revisar procedencia, condiciones y atribución.
  MIT no cubre los sprites de terceros. Conserva los créditos incrustados y
  los avisos públicos. Las importaciones personales nuevas se ignoran inicialmente;
  una compilación puede incrustarlas en salidas versionadas: revisa también estas.
- Comprueba `npm run build`, `npm test`, `python3 tests/tools_test.py` y los
  cambios de Git. Para cambios del motor, ejecuta además
  `node --expose-gc tests/soak.mjs 72`; para interfaz, la prueba de navegador.
- No publiques copias privadas, rutas personales, secretos, cachés ni dependencias.
  No sobrescribas etiquetas ni reescribas el historial. No habilites GitHub Pages
  ni cambies la visibilidad sin una petición expresa.
