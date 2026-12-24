"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { SellerVerificationDocumentPanel } from "@/components/dashboard/seller-verification-document"
import {
  SellerApplicationApiError,
  fetchMySellerApplication,
  submitMySellerApplication,
  type SellerApplicationData,
  type SellerApplicationOwn,
} from "@/lib/api/seller-application"
import {
  EMPTY_SELLER_APPLICATION_FORM,
  SELLER_APPLICATION_CITIES,
  formatSellerApplicationDate,
  sellerApplicationDataFromApplication,
  trimSellerApplicationData,
  validateSellerApplicationForm,
  type SellerApplicationFormErrors,
} from "@/lib/seller-application-form"
import { cn } from "@/lib/utils"

const steps = [
  "Application Form",
  "Submitted",
  "Pending Review",
  "Approved",
  "Rejected",
] as const

const fieldOrder: Array<keyof SellerApplicationData> = [
  "businessName",
  "businessDescription",
  "phone",
  "city",
  "introduction",
  "motivation",
]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function fieldClass(invalid: boolean) {
  return cn(
    "block w-full rounded border bg-white px-4 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/40 focus:border-burgundy focus:ring-2 focus:ring-burgundy/10",
    invalid ? "border-burgundy" : "border-charcoal/15 hover:border-charcoal/25"
  )
}

