# Pokémon Living World

Read [README.md](README.md), [docs/EXTENDING.md](docs/EXTENDING.md), and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) before making changes.

- Write interface labels, documentation, comments, and technical messages in English.
  Field notes have English and Spanish editions. English is the default.
  Add both descriptions when adding a species. See [field notes](docs/FIELD_NOTES.md).
- Preserve the approved pixel art, scale, quiet pacing, and simulation behavior unless
  the user requests a specific change. The original snapshot remains at `v1.0.0`;
  the English, web-ready release is `v1.1.0`. Never overwrite existing tags.
- Edit `src/`, `index.html`, `style.css`, and data in `public/`. Tools live in
  `scripts/`. Do not hand-edit `dist/` or the standalone HTML files.
- Use Node.js 24 and `npm ci`; regenerate all three outputs with `npm run build`.
  This repository intentionally tracks the complete approved asset pack and builds.
- Keep persistence keys, migrations in `src/persistence.ts`, and `cleanHabitat()`
  in `src/environment.ts` compatible. Check reloads, sleep, and old saved data.
- Review provenance, conditions, and credits for new assets. MIT does not relicense
  third-party sprites. Preserve author records and embedded notices. New personal
  imports are initially ignored, but builds can embed them in tracked outputs.
- Run build, JavaScript and Python tests. Run browser checks for interface changes;
  run `node --expose-gc tests/soak.mjs 72` for engine changes.
- Keep screenshots with Pokémon prominent. Scenery-only images can supplement them.
  Describe the 7-inch, 1024 × 600 target generically, without a monitor brand.
- Lead setup instructions with the public HTTPS address. Clearly label local
  `127.0.0.1` URLs as requiring a server on the same computer.
- See [docs/HOSTING.md](docs/HOSTING.md) for the existing Site identity and publishing.
  Reuse it; do not create duplicate Sites or change visibility without a request.
- Do not commit credentials, private paths, caches, dependencies, or personal backups.
  Preserve existing edits and Git history.
