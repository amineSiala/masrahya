@CONTEXT.md

## Working rules
- Live-show app: robustness first. Never leave a milestone broken.
- Plain JavaScript, no framework, no bundler. Dependencies: electron and electron-builder only.
- UI text in French, only in app/src/shared/fr.js. Code and comments in English.
- `npm test` must pass before every commit.
- The draft cue sheet is CONDUITE.md; the live show data is show/show.json (edited in the app).
