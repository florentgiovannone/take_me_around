import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import {
  DashboardAboutLinks,
  DashboardActivityPanel,
  DashboardAudiencePanel,
  DashboardCountsPanel,
  DashboardOverviewPanel,
  DashboardSarTimelinePanel,
  DashboardTabsNav,
  SiteScopeProvider,
  type DashboardTabId,
} from "@tma/dashboard-ui"
import type { PoiseLog } from "@tma/dashboard-scope"
import { readAdminSession } from "../adminSession"
import { mergeArtworkScans, readArtworkScans } from "../artworkScans"
import ConsentNotice from "../ConsentNotice"
import {
  CONTACT_UNAVAILABLE,
  contactOutcomeFromResponse,
  contactPayload,
  validateContactForm,
  type ContactFormErrors,
  type ContactFormValues,
} from "../contactForm"
import { registrationBaseUrl } from "../registrationFlow"
import {
  PACK_REGISTRATION_PATH,
  adminScanLabel,
  applyContactPrefill,
  DASHBOARD_EARLIEST_UTC_DAY,
  dashboardDayRange,
  filterLogsByUtcDay,
  latestConfirmedMacdRegistration,
  macdPackNumbersNewestFirst,
  packNumberFromMacdTag,
  packsNeedingLookup,
  parseConfirmedRegistrations,
  registrationDetailFields,
  registrationForPack,
  registrationFromCache,
  rowsFromPackCache,
  todayUtcDayKey,
  type ConfirmedRegistration,
  type PackLookupCache,
} from "../scanRegistrations"
import "../../../dashboard/src/styles/style.css"
import "@tma/brand/dashboard.css"
import "../styles/dashboard.css"

const POLL_INTERVAL_MS = 5000

type FetchLogsResult =
  | { ok: true; data: PoiseLog[] }
  | { ok: false; code: "denied" | "unconfigured" | "unexpected" | "status" | "network"; status?: number }

async function fetchPackRegistration(packNumber: string): Promise<ConfirmedRegistration[] | null> {
  try {
    const response = await fetch(
      `${PACK_REGISTRATION_PATH}?packNumber=${encodeURIComponent(packNumber)}`,
      { headers: { "ngrok-skip-browser-warning": "true" } }
    )
    if (!response.ok) return null
    return parseConfirmedRegistrations(await response.json())
  } catch {
    return null
  }
}

async function fetchDashboardLogs(): Promise<FetchLogsResult> {
  try {
    const response = await fetch("/api/secure/items")
    if (response.status === 401) return { ok: false, code: "denied" }
    if (response.status === 503) return { ok: false, code: "unconfigured" }
    if (!response.ok) return { ok: false, code: "status", status: response.status }
    const data = (await response.json()) as PoiseLog[]
    if (!Array.isArray(data)) return { ok: false, code: "unexpected" }
    return { ok: true, data }
  } catch {
    return { ok: false, code: "network" }
  }
}

function errorMessage(result: Extract<FetchLogsResult, { ok: false }>): string {
  if (result.code === "denied") return "Dashboard access was denied."
  if (result.code === "unconfigured") return "Dashboard API is not configured."
  if (result.code === "unexpected") return "Dashboard returned an unexpected response."
  if (result.code === "status") return `Dashboard request failed (${result.status}).`
  return "Dashboard request failed."
}

const EMPTY_FORM: ContactFormValues = {
  name: "",
  email: "",
  organisation: "",
  message: "",
  consent: false,
}

type ConferenceDashboardScope = "birmingham_conference" | "birmingham_conference_admin"

type DashboardPageProps = {
  scope?: ConferenceDashboardScope
}

