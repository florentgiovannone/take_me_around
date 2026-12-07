import type { Composition8Copy } from "../data/composition8"
import { COMPOSITION_8_EN } from "../data/composition8"
import { COMPOSITION_8_AR } from "../data/composition8.ar"
import { COMPOSITION_8_DE } from "../data/composition8.de"
import { COMPOSITION_8_ES } from "../data/composition8.es"
import { COMPOSITION_8_FR } from "../data/composition8.fr"
import { COMPOSITION_8_IT } from "../data/composition8.it"
import { COMPOSITION_8_JA } from "../data/composition8.ja"
import { COMPOSITION_8_KO } from "../data/composition8.ko"
import { COMPOSITION_8_PT } from "../data/composition8.pt"
import { COMPOSITION_8_TR } from "../data/composition8.tr"
import { COMPOSITION_8_ZH } from "../data/composition8.zh"
import { COMPOSITION_8_CY } from "../data/composition8.cy"
import {
  detectArtworkPageLocale,
  type ArtworkPageLocale,
} from "./artworkPageLocale"

export function detectComposition8Locale(
  search?: Pick<URLSearchParams, "get">,
): ArtworkPageLocale {
  return detectArtworkPageLocale(search)
}

const LOCALES: Record<Exclude<ArtworkPageLocale, "en">, Composition8Copy> = {
  fr: COMPOSITION_8_FR,
  ja: COMPOSITION_8_JA,
  ar: COMPOSITION_8_AR,
  de: COMPOSITION_8_DE,
  es: COMPOSITION_8_ES,
  ko: COMPOSITION_8_KO,
  zh: COMPOSITION_8_ZH,
  pt: COMPOSITION_8_PT,
  tr: COMPOSITION_8_TR,
  it: COMPOSITION_8_IT,
  cy: COMPOSITION_8_CY,
}

export function resolveComposition8Copy(locale: ArtworkPageLocale): Composition8Copy {
  if (locale === "en") return COMPOSITION_8_EN
  return LOCALES[locale]
}
