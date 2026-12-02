# Detailed skin sources

These files are the authored source for the 33 detailed skins and the 33
detailed faces. They were written against the original `art-src/base` rig
modules, which are no longer kept here.

The runnable integration lives in the game:

- `client/src/art/base/skinDetails.ts` — renderer registry and types
- `client/src/art/base/skinDetailsBatch1–4.ts` — the same renderers, adapted to
  the client rig (catalog arrays removed; the skin list lives in
  `shared/src/character.ts`)
- `client/src/art/base/faceDetails.ts` — face renderer registry and helpers
- `client/src/art/base/faceDetailsBatch1–4.ts` — the face renderers
- `shared/src/character.ts` — ids, names, unlock levels, base tones and accents

The catalog sheets in `art-src/` are rendered by `tools/preview-skins.ts`,
`tools/preview-faces.ts` and `tools/preview-skin-states.ts`.
