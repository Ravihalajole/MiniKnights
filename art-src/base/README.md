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
- `client/src/art/base/hairDetails.ts` — hairstyle registry, helpers and types
- `client/src/art/base/hairDetailsBatch1–4.ts` — the hairstyle renderers
- `client/src/art/base/backDetails.ts` — back-item registry, helpers and types
- `client/src/art/base/backDetailsBatch1–4.ts` — the back renderers
- `client/src/art/base/accessoryDetails.ts` — accessory registry, helpers and types
- `client/src/art/base/accessoryDetailsBatch1–3.ts` — the accessory renderers
  (`accessorydetails4.ts` duplicates batch 3 and is not integrated)
- `client/src/art/base/outfitDetails.ts` — outfit registry, helpers and types
- `client/src/art/base/outfitDetailsBatch1–3.ts` — the outfit renderers
- `shared/src/character.ts` — ids, names, unlock levels, base tones and accents

The authored catalog ids start at 101. In the game the entries are renumbered
contiguously after the built-ins, so hairstyles and backs are ids 6–38,
accessories are ids 1–30 after the bare `None` entry at 0, and outfits are
ids 6–40.

The catalog sheets in `art-src/` are rendered by `tools/preview-skins.ts`,
`tools/preview-faces.ts` and `tools/preview-skin-states.ts`.
