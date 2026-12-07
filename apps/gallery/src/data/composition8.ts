import en from "./composition8.en.json"
import type { ArtworkPageLocale } from "../utils/artworkPageLocale"

export type Composition8Locale = ArtworkPageLocale

export type Composition8Copy = {
  title: string
  subtitle: string
  bannerTop: string
  bannerBottom: string
  imageAlt: string
  aboutPaintingHeading: string
  aboutPaintingParagraphs: string[]
  aboutArtistHeading: string
  aboutArtistParagraphs: string[]
}

export const COMPOSITION_8_EN: Composition8Copy = en
