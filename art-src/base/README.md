# Detailed skin sources

These four files are the authored source for the 33 detailed skins. They were
written against the original `art-src/base` rig modules, which are no longer
kept here.

The runnable integration lives in the game:

- `client/src/art/base/skinDetails.ts` — renderer registry and types
- `client/src/art/base/skinDetailsBatch1–4.ts` — the same renderers, adapted to
  the client rig (catalog arrays removed; the skin list lives in
  `shared/src/character.ts`)
- `shared/src/character.ts` — ids, names, unlock levels, base tones and accents

The catalog sheets in `art-src/` are rendered by `tools/preview-skins.ts` and
`tools/preview-skin-states.ts`.
