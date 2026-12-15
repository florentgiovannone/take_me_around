import { describe, expect, it } from "vitest"
import { canonicalBirminghamTagName, isReservedSiteTagName } from "@tma/config"
import { getGalleryLogs } from "@tma/analytics-gallery"
import { getMuseumLogs } from "@tma/analytics-museum"
import {
  BIRMINGHAM_CONFERENCE_ARTWORKS,
  buildBirminghamActivityEntries,
  buildBirminghamAudienceAnalytics,
  buildBirminghamOverviewAnalytics,
  buildBirminghamSarTimelinePlot,
  buildBirminghamSarTimelineRowMetaMap,
  buildBirminghamTrackedArtworkScanGroups,
  buildBirminghamWeeklySeries,
  getBirminghamConferenceLogs,
  matchBirminghamConferenceArtwork,
} from "./birminghamConference"

const star = BIRMINGHAM_CONFERENCE_ARTWORKS[0]
const golden = BIRMINGHAM_CONFERENCE_ARTWORKS[1]

function publicSlateTagTitles() {
  const series = (prefix: string, from: number, to: number, artwork: string) =>
    Array.from({ length: to - from + 1 }, (_, index) => {
      const code = `${prefix}${String(from + index).padStart(3, "0")}`
      return `${code} · ${artwork}`
    })
  return [
    ...series("MACTSOB", 1, 100, "The Star of Betlehem"),
    ...series("MACTGB", 1, 100, "The Golden Boys"),
    ...series("TSN", 10, 14, "The Starry Night"),
    ...series("TTOD", 10, 14, "The Temple of Dendur"),
    ...series("OALG", 1, 5, "Officer and Laughing Girl"),
    ...series("CH", 1, 5, "Composition 8"),
    "SD001 · Charles Boon (1877–1943)",
    "SD002 · Brian Epstein (1934–1967)",
  ]
}

function log(id: number, message: string, name = "tag") {
  return {
    int_id: id,
    dtm_timestamp: "2026-10-19T15:04:00.000Z",
    txt_uid: null,
    text_name: name,
    txt_message_type: "REDIRECTED",
    txt_message: message,
  }
}

function seen(
  id: number,
  sar: string,
  extras: {
    visitor_number?: string | null
    dtm_timestamp?: string
    userAgent?: string
    acceptLanguage?: string
  } = {}
) {
  const payload: Record<string, string> = { HTTP_COOKIE: `sar=${sar}` }
  if (extras.userAgent) payload.HTTP_USER_AGENT = extras.userAgent
  if (extras.acceptLanguage) payload.HTTP_ACCEPT_LANGUAGE = extras.acceptLanguage
  return {
    int_id: id,
    dtm_timestamp: extras.dtm_timestamp ?? "2026-10-19T15:04:00.200Z",
    txt_uid: null,
    text_name: "",
    txt_message_type: "SEEN",
    txt_message: JSON.stringify(payload),
    visitor_number: extras.visitor_number ?? null,
  }
}

