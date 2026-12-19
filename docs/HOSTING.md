# Hosting and direct web access

Public website: https://pokemon-living-world.smokypanel7.chatgpt.site/

Plash wallpaper:

```text
https://pokemon-living-world.smokypanel7.chatgpt.site/?wallpaper=1&preset=natural&time=cycle&cycleMinutes=28.8&weather=auto&fps=30&view=fit
```

The public website serves the complete `dist/` build over HTTPS. Visitors do not
need to download the project, run a server, or sign in. Browser state stays in
that browser's local storage. Initial loading requires internet access; the
standalone HTML files remain the dependable offline option.

The [trailer](https://pokemon-living-world.smokypanel7.chatgpt.site/trailer/)
has its own player at `/trailer/`. The README also links to that page.
Only the player requests the soundtrack and movie. The wallpaper and
standalone files remain silent. See the [film instructions](TRAILER.md)
to regenerate the title, footage, music, poster and stone photograph.

## Source of truth

- Source repository: https://github.com/Alexmmarin94/pokemon-living-world
- Site project ID: `appgprj_6b1034f74aa481919ffdf70a626100dc`
- Hosting manifest: [`.openai/hosting.json`](../.openai/hosting.json)
- Static directory: `dist/`
- Audience: public, suitable for opening directly in a browser or Plash.

The original app's rendering and simulation run entirely in the browser. The
hosting service does not provide weather, game state, or an account backend.
GitHub Pages is not required for this deployment.

## Publish an update with Codex

1. Read `AGENTS.md`, make the requested source changes, and run the relevant
   checks. Regenerate all outputs with `npm run build`.
2. Commit and push the verified changes to the GitHub repository.
3. Use the existing Site ID above; never create a second Site for this project.
   Inspect its current configuration and preserve its public audience.
4. Copy the complete current `dist/` tree into the Site's source checkout,
   together with `.openai/hosting.json`. Record the canonical GitHub commit in
   `SOURCE.json` in that hosting checkout. Keep Git credentials out of files.
5. Push the exact hosting source state, package the static directory and manifest,
   save a Site version using that source commit, and deploy the saved version.
6. Confirm the returned deployment status and public URL. Check the root viewer,
   a `?wallpaper=1` link, and settings. Do not equate a successful Git push with
   a completed hosting deployment.

The Sites workflow helpers can automate source synchronization and packaging
when installed. The first publication used native Sites operations and Git
because the helper scripts were unavailable in the Cloud image. The hosting
checkout is a distribution snapshot; make future application changes in the
canonical repository above, not directly in its generated JavaScript.

A GitHub commit does not automatically republish the Site. Its CI validates code
and builds; it does not deploy. Keep the public URL and this guide in sync if the
hosting configuration changes.

The recordings page supports links such as `observations/?profile=natural&t=243`.
It checks for HTTP byte-range support before opening a movie. A host that
returns the whole MP4 allows the player to seek in that downloaded copy.
Run `node tests/observation-player.mjs chromium` and repeat with `webkit`
when changing the host or player. The fixture checks both server responses
and seeking in a local file.
