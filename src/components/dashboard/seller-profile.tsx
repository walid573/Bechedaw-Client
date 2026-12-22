"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { AvatarUploader } from "@/components/dashboard/avatar-uploader"
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CircleX,
  Globe,
  LoaderCircle,
  Mail,
  Pencil,
  Save,
  ShieldCheck,
  Wallet,
} from "lucide-react"
import {
  updateSellerProfile,
  type SellerProfile,
  type SellerProfileUpdate,
} from "@/lib/api/seller"
import { persistSellerAvatar } from "@/lib/avatar"
import { cn } from "@/lib/utils"

interface ProfileDraft {
  name: string
  phone: string
  city: string
  bio: string
  businessName: string
  businessDescription: string
  language: "en" | "bn"
  currency: "BDT" | "USD"
}

function draftFromProfile(profile: SellerProfile): ProfileDraft {
  return {
    name: profile.name ?? "",
    phone: profile.phone ?? "",
    city: profile.city ?? "",
    bio: profile.bio ?? "",
    businessName: profile.businessName ?? "",
    businessDescription: profile.businessDescription ?? "",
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

const monthYearFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})

function formatMemberSince(iso?: string): string {
  if (!iso) return "—"
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "—" : monthYearFormatter.format(date)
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

function InfoRow({
  term,
  children,
}: {
  term: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <dt className="text-charcoal/50">{term}</dt>
      <dd className="text-right font-medium text-charcoal">{children}</dd>
    </div>
  )
}

export function SellerProfile({ profile }: { profile: SellerProfile }) {
  const router = useRouter()
  const { user, refreshProfile } = useAuth()
  const [draft, setDraft] = React.useState<ProfileDraft>(() => draftFromProfile(profile))
  const [editing, setEditing] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [avatarDirty, setAvatarDirty] = React.useState(false)
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error"
    message: string
  } | null>(null)

  const dirty = React.useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(draftFromProfile(profile)),
    [draft, profile],
  )
  const hasUnsavedChanges = (editing && dirty) || avatarDirty

  // Warn before leaving the page while profile edits are unsaved.
  React.useEffect(() => {
    if (!hasUnsavedChanges) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [hasUnsavedChanges])

  // Also guard in-app links (sidebar, account menu) which don't fire beforeunload.
  React.useEffect(() => {
    if (!hasUnsavedChanges) return

    function handleDocumentClick(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      const anchor = target.closest("a[href]")
      if (!(anchor instanceof HTMLAnchorElement)) return

      const href = anchor.getAttribute("href")
      if (!href || !href.startsWith("/") || href === window.location.pathname) return

      if (!window.confirm("You have unsaved changes. Leave this page anyway?")) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    document.addEventListener("click", handleDocumentClick, true)
    return () => document.removeEventListener("click", handleDocumentClick, true)
  }, [hasUnsavedChanges])

  function setField<K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }))
    if (feedback) setFeedback(null)
  }

  function startEditing() {
    setEditing(true)
    setFeedback(null)
  }

  function cancelEditing() {
    setDraft(draftFromProfile(profile))
    setEditing(false)
    setFeedback(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing || !dirty || saving) return

    const name = draft.name.trim()
    const phone = draft.phone.trim()
    if (name.length < 2) {
      setFeedback({ tone: "error", message: "Full name must be at least 2 characters." })
      return
    }
    if (phone && !/^\+?[0-9\s\-()]+$/.test(phone)) {
      setFeedback({ tone: "error", message: "Enter a valid phone number." })
      return
    }

    const businessName = draft.businessName.trim()
    const businessDescription = draft.businessDescription.trim()
    const initialBusinessName = (profile.businessName ?? "").trim()
    const initialBusinessDescription = (profile.businessDescription ?? "").trim()

    const businessNameChanged = businessName !== initialBusinessName
    const businessDescriptionChanged = businessDescription !== initialBusinessDescription

    if (businessNameChanged && (businessName.length < 2 || businessName.length > 100)) {
      setFeedback({
        tone: "error",
        message: "Business name must be between 2 and 100 characters.",
      })
      return
    }
    if (
      businessDescriptionChanged &&
      (businessDescription.length < 20 || businessDescription.length > 1000)
    ) {
      setFeedback({
        tone: "error",
        message: "Business description must be between 20 and 1000 characters.",
      })
      return
    }

    const payload: SellerProfileUpdate = {
      name,
      phone,
      city: draft.city.trim(),
      bio: draft.bio.trim(),
      language: draft.language,
      currency: draft.currency,
    }
    // Only send business fields when changed so legacy approved profiles with
    // empty business fields can still edit unrelated personal details.
    if (businessNameChanged) payload.businessName = businessName
    if (businessDescriptionChanged) payload.businessDescription = businessDescription

    setSaving(true)
    setFeedback(null)
    try {
      const { status, body: response } = await updateSellerProfile(payload)
      const succeeded =
        status >= 200 &&
        status < 300 &&
        response.success === true

      if (!succeeded) {
        const message = !response.success
          ? response.message
          : "We couldn't save your profile. Please try again."
        setFeedback({ tone: "error", message })
        return
      }

      const updated = response.data?.profile ?? null

      if (updated) setDraft(draftFromProfile(updated))
      setEditing(false)
      setFeedback({ tone: "success", message: "Your profile has been updated." })
      router.refresh()
    } catch {
      setFeedback({
        tone: "error",
        message: "We couldn't reach the server. Check your connection and try again.",
      })
    } finally {
      setSaving(false)
    }
  }

  const isActive = profile.accountStatus !== "banned"
  const isApprovedSeller = profile.sellerStatus === "approved"
  const canSave = editing && dirty && !saving

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px] sm:leading-tight">
          Profile Settings
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-charcoal/60">
          Manage your personal details, profile picture, and seller preferences.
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

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile information */}
        <section
          aria-labelledby="profile-information-heading"
          className="rounded-2xl border border-burgundy/10 bg-white p-5 shadow-[0_10px_32px_-20px_rgba(112,45,60,0.35)] sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2
                id="profile-information-heading"
                className="text-base font-semibold tracking-tight text-charcoal"
              >
                Profile Information
              </h2>
              <p className="mt-1 text-xs leading-5 text-charcoal/55">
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

          {/* Shared avatar uploader: explicit Save persists via PATCH /api/seller/profile. */}
          <div className="mt-6">
            <AvatarUploader
              name={profile.name}
              image={profile.avatar}
              persistImage={persistSellerAvatar}
              disabled={saving}
              onDirtyChange={setAvatarDirty}
              onSaved={async () => {
                await refreshProfile()
                router.refresh()
              }}
            />
          </div>

          {/* Editable fields */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="mb-1.5 block text-xs font-semibold text-charcoal">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={draft.name}
                disabled={!editing}
                maxLength={80}
                autoComplete="name"
                onChange={(event) => setField("name", event.target.value)}
                className={fieldClass(!editing)}
              />
            </div>
            <div>
              <label htmlFor="profile-email" className="mb-1.5 block text-xs font-semibold text-charcoal">
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={profile.email ?? ""}
                disabled
                readOnly
                className={fieldClass(true)}
              />
            </div>
            <div>
              <label htmlFor="profile-phone" className="mb-1.5 block text-xs font-semibold text-charcoal">
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={draft.phone}
                disabled={!editing}
                maxLength={24}
                placeholder="+880 1712-345678"
                autoComplete="tel"
                onChange={(event) => setField("phone", event.target.value)}
                className={fieldClass(!editing)}
              />
            </div>
            <div>
              <label htmlFor="profile-city" className="mb-1.5 block text-xs font-semibold text-charcoal">
                Location
              </label>
              <input
                id="profile-city"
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
            {editing && (
              <>
                <div className="sm:col-span-2">
                  <label htmlFor="profile-businessName" className="mb-1.5 block text-xs font-semibold text-charcoal">
                    Business Name
                  </label>
                  <input
                    id="profile-businessName"
                    type="text"
                    value={draft.businessName}
                    maxLength={100}
                    placeholder="e.g., Crafty Corner BD"
                    onChange={(event) => setField("businessName", event.target.value)}
                    className={fieldClass(false)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="profile-businessDescription" className="mb-1.5 block text-xs font-semibold text-charcoal">
                    Business Description
                  </label>
                  <textarea
                    id="profile-businessDescription"
                    value={draft.businessDescription}
                    maxLength={1000}
                    rows={3}
                    placeholder="Describe your business and the products you sell (20–1000 characters)"
                    onChange={(event) => setField("businessDescription", event.target.value)}
                    className={cn(fieldClass(false), "h-auto py-2.5")}
                  />
                  <p className="mt-1 text-[11px] leading-4 text-charcoal/45">
                    Shown on your public seller profile. Between 20 and 1000 characters.
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="profile-bio" className="mb-1.5 block text-xs font-semibold text-charcoal">
                    Short bio <span className="font-normal text-charcoal/45">(optional)</span>
                  </label>
                  <textarea
                    id="profile-bio"
                    value={draft.bio}
                    maxLength={300}
                    rows={2}
                    placeholder="Tell buyers a little about yourself"
                    onChange={(event) => setField("bio", event.target.value)}
                    className={cn(fieldClass(false), "h-auto py-2.5")}
                  />
                </div>
              </>
            )}
            {!editing && (draft.businessName || draft.businessDescription) && (
              <div className="sm:col-span-2 rounded-xl border border-burgundy/10 bg-warm-ivory/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy">
                  Business Information
                </p>
                {draft.businessName && (
                  <p className="mt-2 text-sm font-semibold text-charcoal">
                    {draft.businessName}
                  </p>
                )}
                {draft.businessDescription && (
                  <p className="mt-1 text-xs leading-5 text-charcoal/65">
                    {draft.businessDescription}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-burgundy/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-charcoal/50">
              {editing
                ? "Save your changes to update your marketplace profile."
                : "Click Edit Profile to update your personal details."}
            </p>
            <button
              type="submit"
              disabled={!canSave}
              className={cn(
                "inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-burgundy px-5 text-xs font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-burgundy/40 disabled:shadow-none sm:self-auto",
                focusRing,
              )}
            >
              {saving ? (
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

        {/* Account settings */}
        <section
          aria-labelledby="account-settings-heading"
          className="rounded-2xl border border-burgundy/10 bg-white p-5 shadow-[0_10px_32px_-20px_rgba(112,45,60,0.35)] sm:p-6"
        >
          <h2
            id="account-settings-heading"
            className="text-base font-semibold tracking-tight text-charcoal"
          >
            Account Settings
          </h2>
          <p className="mt-1 text-xs leading-5 text-charcoal/55">
            Review your account status, marketplace role, and regional display preferences.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <InfoCard label="Account Information" icon={ShieldCheck}>
              <InfoRow term="Status">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]",
                    isActive ? "bg-burgundy/10 text-burgundy" : "bg-burgundy/5 text-charcoal/50",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isActive ? "bg-burgundy" : "bg-charcoal/40",
                    )}
                    aria-hidden="true"
                  />
                  {isActive ? "Active" : "Banned"}
                </span>
              </InfoRow>
              <InfoRow term="Member Since">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3 text-charcoal/40" aria-hidden="true" />
                  {formatMemberSince(profile.memberSince)}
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
              <InfoRow term="Current Role">
                <span className="inline-flex rounded-full bg-burgundy/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-burgundy">
                  Seller
                </span>
              </InfoRow>
              <InfoRow term="Seller Access">
                {isApprovedSeller ? "Approved" : "Pending review"}
              </InfoRow>
              {!isApprovedSeller && (
                <Link
                  href="/apply-seller"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-burgundy hover:underline"
                >
                  Apply to Become a Seller
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </Link>
              )}
            </InfoCard>

            <InfoCard label="Account Preferences" icon={Globe}>
              <div>
                <label
                  htmlFor="profile-language"
                  className="mb-1 block text-xs text-charcoal/50"
                >
                  Display Language
                </label>
                <select
                  id="profile-language"
                  value={draft.language}
                  disabled={!editing}
                  onChange={(event) =>
                    setField("language", event.target.value as ProfileDraft["language"])
                  }
                  className={cn(fieldClass(!editing), "h-9 pr-2 text-xs")}
                >
                  <option value="en">English</option>
                  <option value="bn">বাংলা</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="profile-currency"
                  className="mb-1 block text-xs text-charcoal/50"
                >
                  Currency
                </label>
                <select
                  id="profile-currency"
                  value={draft.currency}
                  disabled={!editing}
                  onChange={(event) =>
                    setField("currency", event.target.value as ProfileDraft["currency"])
                  }
                  className={cn(fieldClass(!editing), "h-9 pr-2 text-xs")}
                >
                  <option value="BDT">BDT ৳</option>
                  <option value="USD">USD $</option>
                </select>
              </div>
              <p className="flex items-center gap-1 text-[10px] text-charcoal/45">
                <Wallet className="size-3 shrink-0" aria-hidden="true" />
                Saved with your profile changes
              </p>
            </InfoCard>
          </div>
        </section>
      </form>
    </div>
  )
}