describe("canonicalBirminghamTagName", () => {
  it("canonicalizes MACD, MACF, MACTSOB, and MACTGB serials and rejects other codes", () => {
    expect(canonicalBirminghamTagName("MACD001")).toBe("MACD001")
    expect(canonicalBirminghamTagName("macd-1")).toBe("MACD001")
    expect(canonicalBirminghamTagName("MACD1")).toBe("MACD001")
    expect(canonicalBirminghamTagName("MACF001")).toBe("MACF001")
    expect(canonicalBirminghamTagName("macf-1")).toBe("MACF001")
    expect(canonicalBirminghamTagName("MACF1")).toBe("MACF001")
    expect(canonicalBirminghamTagName("MACTSOB001")).toBe("MACTSOB001")
    expect(canonicalBirminghamTagName("MACTSOB1")).toBe("MACTSOB001")
    expect(canonicalBirminghamTagName("mactsob-1")).toBe("MACTSOB001")
    expect(canonicalBirminghamTagName("MACTGB001")).toBe("MACTGB001")
    expect(canonicalBirminghamTagName("MACTGB2")).toBe("MACTGB002")
    expect(canonicalBirminghamTagName("mactgb-2")).toBe("MACTGB002")
    expect(canonicalBirminghamTagName("MACD")).toBeNull()
    expect(canonicalBirminghamTagName("MACF")).toBeNull()
    expect(canonicalBirminghamTagName("MACTSOB")).toBeNull()
    expect(canonicalBirminghamTagName("MACTGB")).toBeNull()
    expect(canonicalBirminghamTagName("MACDABC")).toBeNull()
    expect(canonicalBirminghamTagName("MACFABC")).toBeNull()
    expect(canonicalBirminghamTagName("BD001")).toBeNull()
    expect(canonicalBirminghamTagName("W001")).toBeNull()
    expect(canonicalBirminghamTagName("{MACD001}")).toBeNull()
    expect(canonicalBirminghamTagName("{MACF001}")).toBeNull()
    expect(canonicalBirminghamTagName("{MACTSOB001}")).toBeNull()
    expect(isReservedSiteTagName("MACD001")).toBe(true)
    expect(isReservedSiteTagName("MACF001")).toBe(true)
    expect(isReservedSiteTagName("MACTSOB001")).toBe(true)
    expect(isReservedSiteTagName("MACTGB002")).toBe(true)
    expect(isReservedSiteTagName("BD001")).toBe(false)
    expect(isReservedSiteTagName("W001")).toBe(false)
  })

  it("canonicalizes TSN 010-014, TTOD 010-014, LGAO 001-005, and CH 001-005 and rejects out-of-range serials", () => {
    expect(canonicalBirminghamTagName("TSN010")).toBe("TSN010")
    expect(canonicalBirminghamTagName("tsn 014")).toBe("TSN014")
    expect(canonicalBirminghamTagName("TSN-12")).toBe("TSN012")
    expect(canonicalBirminghamTagName("TTOD010")).toBe("TTOD010")
    expect(canonicalBirminghamTagName("ttod 014")).toBe("TTOD014")
    expect(canonicalBirminghamTagName("TTOD-11")).toBe("TTOD011")
    expect(canonicalBirminghamTagName("LGAO001")).toBe("LGAO001")
    expect(canonicalBirminghamTagName("lgao 005")).toBe("LGAO005")
    expect(canonicalBirminghamTagName("LGAO-3")).toBe("LGAO003")
    expect(canonicalBirminghamTagName("OALG0001")).toBe("OALG001")
    expect(canonicalBirminghamTagName("OALG005")).toBe("OALG005")
    expect(canonicalBirminghamTagName("oalg-3")).toBe("OALG003")
    expect(canonicalBirminghamTagName("CH001")).toBe("CH001")
    expect(canonicalBirminghamTagName("ch 005")).toBe("CH005")
    expect(canonicalBirminghamTagName("CH-4")).toBe("CH004")
    expect(canonicalBirminghamTagName("SD001")).toBe("SD001")
    expect(canonicalBirminghamTagName("sd-2")).toBe("SD002")

    expect(canonicalBirminghamTagName("TSN009")).toBeNull()
    expect(canonicalBirminghamTagName("TSN015")).toBeNull()
    expect(canonicalBirminghamTagName("TTOD009")).toBeNull()
    expect(canonicalBirminghamTagName("TTOD015")).toBeNull()
    expect(canonicalBirminghamTagName("LGAO006")).toBeNull()
    expect(canonicalBirminghamTagName("OALG0006")).toBeNull()
    expect(canonicalBirminghamTagName("OALG006")).toBeNull()
    expect(canonicalBirminghamTagName("CH006")).toBeNull()
    expect(canonicalBirminghamTagName("SD003")).toBeNull()

    expect(isReservedSiteTagName("LGAO001")).toBe(true)
    expect(isReservedSiteTagName("OALG0001")).toBe(true)
    expect(isReservedSiteTagName("CH005")).toBe(true)
    expect(isReservedSiteTagName("SD001")).toBe(true)
    expect(isReservedSiteTagName("SD002")).toBe(true)
    expect(isReservedSiteTagName("LGAO006")).toBe(false)
    expect(isReservedSiteTagName("CH006")).toBe(false)
  })
})