function LoadingCard({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-charcoal/60">
      <RefreshCw className="size-4 animate-spin text-burgundy" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}

export function SellerApplicationForm() {
  const router = useRouter()
  const { user, hydrated, refreshProfile } = useAuth()
  const [values, setValues] = React.useState<SellerApplicationData>(
    EMPTY_SELLER_APPLICATION_FORM,
  )
  const [errors, setErrors] = React.useState<SellerApplicationFormErrors>({})
  const [application, setApplication] = React.useState<SellerApplicationOwn | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [reapplying, setReapplying] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [justSubmitted, setJustSubmitted] = React.useState(false)
  const [reloadNonce, setReloadNonce] = React.useState(0)
  const successHeadingRef = React.useRef<HTMLHeadingElement>(null)

  const isApprovedSeller =
    user?.role === "seller" &&
    (user.sellerStatus === "approved" || !user.sellerStatus)

  // Require authentication and load the real application owned by this user.
  // Unauthenticated visitors are sent to sign in and returned to /apply-seller.
  React.useEffect(() => {
    if (!hydrated) return
    if (!user) {
      router.replace("/signin?next=/apply-seller")
      return
    }
    if (user.role === "admin" || isApprovedSeller) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    fetchMySellerApplication()
      .then(async (app) => {
        if (!active) return
        setLoadError(null)
        setApplication(app)
        if (app?.status === "approved" && user.role !== "seller") {
          await refreshProfile()
        }
        if (app?.status === "rejected" || app?.status === "approved") {
          // Rejected users reapply from their last answers. An approved
          // application whose profile is no longer an approved seller was
          // revoked (admin demotion), so prefill the fresh application too.
          setValues(sellerApplicationDataFromApplication(app))
        } else if (app) {
          setReapplying(false)
        }
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof SellerApplicationApiError && err.status === 401) {
          router.replace("/signin?next=/apply-seller")
          return
        }
        setLoadError(
          err instanceof Error ? err.message : "Unable to load your seller application.",
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, user?.id, user?.role, user?.sellerStatus, refreshProfile, router, reloadNonce])

  React.useEffect(() => {
    if (justSubmitted && application?.status === "pending") {
      successHeadingRef.current?.focus()
    }
  }, [justSubmitted, application?.status])

  const activeStep = reapplying
    ? 0
    : application?.status === "pending"
      ? 2
      : isApprovedSeller
        ? 3
        : application?.status === "rejected"
          ? 4
          : 0

  const firstName = (user?.name ?? "").trim().split(/\s+/)[0] || "there"

  function setField(field: keyof SellerApplicationData, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }))
    }
    if (submitError) setSubmitError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors = validateSellerApplicationForm(values)
    setErrors(nextErrors)
    setSubmitError(null)

    const firstInvalid = fieldOrder.find((field) => nextErrors[field])
    if (firstInvalid) {
      document.getElementById(`seller-${firstInvalid}`)?.focus()
      return
    }

    setSubmitting(true)
    try {
      const created = await submitMySellerApplication(trimSellerApplicationData(values))
      setApplication(created)
      setReapplying(false)
      setJustSubmitted(true)
      await refreshProfile()
    } catch (err) {
      if (err instanceof SellerApplicationApiError && err.status === 401) {
        router.replace("/signin?next=/apply-seller")
        return
      }
      setSubmitError(
        err instanceof Error ? err.message : "Could not submit your seller application.",
      )
      if (err instanceof SellerApplicationApiError && err.status === 409) {
        // Duplicate pending/approved applications: reload the authoritative status.
        try {
          const current = await fetchMySellerApplication()
          setApplication(current)
        } catch {
          // Keep the backend error visible; the user can retry.
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  function startReapply() {
    if (application) {
      setValues(sellerApplicationDataFromApplication(application))
    }
    setErrors({})
    setSubmitError(null)
    setReapplying(true)
    requestAnimationFrame(() => document.getElementById("seller-businessName")?.focus())
  }

  const cityOptions = Array.from(
    new Set([...SELLER_APPLICATION_CITIES, ...(values.city ? [values.city] : [])]),
  )

  return (
    <div>
      {/* Application progress */}
      <ol aria-label="Application progress" className="flex flex-wrap gap-3">
        {steps.map((step, index) => {
          const isActive = index === activeStep
          const isCompleted = index < activeStep
          return (
            <li
              key={step}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs leading-4",
                isActive && "bg-burgundy font-semibold text-white",
                isCompleted && "bg-white font-medium text-burgundy",
                !isActive && !isCompleted && "bg-white font-medium text-charcoal/70"
              )}
            >
              {isCompleted && <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />}
              {step}
            </li>
          )
        })}
      </ol>

      {/* Form / status card */}
      <section
        aria-labelledby="seller-form-heading"
        className="mt-6 rounded-2xl bg-white p-6 shadow-[0_10px_32px_-16px_rgba(112,45,60,0.25)] sm:p-7"
      >
        {!hydrated || loading ? (
          <LoadingCard
            message={
              hydrated && !user
                ? "Redirecting you to sign in to continue your seller application…"
                : "Loading your seller application…"
            }
          />
        ) : !user ? null : user.role === "admin" ? (
          <div className="text-center">
            <ShieldAlert className="mx-auto size-10 text-burgundy" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-bold tracking-tight text-charcoal">
              Admin accounts cannot apply as sellers
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-charcoal/65">
              Review incoming seller requests from the Admin Dashboard instead.
            </p>
            <Link
              href="/dashboard/admin/seller-applications"
              className={cn(
                "mt-5 inline-flex h-11 items-center justify-center gap-2 rounded bg-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-burgundy/90",
                focusRing,
              )}
            >
              Go to Seller Applications
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : loadError ? (
          <div className="text-center">
            <AlertCircle className="mx-auto size-9 text-red-600" aria-hidden="true" />
            <h2 id="seller-form-heading" className="mt-3 text-lg font-bold text-charcoal">
              We couldn&apos;t load your application
            </h2>
            <p className="mt-1 text-sm text-charcoal/65">{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadNonce((value) => value + 1)}
              className={cn(
                "mt-4 inline-flex h-10 items-center gap-2 rounded bg-burgundy px-5 text-xs font-semibold text-white hover:bg-burgundy/90",
                focusRing,
              )}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : isApprovedSeller ? (
          <div>
            <span className="flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-5" aria-hidden="true" />
            </span>
            <span className="mt-4 inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Approved
            </span>
            <h2
              id="seller-form-heading"
              className="mt-2 text-xl font-bold tracking-tight text-charcoal"
            >
              Seller access active
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-charcoal/65">
              Your marketplace account is approved for selling on Bechedaw. You can now
              create listings and manage orders from your Seller Dashboard.
            </p>
            <Link
              href="/dashboard/seller"
              className={cn(
                "mt-6 inline-flex h-11 items-center justify-center gap-2 rounded bg-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-burgundy/90",
                focusRing,
              )}
            >
              Open Seller Dashboard
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : application?.status === "pending" ? (
          <div>
            <div className="flex items-start gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-burgundy/10 text-burgundy">
                <Clock3 className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center rounded-full border border-[#F1D4CA] bg-[#FDF1EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
                  Pending Review
                </span>
                <h2
                  id="seller-form-heading"
                  ref={successHeadingRef}
                  tabIndex={-1}
                  className="mt-2 text-xl font-bold tracking-tight text-charcoal outline-none"
                >
                  Application submitted
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-charcoal/65">
                  Thanks, {firstName}. Your application is now pending admin review. Submitted on{" "}
                  <strong className="font-semibold text-charcoal">
                    {formatSellerApplicationDate(application.submittedAt)}
                  </strong>
                  . We&apos;ll notify you in your account once an administrator reviews your
                  application. You can check the live status on this page at any time.
                </p>

                <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[#F3E7E2] bg-warm-ivory/40 p-4 text-xs sm:grid-cols-2">
                  {application.data.businessName && (
                    <div>
                      <dt className="text-charcoal/55">Business Name</dt>
                      <dd className="mt-1 font-semibold text-charcoal">
                        {application.data.businessName}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-charcoal/55">City</dt>
                    <dd className="mt-1 font-semibold text-charcoal">
                      {application.data.city || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-charcoal/55">Phone</dt>
                    <dd className="mt-1 font-semibold text-charcoal">
                      {application.data.phone || "—"}
                    </dd>
                  </div>
                  {application.data.businessDescription && (
                    <div className="sm:col-span-2">
                      <dt className="text-charcoal/55">Business Description</dt>
                      <dd className="mt-1 leading-relaxed text-charcoal">
                        {application.data.businessDescription}
                      </dd>
                    </div>
                  )}
                </dl>

                <SellerVerificationDocumentPanel
                  application={application}
                  onChange={(verificationDocument) =>
                    setApplication((current) =>
                      current ? { ...current, verificationDocument } : current,
                    )
                  }
                />

                <Link
                  href="/dashboard/buyer/become-seller"
                  className={cn(
                    "mt-5 inline-flex h-10 items-center gap-2 rounded border border-burgundy/25 px-4 text-xs font-semibold text-burgundy transition-colors hover:border-burgundy/50 hover:bg-burgundy/5",
                    focusRing,
                  )}
                >
                  Open in Buyer Dashboard
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        ) : application?.status === "rejected" && !reapplying ? (
          <div>
            <div className="flex items-start gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700">
                <XCircle className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
                  Rejected
                </span>
                <h2
                  id="seller-form-heading"
                  className="mt-2 text-xl font-bold tracking-tight text-charcoal"
                >
                  Your previous application was not approved
                </h2>
                <p className="mt-1 text-xs text-charcoal/55">
                  Submitted on {formatSellerApplicationDate(application.submittedAt)} · Reviewed on{" "}
                  {formatSellerApplicationDate(application.reviewedAt)}
                </p>
                {application.data.businessName && (
                  <p className="mt-3 text-sm text-charcoal">
                    <span className="text-charcoal/55">Business Name: </span>
                    <span className="font-semibold">{application.data.businessName}</span>
                  </p>
                )}

                {application.reason && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50/70 p-4 text-xs text-red-900">
                    <p className="font-bold uppercase tracking-wider text-red-700">
                      Admin Feedback
                    </p>
                    <p className="mt-1 leading-relaxed">{application.reason}</p>
                  </div>
                )}

                <SellerVerificationDocumentPanel
                  application={application}
                  onChange={(verificationDocument) =>
                    setApplication((current) =>
                      current ? { ...current, verificationDocument } : current,
                    )
                  }
                />

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={startReapply}
                    className={cn(
                      "inline-flex h-11 items-center justify-center gap-2 rounded bg-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-burgundy/90",
                      focusRing,
                    )}
                  >
                    Update &amp; Reapply
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                  <Link
                    href="/dashboard/buyer/become-seller"
                    className={cn(
                      "inline-flex h-11 items-center justify-center rounded border border-burgundy/25 px-5 text-sm font-semibold text-burgundy transition-colors hover:border-burgundy/50 hover:bg-burgundy/5",
                      focusRing,
                    )}
                  >
                    Open application page
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <h2
              id="seller-form-heading"
              className="text-base font-bold leading-6 tracking-tight text-charcoal"
            >
              Seller Application Details
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-charcoal/55">
              Tell us about your business and what you plan to list on Bechedaw. Our team
              reviews every application manually.
            </p>

            {application?.status === "approved" && !isApprovedSeller && (
              <div className="mt-4 rounded-xl border border-[#F1D4CA] bg-warm-ivory/60 px-4 py-3 text-xs text-burgundy">
                Your seller access was revoked by an administrator. Your previous
                application details are filled in below — update anything you need
                and submit again to request seller access. Submitting resets your
                status to <strong>Pending Review</strong>.
              </div>
            )}

            {reapplying && (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#F1D4CA] bg-warm-ivory/60 px-4 py-3 text-xs text-burgundy">
                <span>
                  Updating your previous application. Submitting resets your status to{" "}
                  <strong>Pending Review</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => setReapplying(false)}
                  className="font-semibold underline hover:no-underline"
                >
                  Cancel
                </button>
              </div>
            )}

            <form
              noValidate
              onSubmit={handleSubmit}
              className="mt-4 border-t border-charcoal/10 pt-5"
            >
              <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2 sm:gap-y-3">
                <FormField label="Full Name" htmlFor="seller-fullName">
                  <input
                    id="seller-fullName"
                    name="fullName"
                    type="text"
                    value={user.name}
                    readOnly
                    disabled
                    aria-readonly="true"
                    className={cn(fieldClass(false), "h-11 cursor-not-allowed bg-warm-ivory/50 text-charcoal/65")}
                  />
                </FormField>

                <FormField label="Email Address" htmlFor="seller-email">
                  <input
                    id="seller-email"
                    name="email"
                    type="email"
                    value={user.email}
                    readOnly
                    disabled
                    aria-readonly="true"
                    className={cn(fieldClass(false), "h-11 cursor-not-allowed bg-warm-ivory/50 text-charcoal/65")}
                  />
                </FormField>

                <FormField
                  label="Business Name"
                  htmlFor="seller-businessName"
                  error={errors.businessName}
                  className="sm:col-span-2"
                >
                  <input
                    id="seller-businessName"
                    name="businessName"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g., Crafty Corner BD"
                    value={values.businessName}
                    onChange={(event) => setField("businessName", event.target.value)}
                    aria-invalid={errors.businessName ? true : undefined}
                    aria-describedby={errors.businessName ? "seller-businessName-error" : undefined}
                    className={cn(fieldClass(Boolean(errors.businessName)), "h-11")}
                  />
                </FormField>

                <FormField
                  label="Business Description"
                  htmlFor="seller-businessDescription"
                  error={errors.businessDescription}
                  className="sm:col-span-2"
                >
                  <textarea
                    id="seller-businessDescription"
                    name="businessDescription"
                    required
                    rows={3}
                    maxLength={1000}
                    placeholder="Describe the products you plan to sell, their condition, and sourcing (20–1000 characters)..."
                    value={values.businessDescription}
                    onChange={(event) => setField("businessDescription", event.target.value)}
                    aria-invalid={errors.businessDescription ? true : undefined}
                    aria-describedby={
                      errors.businessDescription ? "seller-businessDescription-error" : undefined
                    }
                    className={cn(
                      fieldClass(Boolean(errors.businessDescription)),
                      "min-h-24 resize-y py-3 leading-6"
                    )}
                  />
                </FormField>

                <FormField label="Phone Number" htmlFor="seller-phone" error={errors.phone}>
                  <input
                    id="seller-phone"
                    name="phone"
                    type="tel"
                    required
                    maxLength={24}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+880 1712-345678"
                    value={values.phone}
                    onChange={(event) => setField("phone", event.target.value)}
                    aria-invalid={errors.phone ? true : undefined}
                    aria-describedby={errors.phone ? "seller-phone-error" : undefined}
                    className={cn(fieldClass(Boolean(errors.phone)), "h-11")}
                  />
                </FormField>

                <FormField label="City / Location" htmlFor="seller-city" error={errors.city}>
                  <div className="relative">
                    <select
                      id="seller-city"
                      name="city"
                      required
                      value={values.city}
                      onChange={(event) => setField("city", event.target.value)}
                      aria-invalid={errors.city ? true : undefined}
                      aria-describedby={errors.city ? "seller-city-error" : undefined}
                      className={cn(fieldClass(Boolean(errors.city)), "h-11 appearance-none pr-10")}
                    >
                      <option value="" disabled>
                        Select your city
                      </option>
                      {cityOptions.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-charcoal/50"
                      aria-hidden="true"
                    />
                  </div>
                </FormField>

                <FormField
                  label="Short Introduction"
                  htmlFor="seller-introduction"
                  error={errors.introduction}
                  className="sm:col-span-2"
                >
                  <textarea
                    id="seller-introduction"
                    name="introduction"
                    required
                    rows={3}
                    maxLength={1000}
                    placeholder="Tell us a bit about yourself and the types of pre-loved products you plan to sell..."
                    value={values.introduction}
                    onChange={(event) => setField("introduction", event.target.value)}
                    aria-invalid={errors.introduction ? true : undefined}
                    aria-describedby={
                      errors.introduction ? "seller-introduction-error" : undefined
                    }
                    className={cn(
                      fieldClass(Boolean(errors.introduction)),
                      "min-h-24 resize-y py-3 leading-6"
                    )}
                  />
                </FormField>

                <FormField
                  label="Why do you want to become a seller?"
                  htmlFor="seller-motivation"
                  error={errors.motivation}
                  className="sm:col-span-2"
                >
                  <textarea
                    id="seller-motivation"
                    name="motivation"
                    required
                    rows={3}
                    maxLength={1000}
                    placeholder="Share what motivates you to join the Bechedaw seller community..."
                    value={values.motivation}
                    onChange={(event) => setField("motivation", event.target.value)}
                    aria-invalid={errors.motivation ? true : undefined}
                    aria-describedby={errors.motivation ? "seller-motivation-error" : undefined}
                    className={cn(
                      fieldClass(Boolean(errors.motivation)),
                      "min-h-24 resize-y py-3 leading-6"
                    )}
                  />
                </FormField>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-xs font-medium leading-5 text-red-800"
                >
                  {submitError}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-charcoal/50">
                  Your profile name and email ({user.email}) are attached automatically.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className={cn(
                    "inline-flex h-12 items-center justify-center rounded bg-burgundy px-6 text-[15px] font-semibold text-white transition-colors hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-55",
                    focusRing,
                  )}
                >
                  {submitting
                    ? "Submitting..."
                    : reapplying
                      ? "Resubmit Application"
                      : "Submit Application"}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

function FormField({
  label,
  htmlFor,
  error,
  className,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[13px] font-semibold leading-4 text-charcoal"
      >
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-xs font-medium leading-4 text-burgundy">
          {error}
        </p>
      )}
    </div>
  )
}
