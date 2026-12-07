import en from "./officerAndLaughingGirl.en.json"
import type { ArtworkPageLocale } from "../utils/artworkPageLocale"

export type OfficerAndLaughingGirlLocale = ArtworkPageLocale

export type OfficerAndLaughingGirlCopy = {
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

export const OFFICER_AND_LAUGHING_GIRL_EN: OfficerAndLaughingGirlCopy = en