describe("birmingham conference urls", () => {
  it("keeps the two domain urls and labels them", () => {
    expect(matchBirminghamConferenceArtwork(star.url)?.domainLabel).toBe(".gallery")
    expect(matchBirminghamConferenceArtwork(`${golden.url}/`)?.domainLabel).toBe(".museum")
    expect(matchBirminghamConferenceArtwork(`${star.url}?src=tag#top`)?.slug).toBe(star.slug)
    expect(
      matchBirminghamConferenceArtwork("https://takemearound.gallery/the-star-of-betlehem")?.slug
    ).toBe("the-star-of-betlehem")
  })

  it("drops other sites, bare paths, and the wrong host", () => {
    const logs = [
      log(1, star.url),
      log(2, golden.url),
      log(3, "https://takemearound.gallery/mona-lisa"),
      log(4, "https://takemearound.museum/the-rosetta-stone"),
      log(5, "FD001"),
      log(6, star.path),
      log(7, "https://takemearound.museum/the-star-of-bethlehem"),
      log(8, "https://takemearound.gallery/the-golden-boys"),
    ]
    expect(getBirminghamConferenceLogs(logs).map((row) => row.int_id)).toEqual([1, 2])
  })

  it("does not treat a conference url as a gallery or museum artwork", () => {
    const logs = [log(1, star.url, "The Star of Betlehem"), log(2, golden.url)]
    expect(getGalleryLogs(logs)).toEqual([])
    expect(getMuseumLogs(logs)).toEqual([])
  })

  it("names activity rows and count groups with the artwork title", () => {
    const logs = [
      log(1, star.url),
      { ...log(2, golden.url), dtm_timestamp: "2026-10-19T15:05:00.000Z" },
    ]
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.artworkTitle)).toEqual([
      "The Golden Boys",
      "The Star of Betlehem",
    ])
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.link)).toEqual([
      golden.url,
      star.url,
    ])
    expect(buildBirminghamTrackedArtworkScanGroups(logs).map((group) => group.title)).toEqual(
      publicSlateTagTitles()
    )
  })

  it("counts only conference redirects in overview, week, audience, and timeline", () => {
    const logs = [log(1, star.url), log(2, star.url), log(3, "https://takemearound.gallery/mona-lisa")]
    const overview = buildBirminghamOverviewAnalytics(logs)
    expect(overview.totalTaps).toBe(2)
    expect(overview.topTagName).toBe("The Star of Betlehem")
    const week = buildBirminghamWeeklySeries(
      [{ ...log(4, golden.url), dtm_timestamp: new Date().toISOString() }],
      0
    )
    expect(week.series.reduce((sum, point) => sum + point.count, 0)).toBe(1)
    const audience = buildBirminghamAudienceAnalytics(logs)
    expect(audience.hourly.reduce((sum, point) => sum + point.count, 0)).toBe(2)
    expect(audience.hasDeviceData).toBe(false)
    expect(buildBirminghamSarTimelinePlot(logs)).toBeNull()
  })

  it("reads device, browser, and language from the SEEN paired with a conference redirect", () => {
    const logs = [
      log(10, star.url, "MACTSOB100"),
      seen(11, "sar-user-1", {
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        acceptLanguage: "en-GB,en;q=0.9",
      }),
      log(20, golden.url, "MACTGB099"),
      seen(21, "sar-user-2", {
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        acceptLanguage: "fr-FR,fr;q=0.9",
        dtm_timestamp: "2026-10-19T15:04:01.200Z",
      }),
    ]
    const audience = buildBirminghamAudienceAnalytics(logs)
    expect(audience.hasDeviceData).toBe(true)
    expect(audience.hasLanguageData).toBe(true)
    expect(audience.hasDeviceInfoData).toBe(true)
    expect(audience.devices.find((row) => row.kind === "mobile")?.count).toBe(1)
    expect(audience.devices.find((row) => row.kind === "desktop")?.count).toBe(1)
    expect(audience.browsers.find((row) => row.kind === "Safari")?.count).toBe(1)
    expect(audience.browsers.find((row) => row.kind === "Chrome")?.count).toBe(1)
    expect(audience.deviceInfo.find((row) => row.label === "iOS")?.count).toBe(1)
    expect(audience.deviceInfo.find((row) => row.label === "Windows")?.count).toBe(1)
    expect(audience.languages.find((row) => row.label === "English")?.count).toBe(1)
    expect(audience.languages.find((row) => row.label === "French")?.count).toBe(1)
  })

  it("counts only the preferred language so percents add to 100%", () => {
    const logs = [
      log(10, star.url, "MACTSOB100"),
      seen(11, "sar-user-1", {
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        acceptLanguage: "en-GB,en;q=0.9,fr;q=0.8",
      }),
      log(20, golden.url, "MACTGB099"),
      seen(21, "sar-user-2", {
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        acceptLanguage: "fr-FR,fr;q=0.9,en;q=0.8",
        dtm_timestamp: "2026-10-19T15:04:01.200Z",
      }),
    ]
    const audience = buildBirminghamAudienceAnalytics(logs)
    expect(
      audience.languages.map((row) => ({ label: row.label, count: row.count, percent: row.percent }))
    ).toEqual([
      { label: "English", count: 1, percent: 50 },
      { label: "French", count: 1, percent: 50 },
    ])
  })
})

