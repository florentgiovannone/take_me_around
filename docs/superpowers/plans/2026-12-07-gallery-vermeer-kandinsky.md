# Gallery Artworks: Officer and Laughing Girl & Composition 8 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add *Officer and Laughing Girl* (Johannes Vermeer) and *Composition 8* (Vasily Kandinsky) to `apps/gallery` with images, English copy, DeepL translations across all 11 non-English locales, ElevenLabs TTS audio across all 12 locales, routing, and gallery analytics tracking.

**Architecture:** Follow the established `ArtworkFrame` pattern in `apps/gallery` (`StarryNightPage`, `MonaLisaPage`, `TwoFridasPage`). Store English copy in `src/data/<dataBase>.en.json` with a TypeScript wrapper `src/data/<dataBase>.ts` and locale resolver `src/utils/<dataBase>Locale.ts`. Register both artworks in `apps/museum/scripts/artworks.config.mjs` to generate translations and MP3 audio via the shared pipeline.

**Tech Stack:** React 19, React Router 7, TypeScript, Vite, `@tma/brand`, `@tma/analytics-gallery`, DeepL API, ElevenLabs TTS API.

## Global Constraints

- Artwork slugs: `officer-and-laughing-girl`, `composition-8`
- Routes: `/officer-and-laughing-girl`, `/composition-8`
- Supported locales: `en`, `fr`, `ja`, `ar`, `de`, `es`, `ko`, `zh`, `pt`, `tr`, `it`, `cy`
- Images stored in `apps/gallery/src/assets/gallery/images/<slug>.png`

---

### Task 1: Source Artwork Images & Register Artworks in Pipeline Config

**Files:**
- Create: `apps/gallery/src/assets/gallery/images/officer-and-laughing-girl.png`
- Create: `apps/gallery/src/assets/gallery/images/composition-8.png`
- Modify: `apps/museum/scripts/artworks.config.mjs`
- Modify: `apps/museum/package.json`

**Interfaces:**
- Produces: `ARTWORK_IMAGES["officer-and-laughing-girl"]`, `ARTWORK_IMAGES["composition-8"]`, and `ARTWORKS["officer-and-laughing-girl"]`, `ARTWORKS["composition-8"]` in `apps/museum/scripts/artworks.config.mjs`.

- [ ] **Step 1: Fetch public-domain artwork images and convert to PNG**
  Download high-res public domain images from Wikimedia Commons for *Officer and Laughing Girl* (Vermeer, Frick Collection) and *Composition 8* (Kandinsky, Guggenheim) and convert to `.png` in `apps/gallery/src/assets/gallery/images/`.

- [ ] **Step 2: Register both artworks in `apps/museum/scripts/artworks.config.mjs` and `apps/museum/package.json`**

```js
  "officer-and-laughing-girl": {
    app: "gallery",
    slug: "officer-and-laughing-girl",
    dataBase: "officerAndLaughingGirl",
    exportPrefix: "OFFICER_AND_LAUGHING_GIRL",
    copyTypeName: "OfficerAndLaughingGirlCopy",
    sections: [
      { headingKey: "aboutPaintingHeading", paragraphsKey: "aboutPaintingParagraphs" },
      { headingKey: "aboutArtistHeading", paragraphsKey: "aboutArtistParagraphs" },
    ],
  },
  "composition-8": {
    app: "gallery",
    slug: "composition-8",
    dataBase: "composition8",
    exportPrefix: "COMPOSITION_8",
    copyTypeName: "Composition8Copy",
    sections: [
      { headingKey: "aboutPaintingHeading", paragraphsKey: "aboutPaintingParagraphs" },
      { headingKey: "aboutArtistHeading", paragraphsKey: "aboutArtistParagraphs" },
    ],
  },
```

---

### Task 2: English Copy, TypeScript Data Wrappers, Translations & Audio

**Files:**
- Create: `apps/gallery/src/data/officerAndLaughingGirl.en.json`
- Create: `apps/gallery/src/data/officerAndLaughingGirl.ts`
- Create: `apps/gallery/src/data/composition8.en.json`
- Create: `apps/gallery/src/data/composition8.ts`
- Create: `apps/gallery/src/data/officerAndLaughingGirl.{ar,cy,de,es,fr,it,ja,ko,pt,tr,zh}.ts`
- Create: `apps/gallery/src/data/composition8.{ar,cy,de,es,fr,it,ja,ko,pt,tr,zh}.ts`
- Create: `apps/gallery/src/utils/officerAndLaughingGirlLocale.ts`
- Create: `apps/gallery/src/utils/composition8Locale.ts`
- Create: `apps/gallery/src/assets/gallery/audio/{en,ar,cy,de,es,fr,it,ja,ko,pt,tr,zh}/officer-and-laughing-girl.mp3`
- Create: `apps/gallery/src/assets/gallery/audio/{en,ar,cy,de,es,fr,it,ja,ko,pt,tr,zh}/composition-8.mp3`

- [ ] **Step 1: Create `officerAndLaughingGirl.en.json`, `officerAndLaughingGirl.ts`, `composition8.en.json`, and `composition8.ts`**
- [ ] **Step 2: Run `translate-artwork.mjs` for both artworks to generate all 11 non-EN locale files**
- [ ] **Step 3: Create `officerAndLaughingGirlLocale.ts` and `composition8Locale.ts`**
- [ ] **Step 4: Run `generate-artwork-audio.mjs` for both artworks to generate all 12 locale MP3s**

---

### Task 3: Page Components, Routes, and Gallery Analytics

**Files:**
- Create: `apps/gallery/src/pages/OfficerAndLaughingGirlPage.tsx`
- Create: `apps/gallery/src/pages/Composition8Page.tsx`
- Modify: `apps/gallery/src/App.tsx`
- Modify: `packages/analytics-gallery/src/index.ts`
- Modify: `packages/analytics-gallery/smoke.mjs`

- [ ] **Step 1: Create `OfficerAndLaughingGirlPage.tsx` and `Composition8Page.tsx`**
- [ ] **Step 2: Wire `PAGE_TITLES`, `/allpages` links, and `<Route>` entries in `apps/gallery/src/App.tsx`**
- [ ] **Step 3: Add both artworks to `TRACKED_GALLERY_ARTWORKS` in `packages/analytics-gallery/src/index.ts` and verify smoke test + gallery build**
