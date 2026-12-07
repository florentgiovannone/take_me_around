# Gallery Artworks: Officer and Laughing Girl & Composition 8 — Design Spec

**Date:** 2026-12-07  
**Status:** Approved  
**App:** `apps/gallery`  
**Routes:** `/officer-and-laughing-girl`, `/composition-8`

## Goal

Add two new artwork pages to `apps/gallery` (`takemearound.gallery`) with full parity across layout, copy, translations, ElevenLabs audio, routing, and analytics tracking:

1. **Officer and Laughing Girl** (`c. 1657 by Johannes Vermeer`) — `/officer-and-laughing-girl`
2. **Composition 8** (`July 1923 by Vasily Kandinsky`) — `/composition-8`

## Architecture & Conventions

Both pages follow the existing `ArtworkFrame` gallery pattern (`StarryNightPage`, `MonaLisaPage`, `TwoFridasPage`):

| Concern | Officer and Laughing Girl | Composition 8 |
|---------|---------------------------|---------------|
| Artwork slug | `officer-and-laughing-girl` | `composition-8` |
| Route | `/officer-and-laughing-girl` | `/composition-8` |
| Page component | `apps/gallery/src/pages/OfficerAndLaughingGirlPage.tsx` | `apps/gallery/src/pages/Composition8Page.tsx` |
| Data base | `officerAndLaughingGirl` | `composition8` |
| Copy type | `OfficerAndLaughingGirlCopy` | `Composition8Copy` |
| Export prefix | `OFFICER_AND_LAUGHING_GIRL` | `COMPOSITION_8` |
| Locale resolver | `apps/gallery/src/utils/officerAndLaughingGirlLocale.ts` | `apps/gallery/src/utils/composition8Locale.ts` |
| Image asset | `apps/gallery/src/assets/gallery/images/officer-and-laughing-girl.png` | `apps/gallery/src/assets/gallery/images/composition-8.png` |
| Audio assets | `apps/gallery/src/assets/gallery/audio/{locale}/officer-and-laughing-girl.mp3` | `apps/gallery/src/assets/gallery/audio/{locale}/composition-8.mp3` |

## Page Copy Structure

Each `<dataBase>.en.json` file contains:
- `title`: Artwork title (`"Officer and Laughing Girl"` / `"Composition 8"`)
- `subtitle`: Date & artist (`"c. 1657 by Johannes Vermeer"` / `"July 1923 by Vasily Kandinsky"`)
- `bannerTop`: Standard TMA top banner text
- `bannerBottom`: `"Click this banner to discover more about technology used to create this page."`
- `imageAlt`: Accessible description of the painting
- `aboutPaintingHeading`: `"About the painting."`
- `aboutPaintingParagraphs`: 3–4 paragraphs covering the composition, technique, historical context, and collection (The Frick Collection, New York / Solomon R. Guggenheim Museum, New York)
- `aboutArtistHeading`: `"About the artist."`
- `aboutArtistParagraphs`: 3–4 paragraphs covering the artist's life, style, major works, and legacy

## Localization & Audio Pipeline

1. **Artwork registry (`apps/museum/scripts/artworks.config.mjs`)**:
   - Register `"officer-and-laughing-girl"` and `"composition-8"` with `app: "gallery"` and the standard two sections (`aboutPaintingHeading`/`aboutPaintingParagraphs`, `aboutArtistHeading`/`aboutArtistParagraphs`).
2. **NPM scripts (`apps/museum/package.json`)**:
   - Add `translate:officer-and-laughing-girl`, `generate:officer-and-laughing-girl-audio`, `translate:composition-8`, and `generate:composition-8-audio`.
3. **Translations (`scripts/translate-artwork.mjs`)**:
   - Generate `.ts` locale files for all 11 non-English locales (`ar`, `cy`, `de`, `es`, `fr`, `it`, `ja`, `ko`, `pt`, `tr`, `zh`) in `apps/gallery/src/data/`.
4. **Audio (`scripts/generate-artwork-audio.mjs`)**:
   - Generate `.mp3` files for `en` plus all 11 translated locales under `apps/gallery/src/assets/gallery/audio/{locale}/{slug}.mp3`.
   - `apps/gallery/src/assets/gallery/audio/index.ts` automatically discovers `*.mp3` per locale via `import.meta.glob`.

## Routing & Analytics

1. **`apps/gallery/src/App.tsx`**:
   - Add both paths to `PAGE_TITLES`.
   - Add links on `/allpages` (`AllPage`).
   - Add `<Route>` entries in `App`.
2. **`packages/analytics-gallery/src/index.ts`**:
   - Add `{ title: "Officer and Laughing Girl", path: "/officer-and-laughing-girl" }` and `{ title: "Composition 8", path: "/composition-8" }` to `TRACKED_GALLERY_ARTWORKS`.

## Verification Criteria

- `npm run build --workspace=@tma/app-gallery` passes TypeScript and Vite production bundle checks.
- Images and localized audio resolve via `ARTWORK_IMAGES` and `getArtworkAudio`.
- All 12 locales (`en`, `fr`, `ja`, `ar`, `de`, `es`, `ko`, `zh`, `pt`, `tr`, `it`, `cy`) resolve copy and audio cleanly.
- `@tma/analytics-gallery` smoke test passes and recognizes both new artwork paths.