export default function DashboardPage({
  scope = "birmingham_conference",
}: DashboardPageProps) {
  const showContact = scope === "birmingham_conference"
  const isAdmin = scope === "birmingham_conference_admin"
  const title =
    scope === "birmingham_conference_admin"
      ? "TMA Museums & Galleries Demonstrator · Admin"
      : "TMA Museums & Galleries Demonstrator Dashboard"
  const subtitle =
    scope === "birmingham_conference_admin"
      ? "Live tag activity"
      : "Live activity"
  const [logs, setLogs] = useState<PoiseLog[]>(() => readArtworkScans())
  const [packCache, setPackCache] = useState<PackLookupCache>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [activeTab, setActiveTab] = useState<DashboardTabId>("activity")
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<ContactFormErrors>({})
  const [notice, setNotice] = useState("")
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [fromDay, setFromDay] = useState<string | null>(DASHBOARD_EARLIEST_UTC_DAY)
  const [toDay, setToDay] = useState<string | null>(() => todayUtcDayKey())
  const contactRef = useRef<HTMLElement>(null)
  const contactPrefillAppliedRef = useRef(false)
  const packLookupInFlightRef = useRef(new Set<string>())
  const visibleLogs = useMemo(
    () => filterLogsByUtcDay(logs, dashboardDayRange({ from: fromDay, to: toDay })),
    [logs, fromDay, toDay]
  )
  const macdPackKey = macdPackNumbersNewestFirst(visibleLogs).join(",")

  const loadLogs = async (showLoading: boolean) => {
    if (showLoading) setLoading(true)
    const result = await fetchDashboardLogs()
    const nextLogs = result.ok
      ? mergeArtworkScans(result.data)
      : mergeArtworkScans(showLoading ? [] : logs)
    setLogs(nextLogs)
    setReady(true)
    if (!result.ok) {
      if (showLoading) setError(errorMessage(result))
    } else {
      setError(null)
    }
    if (showLoading) setLoading(false)
  }

  useEffect(() => {
    if (!isAdmin) return
    void (async () => {
      const session = await readAdminSession()
      if (session !== "open") window.location.replace("/admindashboard")
    })()
  }, [isAdmin])

  useEffect(() => {
    void loadLogs(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    const interval = setInterval(() => {
      void loadLogs(false)
    }, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [ready])

  useEffect(() => {
    if (!contactOpen) return
    contactRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [contactOpen])

  useEffect(() => {
    const packs = macdPackKey ? macdPackKey.split(",") : []
    const needed = packsNeedingLookup(
      packs,
      packCache,
      isAdmin ? "all" : "untilConfirmed"
    ).filter((pack) => !packLookupInFlightRef.current.has(pack))
    if (needed.length === 0) return

    needed.forEach((pack) => packLookupInFlightRef.current.add(pack))
    void (async () => {
      const updates: PackLookupCache = {}
      await Promise.all(
        needed.map(async (pack) => {
          const rows = await fetchPackRegistration(pack)
          if (rows === null) return
          updates[pack] = registrationForPack(rows, pack) ?? null
        })
      )
      needed.forEach((pack) => packLookupInFlightRef.current.delete(pack))
      if (Object.keys(updates).length === 0) return
      setPackCache((current) => ({ ...current, ...updates }))
    })()
  }, [isAdmin, macdPackKey, packCache])

  useEffect(() => {
    if (!contactOpen) {
      contactPrefillAppliedRef.current = false
      return
    }
    if (!showContact || contactPrefillAppliedRef.current) return
    const match = latestConfirmedMacdRegistration(visibleLogs, rowsFromPackCache(packCache))
    if (!match) return
    contactPrefillAppliedRef.current = true
    setForm((current) => applyContactPrefill(current, match))
  }, [showContact, contactOpen, visibleLogs, packCache])

  function registrationForTitle(title: string): ConfirmedRegistration | undefined {
    const pack = packNumberFromMacdTag(title)
    return pack ? registrationFromCache(packCache, pack) : undefined
  }

  function closeContact() {
    setContactOpen(false)
    setSent(false)
    setNotice("")
    setFieldErrors({})
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const result = validateContactForm(form)
    if (!result.ok) {
      setNotice("")
      setFieldErrors(result.errors)
      setSent(false)
      return
    }
    const baseUrl = registrationBaseUrl()
    if (!baseUrl) {
      setNotice(CONTACT_UNAVAILABLE)
      return
    }
    setFieldErrors({})
    setSubmitting(true)
    setNotice("")
    try {
      const response = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(contactPayload(form)),
      })
      const body = (await response.json()) as {
        ok: boolean
        error?: string
        message?: string
        errors?: ContactFormErrors
      }
      const outcome = contactOutcomeFromResponse(response.status, body)
      if (outcome.type === "sent") {
        setForm(EMPTY_FORM)
        contactPrefillAppliedRef.current = true
        setSent(true)
        setNotice(outcome.message)
        return
      }
      if (outcome.type === "fields") {
        setNotice("")
        setFieldErrors(outcome.errors)
        return
      }
      setNotice(outcome.message)
    } catch {
      setSent(false)
      setNotice(CONTACT_UNAVAILABLE)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={`tma-dashboard tma-main-dashboard tma-brand${showContact && contactOpen ? " birmingham-contact-is-open" : ""}`}
    >
      <DashboardAboutLinks />
      <header className="tma-header tma-main-dashboard-header">
        <div className="tma-header-inner tma-main-dashboard-header-inner">
          <h5 className="tma-main-dashboard-eyebrow">Take Me Around · Analytics</h5>
          <h1 className="tma-page-title tma-main-dashboard-title">{title}</h1>
          <p className="tma-page-subtitle tma-main-dashboard-subtitle">{subtitle}</p>
          <div className="birmingham-day-filter">
            <label htmlFor="birmingham-day-filter-from">
              From
              <input
                id="birmingham-day-filter-from"
                type="date"
                value={fromDay ?? ""}
                min={DASHBOARD_EARLIEST_UTC_DAY}
                max={toDay ?? todayUtcDayKey()}
                onChange={(event) => {
                  const value = event.target.value
                  setFromDay(value && value < DASHBOARD_EARLIEST_UTC_DAY ? DASHBOARD_EARLIEST_UTC_DAY : value || null)
                }}
              />
            </label>
            <label htmlFor="birmingham-day-filter-to">
              To
              <input
                id="birmingham-day-filter-to"
                type="date"
                value={toDay ?? ""}
                min={DASHBOARD_EARLIEST_UTC_DAY}
                max={todayUtcDayKey()}
                onChange={(event) => {
                  const value = event.target.value
                  setToDay(
                    value && value < DASHBOARD_EARLIEST_UTC_DAY
                      ? DASHBOARD_EARLIEST_UTC_DAY
                      : value || null
                  )
                }}
              />
            </label>
            {fromDay || toDay ? (
              <button
                type="button"
                onClick={() => {
                  setFromDay(null)
                  setToDay(null)
                }}
              >
                All days
              </button>
            ) : null}
          </div>
          <p className="birmingham-dashboard-note">
            Note: click-throughs from a digital copy booklet do not register data points in this dashboard - only taps originating from a physical Genie descriptor can be authenticated as data records.
          </p>
        </div>
        {isAdmin ? (
          <div className="birmingham-admin-logout">
            <a href="/admin">Registrations</a>
            <form method="post" action="/admindashboard">
              <input type="hidden" name="logout" value="1" />
              <button type="submit">Logout</button>
            </form>
          </div>
        ) : null}
      </header>
      <div className="tma-content">
        <DashboardTabsNav activeTab={activeTab} onChange={setActiveTab} />
        {loading && (
          <div className="tma-analytics-card tma-dashboard-status-card">
            <p>Loading activity</p>
          </div>
        )}
        {error && <p className="tma-dashboard-error">{error}</p>}
        <SiteScopeProvider
          scope={scope}
          scanTitle={
            isAdmin ? (title) => adminScanLabel(title, registrationForTitle(title)) : undefined
          }
          scanRegistrationFields={
            isAdmin
              ? (title) => {
                  const row = registrationForTitle(title)
                  return row ? registrationDetailFields(row) : null
                }
              : undefined
          }
        >
          {!loading && activeTab === "activity" && <DashboardActivityPanel logs={visibleLogs} />}
          {!loading && activeTab === "counts" && <DashboardCountsPanel logs={visibleLogs} />}
          {!loading && activeTab === "overview" && <DashboardOverviewPanel logs={visibleLogs} />}
          {!loading && activeTab === "audience" && <DashboardAudiencePanel logs={visibleLogs} />}
          {!loading && activeTab === "sar" && <DashboardSarTimelinePanel logs={visibleLogs} />}
        </SiteScopeProvider>
        {showContact && contactOpen && (
          <section className="tma-analytics-card birmingham-contact" ref={contactRef}>
            <div className="birmingham-contact-heading">
              <h2>Talk to Take Me Around</h2>
              <button
                type="button"
                className="birmingham-contact-close"
                disabled={submitting}
                onClick={closeContact}
              >
                Close
              </button>
            </div>
            <p>Tell us about your venue.</p>
            {sent ? (
              <p className="birmingham-contact-thanks">{notice}</p>
            ) : (
              <form className="birmingham-contact-form" onSubmit={onSubmit} noValidate>
                <label>
                  Name
                  <input
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                  />
                  {fieldErrors.name && <span className="birmingham-contact-error">{fieldErrors.name}</span>}
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                  />
                  {fieldErrors.email && (
                    <span className="birmingham-contact-error">{fieldErrors.email}</span>
                  )}
                </label>
                <label>
                  Organisation
                  <input
                    value={form.organisation}
                    onChange={(event) => setForm({ ...form, organisation: event.target.value })}
                  />
                  {fieldErrors.organisation && (
                    <span className="birmingham-contact-error">{fieldErrors.organisation}</span>
                  )}
                </label>
                <label>
                  Message
                  <textarea
                    rows={4}
                    value={form.message}
                    onChange={(event) => setForm({ ...form, message: event.target.value })}
                  />
                  {fieldErrors.message && (
                    <span className="birmingham-contact-error">{fieldErrors.message}</span>
                  )}
                </label>
                <ConsentNotice
                  checked={form.consent}
                  error={fieldErrors.consent}
                  errorClassName="birmingham-contact-error"
                  onChange={(consent) => setForm({ ...form, consent })}
                />
                {notice && <p className="birmingham-contact-error">{notice}</p>}
                <button type="submit" disabled={submitting}>
                  Send message
                </button>
              </form>
            )}
          </section>
        )}
      </div>
      {showContact && !contactOpen && (
        <button type="button" className="birmingham-contact-open" onClick={() => setContactOpen(true)}>
          Talk to us
        </button>
      )}
    </div>
  )
}
