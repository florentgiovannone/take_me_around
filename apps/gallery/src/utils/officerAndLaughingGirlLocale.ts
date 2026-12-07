import type { OfficerAndLaughingGirlCopy } from "../data/officerAndLaughingGirl"
import { OFFICER_AND_LAUGHING_GIRL_EN } from "../data/officerAndLaughingGirl"
import { OFFICER_AND_LAUGHING_GIRL_AR } from "../data/officerAndLaughingGirl.ar"
import { OFFICER_AND_LAUGHING_GIRL_DE } from "../data/officerAndLaughingGirl.de"
import { OFFICER_AND_LAUGHING_GIRL_ES } from "../data/officerAndLaughingGirl.es"
import { OFFICER_AND_LAUGHING_GIRL_FR } from "../data/officerAndLaughingGirl.fr"
import { OFFICER_AND_LAUGHING_GIRL_IT } from "../data/officerAndLaughingGirl.it"
import { OFFICER_AND_LAUGHING_GIRL_JA } from "../data/officerAndLaughingGirl.ja"
import { OFFICER_AND_LAUGHING_GIRL_KO } from "../data/officerAndLaughingGirl.ko"
import { OFFICER_AND_LAUGHING_GIRL_PT } from "../data/officerAndLaughingGirl.pt"
import { OFFICER_AND_LAUGHING_GIRL_TR } from "../data/officerAndLaughingGirl.tr"
import { OFFICER_AND_LAUGHING_GIRL_ZH } from "../data/officerAndLaughingGirl.zh"
import { OFFICER_AND_LAUGHING_GIRL_CY } from "../data/officerAndLaughingGirl.cy"
import {
  detectArtworkPageLocale,
  type ArtworkPageLocale,
} from "./artworkPageLocale"

export function detectOfficerAndLaughingGirlLocale(
  search?: Pick<URLSearchParams, "get">,
): ArtworkPageLocale {
  return detectArtworkPageLocale(search)
}

const LOCALES: Record<Exclude<ArtworkPageLocale, "en">, OfficerAndLaughingGirlCopy> = {
  fr: OFFICER_AND_LAUGHING_GIRL_FR,
  ja: OFFICER_AND_LAUGHING_GIRL_JA,
  ar: OFFICER_AND_LAUGHING_GIRL_AR,
  de: OFFICER_AND_LAUGHING_GIRL_DE,
  es: OFFICER_AND_LAUGHING_GIRL_ES,
  ko: OFFICER_AND_LAUGHING_GIRL_KO,
  zh: OFFICER_AND_LAUGHING_GIRL_ZH,
  pt: OFFICER_AND_LAUGHING_GIRL_PT,
  tr: OFFICER_AND_LAUGHING_GIRL_TR,
  it: OFFICER_AND_LAUGHING_GIRL_IT,
  cy: OFFICER_AND_LAUGHING_GIRL_CY,
}

export function resolveOfficerAndLaughingGirlCopy(
  locale: ArtworkPageLocale,
): OfficerAndLaughingGirlCopy {
  if (locale === "en") return OFFICER_AND_LAUGHING_GIRL_EN
  return LOCALES[locale]
}