describe("birmingham public vs admin grouping", () => {
  it("lists each MACTSOB001-100 serial as The Star of Betlehem", () => {
    const logs = Array.from({ length: 100 }, (_, index) =>
      log(index + 1, "https://example.com/star", `MACTSOB${index + 1}`)
    )
    const titles = publicSlateTagTitles()
    expect(getBirminghamConferenceLogs(logs).map((row) => row.int_id)).toHaveLength(100)
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.artworkTitle)).toEqual(
      titles.slice(0, 100)
    )
    const groups = buildBirminghamTrackedArtworkScanGroups(logs)
    expect(groups.map((group) => group.title).slice(0, 100)).toEqual(titles.slice(0, 100))
    expect(groups.slice(0, 100).every((group) => group.scans.length === 1)).toBe(true)
    expect(groups.slice(100).every((group) => group.scans.length === 0)).toBe(true)
    expect(buildBirminghamOverviewAnalytics(logs).totalTaps).toBe(100)
    expect(buildBirminghamOverviewAnalytics(logs).activeTags).toBe(100)
    expect(buildBirminghamOverviewAnalytics(logs).topTagName).toBe("MACTSOB001 · The Star of Betlehem")
  })

  it("lists each MACTSOB serial on the admin dashboard", () => {
    const logs = Array.from({ length: 100 }, (_, index) =>
      log(index + 1, "https://example.com/star", `MACTSOB${index + 1}`)
    )
    expect(getBirminghamConferenceLogs(logs, "admin").map((row) => row.int_id)).toHaveLength(100)
    expect(
      buildBirminghamTrackedArtworkScanGroups(logs, "admin").map((group) => group.title)
    ).toHaveLength(100)
    expect(buildBirminghamTrackedArtworkScanGroups(logs, "admin")[0]?.title).toBe("MACTSOB001")
    expect(buildBirminghamActivityEntries(logs, "admin").map((entry) => entry.artworkTitle)[99]).toBe(
      "MACTSOB100"
    )
    expect(buildBirminghamOverviewAnalytics(logs, "admin").activeTags).toBe(100)
  })

  it("rolls MACD and MACF into public artworks only when the redirect is an artwork url", () => {
    const logs = [
      log(1, star.url, "The Star of Betlehem"),
      log(2, star.url, "MACD001"),
      log(3, "https://example.com/macd", "MACD002"),
      log(4, "https://takemearound.gallery/mona-lisa", "W001"),
      log(5, "MACD", "MACD"),
      log(6, "https://example.com/macf", "MACF001"),
      log(7, golden.url, "MACF002"),
      log(8, "https://example.com/golden", "MACTGB001"),
    ]
    expect(getBirminghamConferenceLogs(logs).map((row) => row.int_id)).toEqual([1, 2, 7, 8])
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.artworkTitle)).toEqual([
      "The Star of Betlehem",
      "The Star of Betlehem",
      "The Golden Boys",
      "MACTGB001 · The Golden Boys",
    ])
    expect(buildBirminghamTrackedArtworkScanGroups(logs)[0]?.title).toBe(
      "MACTGB001 · The Golden Boys"
    )
    expect(buildBirminghamTrackedArtworkScanGroups(logs)[0]?.scans).toHaveLength(1)
    expect(buildBirminghamOverviewAnalytics(logs).totalTaps).toBe(4)
    expect(buildBirminghamOverviewAnalytics(logs).activeTags).toBe(3)
    expect(getGalleryLogs([logs[1]])).toEqual([])
    expect(getMuseumLogs([logs[1]])).toEqual([])
    expect(getGalleryLogs([logs[7]])).toEqual([])
    expect(getMuseumLogs([logs[7]])).toEqual([])
  })

  it("keeps MAC serials as their own admin rows including non-artwork urls", () => {
    const logs = [
      log(1, star.url, "The Star of Betlehem"),
      log(2, star.url, "MACD001"),
      log(3, "https://example.com/macd", "MACD002"),
      log(4, "https://example.com/macf", "MACF001"),
      log(5, golden.url, "MACF002"),
      log(6, "https://example.com/golden", "MACTGB001"),
    ]
    expect(getBirminghamConferenceLogs(logs, "admin").map((row) => row.int_id)).toEqual([
      2, 3, 4, 5, 6,
    ])
    expect(buildBirminghamActivityEntries(logs, "admin").map((entry) => entry.artworkTitle)).toEqual([
      "MACD001",
      "MACD002",
      "MACF001",
      "MACF002",
      "MACTGB001",
    ])
    expect(buildBirminghamTrackedArtworkScanGroups(logs, "admin").map((group) => group.title)).toEqual([
      "MACD001",
      "MACD002",
      "MACF001",
      "MACF002",
      "MACTGB001",
    ])
    expect(buildBirminghamOverviewAnalytics(logs, "admin").totalTaps).toBe(5)
    expect(buildBirminghamOverviewAnalytics(logs, "admin").activeTags).toBe(5)
  })

  it("rolls TSN010-014, TTOD010-014, LGAO001-005, and CH001-005 into public artworks and admin serials", () => {
    const logs = [
      log(1, "https://takemearound.gallery/the-starry-night", "TSN010"),
      log(2, "https://takemearound.museum/the-temple-of-dendur", "TTOD014"),
      log(3, "https://takemearound.gallery/officer-and-laughing-girl", "LGAO001"),
      log(4, "https://takemearound.gallery/composition-8", "CH005"),
      log(5, "https://takemearound.gallery/the-starry-night", "TSN009"),
      log(6, "https://takemearound.museum/the-temple-of-dendur", "TTOD009"),
      log(7, "https://takemearound.gallery/officer-and-laughing-girl", "LGAO006"),
      log(8, "https://takemearound.gallery/composition-8", "CH006"),
    ]
    expect(getBirminghamConferenceLogs(logs).map((row) => row.int_id)).toEqual([1, 2, 3, 4])
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.artworkTitle)).toEqual([
      "TSN010 · The Starry Night",
      "TTOD014 · The Temple of Dendur",
      "OALG001 · Officer and Laughing Girl",
      "CH005 · Composition 8",
    ])
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.link)).toEqual([
      "https://takemearound.gallery/the-starry-night",
      "https://takemearound.museum/the-temple-of-dendur",
      "https://takemearound.gallery/officer-and-laughing-girl",
      "https://takemearound.gallery/composition-8",
    ])
    expect(getBirminghamConferenceLogs(logs, "admin").map((row) => row.int_id)).toEqual([1, 2, 3, 4])
    expect(buildBirminghamActivityEntries(logs, "admin").map((entry) => entry.artworkTitle)).toEqual([
      "TSN010",
      "TTOD014",
      "LGAO001",
      "CH005",
    ])
    expect(buildBirminghamTrackedArtworkScanGroups(logs).filter((group) => group.scans.length > 0).map((group) => group.title)).toEqual([
      "TSN010 · The Starry Night",
      "TTOD014 · The Temple of Dendur",
      "OALG001 · Officer and Laughing Girl",
      "CH005 · Composition 8",
    ])
    expect(buildBirminghamTrackedArtworkScanGroups(logs)).toHaveLength(222)
    expect(getGalleryLogs(logs.slice(0, 4))).toEqual([])
    expect(getMuseumLogs(logs.slice(0, 4))).toEqual([])
  })

  it("rolls OALG0001-OALG0005 into Officer and Laughing Girl", () => {
    const logs = [
      log(1, "https://takemearound.gallery/officer-and-laughing-girl", "OALG0001"),
      log(2, "https://takemearound.gallery/officer-and-laughing-girl", "OALG005"),
      log(3, "https://takemearound.gallery/officer-and-laughing-girl", "OALG0006"),
    ]
    expect(getBirminghamConferenceLogs(logs).map((row) => row.int_id)).toEqual([1, 2])
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.artworkTitle)).toEqual([
      "OALG001 · Officer and Laughing Girl",
      "OALG005 · Officer and Laughing Girl",
    ])
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.link)).toEqual([
      "https://takemearound.gallery/officer-and-laughing-girl",
      "https://takemearound.gallery/officer-and-laughing-girl",
    ])
    expect(buildBirminghamActivityEntries(logs, "admin").map((entry) => entry.artworkTitle)).toEqual([
      "OALG001",
      "OALG005",
    ])
    expect(
      buildBirminghamTrackedArtworkScanGroups(logs)
        .filter((group) => group.scans.length > 0)
        .map((group) => group.title)
    ).toEqual(["OALG001 · Officer and Laughing Girl", "OALG005 · Officer and Laughing Girl"])
    expect(buildBirminghamTrackedArtworkScanGroups(logs)).toHaveLength(222)
    expect(getGalleryLogs(logs.slice(0, 2))).toEqual([])
  })

  it("lists SD001 and SD002 as Charles Boon and Brian Epstein", () => {
    const logs = [
      log(1, "https://seven-dials.netlify.app/charles-boon", "SD001"),
      log(2, "https://requestabet.abeta.co.uk/?userID=abc&accessToken=secret", "sd-2"),
      log(3, "https://seven-dials.netlify.app/charles-boon", "SD003"),
    ]
    expect(getBirminghamConferenceLogs(logs).map((row) => row.int_id)).toEqual([1, 2])
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.artworkTitle)).toEqual([
      "SD001 · Charles Boon (1877–1943)",
      "SD002 · Brian Epstein (1934–1967)",
    ])
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.link)).toEqual([
      "https://seven-dials.netlify.app/charles-boon",
      "https://seven-dials.netlify.app/brian-epstein",
    ])
    expect(buildBirminghamActivityEntries(logs, "admin").map((entry) => entry.link)).toEqual([
      "https://seven-dials.netlify.app/charles-boon",
      "https://seven-dials.netlify.app/brian-epstein",
    ])
    expect(
      buildBirminghamTrackedArtworkScanGroups(logs)
        .filter((group) => group.scans.length > 0)
        .map((group) => group.title)
    ).toEqual(["SD001 · Charles Boon (1877–1943)", "SD002 · Brian Epstein (1934–1967)"])
    expect(buildBirminghamTrackedArtworkScanGroups(logs)).toHaveLength(222)
    expect(getGalleryLogs(logs.slice(0, 2))).toEqual([])
  })
})

