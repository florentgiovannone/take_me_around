import { describe, expect, it } from "vitest"
import {
  PICKABLE_SITE_IDS,
  PROJECT_DASHBOARD_SCOPES,
  scopeBadgeLabel,
  scopeDomainHint,
  scopeLabel,
  scopeOptionLabel,
  scopeSubtitle,
} from "@tma/config"
import { getGalleryLogs } from "@tma/analytics-gallery"
import { getMuseumLogs } from "@tma/analytics-museum"
import {
  buildActivityEntries,
  emptyActivityMessage,
  getScopedLogs,
  sarTimelineDomainLabel,
  sarTimelineDomainSuffix,
  trackedArtworkCount,
  trackedLinksMeta,
  trackedScansAcrossMeta,
  trackedScansMeta,
} from "./index"

const monaLisa = {
  int_id: 1,
  dtm_timestamp: "2026-10-19T15:04:00.000Z",
  txt_uid: null,
  text_name: "Mona Lisa",
  txt_message_type: "REDIRECTED",
  txt_message: "https://takemearound.gallery/mona-lisa",
}
const star = {
  ...monaLisa,
  int_id: 2,
  text_name: "The Star of Betlehem",
  txt_message: "https://takemearound.gallery/the-star-of-bethlehem",
}

describe("birmingham_conference scope", () => {
  it("is labelled and stays out of the combined dashboards", () => {
    expect(scopeLabel("birmingham_conference")).toBe("TMA Museums & Galleries Demonstrations")
    expect(scopeSubtitle("birmingham_conference")).toBe("Live demonstration activity")
    expect(scopeDomainHint("birmingham_conference")).toBe(
      "takemearound.gallery + takemearound.museum"
    )
    expect(scopeBadgeLabel("birmingham_conference")).toBe("TMA Museums & Galleries Demonstrations")
    expect(scopeOptionLabel("birmingham_conference")).toBe("TMA Museums & Galleries Demonstrations")
    expect(PICKABLE_SITE_IDS).not.toContain("birmingham_conference")
    expect(PROJECT_DASHBOARD_SCOPES).not.toContain("birmingham_conference_admin")
  })

  it("counts two public artworks and hides MAC serials that are not artwork urls", () => {
    expect(trackedArtworkCount("birmingham_conference")).toBe(2)
    expect(trackedArtworkCount("birmingham_conference", [
      {
        ...star,
        int_id: 3,
        text_name: "MACD001",
        txt_message: "https://example.com/macd",
      },
    ])).toBe(2)
    expect(trackedArtworkCount("birmingham_conference", [
      {
        ...star,
        int_id: 3,
        text_name: "MACD001",
        txt_message: "https://example.com/macd",
      },
      {
        ...star,
        int_id: 4,
        text_name: "MACF001",
        txt_message: "https://example.com/macf",
      },
    ])).toBe(2)
    expect(trackedScansMeta("birmingham_conference")).toBe("tracked demonstration scans")
    expect(trackedLinksMeta("birmingham_conference")).toBe("of 2 tracked conference artworks")
    expect(trackedScansAcrossMeta("birmingham_conference")).toBe(
      "across the two conference artworks"
    )
    expect(sarTimelineDomainLabel("birmingham_conference")).toBe("TMA Museums & Galleries Demonstrations")
    expect(sarTimelineDomainSuffix("birmingham_conference")).toBe("TMA Museums & Galleries Demonstrations")
    expect(emptyActivityMessage("birmingham_conference")).toBe(
      "No demonstration scans yet."
    )
    const macd = {
      ...star,
      int_id: 3,
      text_name: "MACD001",
      txt_message: "https://example.com/macd",
    }
    const macf = {
      ...star,
      int_id: 4,
      text_name: "MACF001",
      txt_message: "https://example.com/macf",
    }
    const taggedStar = {
      ...star,
      int_id: 5,
      text_name: "MACTSOB001",
      txt_message: "https://example.com/star",
    }
    expect(
      getScopedLogs([monaLisa, star, macd, macf, taggedStar], "birmingham_conference").map(
        (row) => row.int_id
      )
    ).toEqual([2, 5])
    expect(buildActivityEntries([star], "birmingham_conference")[0]?.artworkTitle).toBe(
      "The Star of Betlehem"
    )
    expect(getGalleryLogs([star])).toEqual([])
    expect(getMuseumLogs([star])).toEqual([])
    expect(getGalleryLogs([taggedStar])).toEqual([])
    expect(getMuseumLogs([taggedStar])).toEqual([])
  })
})

describe("birmingham_conference_admin scope", () => {
  it("is labelled as the admin dashboard and stays out of the operator switcher", () => {
    expect(scopeLabel("birmingham_conference_admin")).toBe("TMA Museums & Galleries Demonstrations · Admin")
    expect(scopeSubtitle("birmingham_conference_admin")).toBe(
      "Live tag activity"
    )
    expect(scopeDomainHint("birmingham_conference_admin")).toBe(
      "takemearound.gallery + takemearound.museum"
    )
    expect(scopeBadgeLabel("birmingham_conference_admin")).toBe(
      "TMA Museums & Galleries Demonstrations · Admin"
    )
    expect(scopeOptionLabel("birmingham_conference_admin")).toBe(
      "TMA Museums & Galleries Demonstrations · Admin"
    )
    expect(PICKABLE_SITE_IDS).not.toContain("birmingham_conference_admin")
    expect(PROJECT_DASHBOARD_SCOPES).not.toContain("birmingham_conference_admin")
  })

  it("counts distinct MAC serials and omits artwork urls without a MAC name", () => {
    const macd = {
      ...star,
      int_id: 3,
      text_name: "MACD001",
      txt_message: "https://example.com/macd",
    }
    const macf = {
      ...star,
      int_id: 4,
      text_name: "MACF001",
      txt_message: "https://example.com/macf",
    }
    const taggedStar = {
      ...star,
      int_id: 5,
      text_name: "MACTSOB001",
      txt_message: "https://example.com/star",
    }
    expect(trackedArtworkCount("birmingham_conference_admin")).toBe(0)
    expect(trackedArtworkCount("birmingham_conference_admin", [star, macd, macf, taggedStar])).toBe(3)
    expect(trackedScansMeta("birmingham_conference_admin")).toBe(
      "tracked demonstration tags"
    )
    expect(trackedLinksMeta("birmingham_conference_admin")).toBe(
      "of tracked MACD, MACF, MACTSOB, and MACTGB tags"
    )
    expect(trackedScansAcrossMeta("birmingham_conference_admin")).toBe(
      "across MACD, MACF, MACTSOB, and MACTGB tags"
    )
    expect(sarTimelineDomainLabel("birmingham_conference_admin")).toBe(
      "TMA Museums & Galleries Demonstrations · Admin"
    )
    expect(sarTimelineDomainSuffix("birmingham_conference_admin")).toBe(
      "TMA Museums & Galleries Demonstrations · Admin"
    )
    expect(emptyActivityMessage("birmingham_conference_admin")).toBe(
      "No demonstration tag scans yet."
    )
    expect(
      getScopedLogs([monaLisa, star, macd, macf, taggedStar], "birmingham_conference_admin").map(
        (row) => row.int_id
      )
    ).toEqual([3, 4, 5])
    expect(buildActivityEntries([macd], "birmingham_conference_admin")[0]?.artworkTitle).toBe(
      "MACD001"
    )
  })
})
