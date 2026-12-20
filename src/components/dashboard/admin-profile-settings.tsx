"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  CircleX,
  Globe,
  LoaderCircle,
  Lock,
  Mail,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import {
  getBuyerProfile as getAdminProfile,
  updateBuyerProfile as updateAdminProfile,
  type BuyerMarketplaceProfile as AdminMarketplaceProfile,
} from "@/lib/api/buyer"
import { cn } from "@/lib/utils"
import { DashboardFormSkeleton } from "@/components/dashboard/dashboard-layout"

type Language = "en" | "bn"
type Currency = "BDT" | "USD"

interface ProfileDraft {
  name: string
  phone: string
  city: string
  bio: string
}

interface PreferencesDraft {
  language: Language
  currency: Currency
}

interface FieldErrors {
  name?: string
  phone?: string
}

const emptyProfileDraft: ProfileDraft = { name: "", phone: "", city: "", bio: "" }
const defaultPreferences: PreferencesDraft = { language: "en", currency: "BDT" }

function profileDraftFrom(profile: AdminMarketplaceProfile): ProfileDraft {
  return {
    name: profile.name ?? "",
    phone: profile.phone ?? "",
    city: profile.city ?? "",
    bio: profile.bio ?? "",
  }
}

function preferencesFrom(profile: AdminMarketplaceProfile): PreferencesDraft {
  return {
    language: profile.language ?? "en",
    currency: profile.currency ?? "BDT",
  }
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const fieldClass = (disabled: boolean) =>
  cn(
    "h-11 w-full rounded-xl border border-burgundy/10 bg-white px-3.5 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/35 focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10",
    disabled && "cursor-not-allowed border-burgundy/10 bg-warm-ivory/50 text-charcoal/65",
    focusRing,
  )

const cardClass =
  "rounded-2xl border border-burgundy/10 bg-white p-5 shadow-[0_10px_32px_-20px_rgba(112,45,60,0.35)] sm:p-6"

function formatAccountDate(iso: string | null): string {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
}

function InfoCard({
  label,
  icon: Icon,
  children,
}: {
  label: string
  icon: typeof ShieldCheck
  children: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-burgundy/10 bg-warm-ivory/40 p-4">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy">
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        {label}
      </div>
      <dl className="mt-3 space-y-2.5 text-xs">{children}</dl>
    </div>
  )
}

function InfoRow({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <dt className="text-charcoal/50">{term}</dt>
      <dd className="text-right font-medium text-charcoal">{children}</dd>
    </div>
  )
}

export function AdminProfileSettings() {
  const { user, refreshProfile } = useAuth()
  const [profile, setProfile] = React.useState<AdminMarketplaceProfile | null>(null)

  const [draft, setDraft] = React.useState<ProfileDraft>(emptyProfileDraft)
  const [savedDraft, setSavedDraft] = React.useState<ProfileDraft>(emptyProfileDraft)
  const [prefs, setPrefs] = React.useState<PreferencesDraft>(defaultPreferences)
  const [savedPrefs, setSavedPrefs] = React.useState<PreferencesDraft>(defaultPreferences)

  const [editing, setEditing] = React.useState(false)
  const [loading, setLoading] = React.useState(true)
  const [savingProfile, setSavingProfile] = React.useState(false)
  const [savingPrefs, setSavingPrefs] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error"
    message: string
  } | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  const nameInputRef = React.useRef<HTMLInputElement>(null)

  const profileDirty = React.useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedDraft),
    [draft, savedDraft],
  )
  const prefsDirty =
    prefs.language !== savedPrefs.language || prefs.currency !== savedPrefs.currency
  const hasUnsavedChanges = profileDirty || prefsDirty

  // Warn before leaving the page while edits/preferences are unsaved.
  React.useEffect(() => {
    if (!hasUnsavedChanges) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [hasUnsavedChanges])

  // Also guard in-app links (sidebar, breadcrumb) which don't fire beforeunload.
  React.useEffect(() => {
    if (!hasUnsavedChanges) return

    function handleDocumentClick(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      const anchor = target.closest("a[href]")
      if (!(anchor instanceof HTMLAnchorElement)) return

      const href = anchor.getAttribute("href")
      if (!href || !href.startsWith("/") || href === window.location.pathname) return

      if (
        !window.confirm("You have unsaved changes. Leave this page anyway?")
      ) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    document.addEventListener("click", handleDocumentClick, true)
    return () => document.removeEventListener("click", handleDocumentClick, true)
  }, [hasUnsavedChanges])

  React.useEffect(() => {
    let cancelled = false

    const load = async () => {
      const res = await getAdminProfile()
      if (cancelled) return

      if (!res.body.success || !res.body.data?.user) {
        setError(!res.body.success ? res.body.message : "Could not load your profile.")
        setLoading(false)
        return
      }

      const loaded = res.body.data.user
      const nextDraft = profileDraftFrom(loaded)
      const nextPrefs = preferencesFrom(loaded)

      setProfile(loaded)
      setDraft(nextDraft)
      setSavedDraft(nextDraft)
      setPrefs(nextPrefs)
      setSavedPrefs(nextPrefs)
      setError(null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadNonce])

  function setField<K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }))
    if (fieldErrors[field as keyof FieldErrors]) {
      setFieldErrors((current) => ({ ...current, [field]: undefined }))
    }
    if (feedback) setFeedback(null)
  }

  function startEditing() {
    setEditing(true)
    setFeedback(null)
    window.setTimeout(() => nameInputRef.current?.focus(), 250)
  }

  function cancelEditing() {
    setDraft(savedDraft)
    setFieldErrors({})
    setEditing(false)
    setFeedback(null)
  }

  async function handleProfileSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing || !profileDirty || savingProfile) return

    const name = draft.name.trim()
    const phone = draft.phone.trim()
    const nextErrors: FieldErrors = {}

    if (name.length < 2) {
      nextErrors.name = "Full name must be at least 2 characters."
    }
    if (phone) {
      const digits = phone.replace(/\D/g, "")
      if (!/^\+?[0-9\s\-()]+$/.test(phone) || digits.length < 10 || digits.length > 15) {
        nextErrors.phone = "Enter a valid phone number (10-15 digits)."
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setFeedback({ tone: "error", message: "Please fix the highlighted fields." })
      return
    }

    setFieldErrors({})
    setSavingProfile(true)
    setFeedback(null)

    try {
      const res = await updateAdminProfile({
        name,
        phone,
        city: draft.city.trim(),
        bio: draft.bio.trim(),
      })

      if (!res.body.success || !res.body.data?.user) {
        setFeedback({
          tone: "error",
          message: !res.body.success
            ? res.body.message
            : "We couldn't save your profile. Please try again.",
        })
        return
      }

      const updated = res.body.data.user
      const nextDraft = profileDraftFrom(updated)

      // Only reset this section's baseline. Unsaved preference edits must be
      // preserved — the PATCH response reflects the server's older prefs.
      setProfile(updated)
      setDraft(nextDraft)
      setSavedDraft(nextDraft)
      setEditing(false)
      setFeedback({ tone: "success", message: "Your profile has been updated." })
      await refreshProfile()
    } catch {
      setFeedback({
        tone: "error",
        message: "We couldn't reach the server. Check your connection and try again.",
      })
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePreferencesSave() {
    if (!prefsDirty || savingPrefs) return

    setSavingPrefs(true)
    setFeedback(null)

    try {
      const res = await updateAdminProfile({
        language: prefs.language,
        currency: prefs.currency,
      })

      if (!res.body.success || !res.body.data?.user) {
        setFeedback({
          tone: "error",
          message: !res.body.success
            ? res.body.message
            : "We couldn't save your preferences. Please try again.",
        })
        return
      }

      const updated = res.body.data.user
      const nextPrefs = preferencesFrom(updated)

      // Only reset this section's baseline. Unsaved personal-info edits must be
      // preserved — the PATCH response reflects the server's older profile.
      setProfile(updated)
      setPrefs(nextPrefs)
      setSavedPrefs(nextPrefs)
      setFeedback({ tone: "success", message: "Your preferences have been saved." })
      await refreshProfile()
    } catch {
      setFeedback({
        tone: "error",
        message: "We couldn't reach the server. Check your connection and try again.",
      })
    } finally {
      setSavingPrefs(false)
    }
  }

  const avatarSrc = profile?.image || "/avatar-demo.svg"
  const canSaveProfile = editing && profileDirty && !savingProfile && !savingPrefs

  return (
    <div className="space-y-6">
      <header>
        <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1.5 text-xs text-[#8B8585]">
          <Link href="/dashboard/admin" className="hover:text-burgundy">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-charcoal">Settings</span>
        </nav>
        <h1
          className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px] sm:leading-tight"
          style={{ fontFamily: "var(--font-admin-heading)" }}
        >
          Profile Settings
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-[#8B8585]">
          Manage your personal information and account preferences.
        </p>
      </header>

      {feedback && (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          aria-live={feedback.tone === "error" ? "assertive" : "polite"}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm",
            feedback.tone === "error"
              ? "border-burgundy/20 bg-burgundy/5 text-burgundy"
              : "border-burgundy/10 bg-white text-charcoal",
          )}
        >
          {feedback.tone === "error" ? (
            <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <BadgeCheck className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden="true" />
          )}
          <p className="min-w-0 flex-1 font-medium leading-6">{feedback.message}</p>
        </div>
      )}

      {loading ? (
        <DashboardFormSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-burgundy/15 bg-white p-8 text-center shadow-xs">
          <AlertCircle className="mx-auto size-8 text-burgundy" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-charcoal">Couldn&apos;t load profile settings</p>
          <p className="mt-1 text-xs text-[#8B8585]">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setReloadNonce((n) => n + 1)
            }}
            className={cn(
              "mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
              focusRing,
            )}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* Profile Overview */}
          <section
            aria-label="Profile overview"
            className={cn(cardClass, "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between")}
          >
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-full border border-burgundy/10 bg-warm-ivory">
                <Image
                  src={avatarSrc}
                  alt={`${profile?.name ?? "Admin"}'s profile picture`}
                  fill
                  sizes="80px"
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <h2
                  className="truncate text-lg font-bold tracking-tight text-charcoal"
                  style={{ fontFamily: "var(--font-admin-heading)" }}
                >
                  {profile?.name || "Bechedaw Admin"}
                </h2>
                <p className="mt-0.5 truncate text-xs text-[#8B8585]">
                  {profile?.email || "admin@bechedaw.com"}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-burgundy/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-burgundy">
                    <ShieldCheck className="size-3" aria-hidden="true" />
                    Administrator
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-700">
                    <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                    Active
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={startEditing}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-burgundy/15 bg-white px-3.5 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-warm-ivory",
                focusRing,
              )}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit Profile
            </button>
          </section>

          {/* Personal Information */}
          <form onSubmit={(event) => void handleProfileSave(event)} noValidate>
            <section
              aria-labelledby="admin-profile-information-heading"
              className={cardClass}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2
                    id="admin-profile-information-heading"
                    className="text-base font-semibold tracking-tight text-charcoal"
                  >
                    Personal Information
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-[#8B8585]">
                    Your name and location appear on your marketplace activity.
                  </p>
                </div>
                {editing ? (
                  <button
                    type="button"
                    onClick={cancelEditing}
                    className={cn(
                      "inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-burgundy/15 bg-white px-3.5 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-warm-ivory",
                      focusRing,
                    )}
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startEditing}
                    className={cn(
                      "inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-burgundy/15 bg-white px-3.5 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-warm-ivory",
                      focusRing,
                    )}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Edit Profile
                  </button>
                )}
              </div>

              {/* Avatar — display only; avatar updates are not supported here. */}
              <div className="mt-6 flex items-center gap-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-burgundy/10 bg-warm-ivory">
                  <Image
                    src={avatarSrc}
                    alt="Profile picture"
                    fill
                    sizes="64px"
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-charcoal">Profile Picture</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-[#8B8585]">
                    <Lock className="size-3 shrink-0" aria-hidden="true" />
                    Managed by your authentication account and not editable here.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-profile-name"
                    className="mb-1.5 block text-xs font-semibold text-charcoal"
                  >
                    Full Name
                  </label>
                  <input
                    ref={nameInputRef}
                    id="admin-profile-name"
                    type="text"
                    value={draft.name}
                    disabled={!editing}
                    maxLength={80}
                    autoComplete="name"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? "admin-name-error" : undefined}
                    onChange={(event) => setField("name", event.target.value)}
                    className={fieldClass(!editing)}
                  />
                  {fieldErrors.name && (
                    <p id="admin-name-error" className="mt-1.5 text-[11px] font-medium text-red-600">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="admin-profile-email"
                    className="mb-1.5 block text-xs font-semibold text-charcoal"
                  >
                    Email Address
                  </label>
                  <input
                    id="admin-profile-email"
                    type="email"
                    value={profile?.email ?? ""}
                    disabled
                    readOnly
                    aria-describedby="admin-email-hint"
                    className={fieldClass(true)}
                  />
                  <p id="admin-email-hint" className="mt-1.5 text-[11px] text-[#8B8585]">
                    Managed by authentication and read-only on this page.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="admin-profile-phone"
                    className="mb-1.5 block text-xs font-semibold text-charcoal"
                  >
                    Phone Number
                  </label>
                  <input
                    id="admin-profile-phone"
                    type="tel"
                    value={draft.phone}
                    disabled={!editing}
                    maxLength={24}
                    placeholder="+880 1712-345678"
                    autoComplete="tel"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? "admin-phone-error" : undefined}
                    onChange={(event) => setField("phone", event.target.value)}
                    className={fieldClass(!editing)}
                  />
                  {fieldErrors.phone && (
                    <p id="admin-phone-error" className="mt-1.5 text-[11px] font-medium text-red-600">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="admin-profile-city"
                    className="mb-1.5 block text-xs font-semibold text-charcoal"
                  >
                    City
                  </label>
                  <input
                    id="admin-profile-city"
                    type="text"
                    value={draft.city}
                    disabled={!editing}
                    maxLength={60}
                    placeholder="Dhaka"
                    autoComplete="address-level2"
                    onChange={(event) => setField("city", event.target.value)}
                    className={fieldClass(!editing)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="admin-profile-bio"
                    className="mb-1.5 block text-xs font-semibold text-charcoal"
                  >
                    Short Bio <span className="font-normal text-charcoal/45">(optional)</span>
                  </label>
                  <textarea
                    id="admin-profile-bio"
                    value={draft.bio}
                    disabled={!editing}
                    maxLength={300}
                    rows={3}
                    placeholder="A short introduction for your marketplace profile"
                    onChange={(event) => setField("bio", event.target.value)}
                    className={cn(fieldClass(!editing), "h-auto py-2.5")}
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-burgundy/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-[#8B8585]">
                  {editing
                    ? "Save your changes to update your marketplace profile."
                    : "Click Edit Profile to update your personal details."}
                </p>
                <button
                  type="submit"
                  disabled={!canSaveProfile}
                  className={cn(
                    "inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-burgundy px-5 text-xs font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-burgundy/40 disabled:shadow-none sm:self-auto",
                    focusRing,
                  )}
                >
                  {savingProfile ? (
                    <>
                      <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Save className="size-3.5" aria-hidden="true" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </section>
          </form>

          {/* Preferences */}
          <section
            aria-labelledby="admin-preferences-heading"
            className={cardClass}
          >
            <h2
              id="admin-preferences-heading"
              className="text-base font-semibold tracking-tight text-charcoal"
            >
              Preferences
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#8B8585]">
              Choose your display language and preferred marketplace currency.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-pref-language"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-charcoal"
                >
                  <Globe className="size-3.5 text-burgundy" aria-hidden="true" />
                  Language
                </label>
                <select
                  id="admin-pref-language"
                  value={prefs.language}
                  onChange={(event) => {
                    setPrefs((current) => ({
                      ...current,
                      language: event.target.value as Language,
                    }))
                    if (feedback) setFeedback(null)
                  }}
                  className={fieldClass(false)}
                >
                  <option value="en">English</option>
                  <option value="bn">বাংলা</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-pref-currency"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-charcoal"
                >
                  <Wallet className="size-3.5 text-burgundy" aria-hidden="true" />
                  Preferred Currency
                </label>
                <select
                  id="admin-pref-currency"
                  value={prefs.currency}
                  onChange={(event) => {
                    setPrefs((current) => ({
                      ...current,
                      currency: event.target.value as Currency,
                    }))
                    if (feedback) setFeedback(null)
                  }}
                  className={fieldClass(false)}
                >
                  <option value="BDT">BDT (৳)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t border-burgundy/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-[#8B8585]">
                Preferences are saved independently of your personal details.
              </p>
              <button
                type="button"
                disabled={!prefsDirty || savingPrefs || savingProfile}
                onClick={() => void handlePreferencesSave()}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-burgundy px-5 text-xs font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-burgundy/40 disabled:shadow-none sm:self-auto",
                  focusRing,
                )}
              >
                {savingPrefs ? (
                  <>
                    <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="size-3.5" aria-hidden="true" />
                    Save Preferences
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Account Information — read-only */}
          <section
            aria-labelledby="admin-account-information-heading"
            className={cardClass}
          >
            <h2
              id="admin-account-information-heading"
              className="text-base font-semibold tracking-tight text-charcoal"
            >
              Account Information
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#8B8585]">
              Informational only. Role, permissions, and account status cannot be changed here.
            </p>

            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <InfoCard label="Account Information" icon={ShieldCheck}>
                <InfoRow term="Account Status">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-700">
                    <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                    Active
                  </span>
                </InfoRow>
                <InfoRow term="Account Creation Date">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="size-3 text-charcoal/40" aria-hidden="true" />
                    {formatAccountDate(profile?.createdAt ?? null)}
                  </span>
                </InfoRow>
                <InfoRow term="Email">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="size-3 text-charcoal/40" aria-hidden="true" />
                    {user?.emailVerified === false ? "Not verified" : "Verified"}
                  </span>
                </InfoRow>
              </InfoCard>

              <InfoCard label="Role Information" icon={BadgeCheck}>
                <InfoRow term="Account Role">
                  <span className="inline-flex rounded-full bg-burgundy/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-burgundy">
                    Administrator
                  </span>
                </InfoRow>
                <InfoRow term="Privileges">
                  <span className="inline-flex items-center gap-1">
                    <UserRound className="size-3 text-charcoal/40" aria-hidden="true" />
                    Administrator access
                  </span>
                </InfoRow>
                <InfoRow term="Source">
                  <span className="text-charcoal/70">Marketplace profile</span>
                </InfoRow>
              </InfoCard>

              <InfoCard label="Current Preferences" icon={Globe}>
                <InfoRow term="Language">
                  <span>{savedPrefs.language === "bn" ? "বাংলা" : "English"}</span>
                </InfoRow>
                <InfoRow term="Currency">
                  <span>{savedPrefs.currency} ({savedPrefs.currency === "BDT" ? "৳" : "$"})</span>
                </InfoRow>
                <InfoRow term="Visibility">
                  <span className="text-charcoal/70">Personal only</span>
                </InfoRow>
              </InfoCard>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