describe("birmingham live sessions", () => {
  it("keys a public session by the visitor SAR from a nearby SEEN, not the tag text_name", () => {
    const logs = [
      log(10, star.url, "MACD001"),
      seen(11, "sar-user-1", { visitor_number: "SAR00000001" }),
    ]
    const plot = buildBirminghamSarTimelinePlot(logs)
    expect(plot?.sars).toEqual(["sar-user-1"])
    expect(plot?.points[0]?.artworkTitle).toBe("The Star of Betlehem")
    expect(buildBirminghamActivityEntries(logs).map((entry) => entry.artworkTitle)).toEqual([
      "The Star of Betlehem",
    ])
    expect(buildBirminghamSarTimelineRowMetaMap(logs).get("sar-user-1")?.visitorNumber).toBe(
      "SAR00000001"
    )
    expect(buildBirminghamActivityEntries(logs)[0]?.seen.map((row) => row.int_id)).toEqual([11])
  })

  it("keeps admin activity titled by the MAC serial", () => {
    const logs = [
      log(10, "https://example.com/macd", "MACD001"),
      seen(11, "sar-user-1", { visitor_number: "SAR00000001" }),
    ]
    const plot = buildBirminghamSarTimelinePlot(logs, "admin")
    expect(plot?.sars).toEqual(["sar-user-1"])
    expect(plot?.points[0]?.artworkTitle).toBe("MACD001")
    expect(buildBirminghamActivityEntries(logs, "admin").map((entry) => entry.artworkTitle)).toEqual([
      "MACD001",
    ])
  })

  it("uses the same SAR for an artwork redirect paired with a nearby SEEN", () => {
    const logs = [log(20, star.url, "The Star of Betlehem"), seen(21, "sar-user-2")]
    expect(buildBirminghamSarTimelinePlot(logs)?.sars).toEqual(["sar-user-2"])
  })

  it("pairs a SEEN that already carries the same tag text_name", () => {
    const namedSeen = {
      ...seen(31, "sar-user-3"),
      text_name: "MACD001",
    }
    const logs = [log(30, star.url, "MACD001"), namedSeen]
    expect(buildBirminghamSarTimelinePlot(logs)?.sars).toEqual(["sar-user-3"])
  })

  it("leaves unpaired redirects without a seen visit", () => {
    expect(buildBirminghamActivityEntries([log(1, star.url)])[0]?.seen).toEqual([])
  })
})
