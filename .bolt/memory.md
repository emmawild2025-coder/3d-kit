# Project memory

## Product intent & audience

- Interactive 3D "gum" animation app: a man character on a blue studio backdrop with Play / Replay / Record & Save Video controls. Built with Three.js.
- Includes a film/render kit (`film.js`, `render.mjs`, root `index.html`) originally intended for offline static rendering — separate from the interactive web app.

## Brand personality & voice

- Playful, demo-oriented; single-scene experience focused on an animated character.

## Visual design & UX direction

- Blue studio-backdrop aesthetic; 3D character scene as the primary viewport.
- Caption font: Fredoka (loaded via Vite/`@font-face`, bundled at build time — not hand-written external URLs).
- Simple transport controls (Play / Replay / Record & Save Video) overlaying the scene.

## Decisions, constraints & rationale

- Vite `root` is set to `app/` so the preview `/` serves the interactive app, not the kit's offline-render page (which requests `film.js` and caused the dynamic-import failure).
- Three.js module aliases must use real file paths (absolute/resolved), not root-relative `/node_modules/...` strings that the browser can't read.
- Asset path conventions: models/textures resolve relative to the app root; kit imports like `../cast.js` resolve from `app/` in both dev and build; audio (`gum.mp3`) is served through Vite rather than a relative path escaping the app root.
- Symlinks inside `app/` are used where kit assets must be reachable from the new root.
- Audio/voiceover playback and Record & Save (video capture) are product features; no credentials involved.

## Open questions & assumptions

- Assume the film kit's offline rendering is still wanted in the repo; if not, the root `index.html`/`film.js`/`render.mjs` could be removed to simplify the structure.
- Assumed recording/export should work fully client-side (MediaRecorder-based); confirm target formats/browsers if issues arise.