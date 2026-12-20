"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
  Store,
  Users,
  XCircle,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { toast } from "@/components/ui/toast"
import {
  SellerApplicationApiError,
  fetchMySellerApplication,
  submitMySellerApplication,
  type SellerApplicationData,
  type SellerApplicationOwn,
} from "@/lib/api/seller-application"
import { cn } from "@/lib/utils"
import { DashboardFormSkeleton } from "@/components/dashboard/dashboard-layout"

const CITIES = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
] as const

const BENEFITS = [
  {
    icon: PackageCheck,
    title: "Create and manage product listings",
    description: "Publish pre-loved or handcrafted products for moderation and listing.",
  },
  {
    icon: Users,
    title: "Reach potential buyers",
    description: "Connect with verified shoppers across Bangladesh on Bechedaw.",
  },
  {
    icon: Store,
    title: "Manage orders from the seller dashboard",
    description: "Track incoming orders and mark paid purchases as delivered.",
  },
] as const

type FormErrors = Partial<Record<keyof SellerApplicationData, string>>

const EMPTY_FORM: SellerApplicationData = {
  businessName: "",
  businessDescription: "",
  phone: "",
  city: "",
  introduction: "",
  motivation: "",
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function formatDate(iso: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

function validateForm(values: SellerApplicationData): FormErrors {
  const errors: FormErrors = {}
  const businessName = values.businessName.trim()
  const businessDescription = values.businessDescription.trim()
  const phone = values.phone.trim()
  const phoneDigits = phone.replace(/\D/g, "")
  const city = values.city.trim()
  const introduction = values.introduction.trim()
  const motivation = values.motivation.trim()

  if (businessName.length < 2 || businessName.length > 100) {
    errors.businessName = "Business name must be between 2 and 100 characters."
  }
  if (businessDescription.length < 20 || businessDescription.length > 1000) {
    errors.businessDescription =
      "Business description must be between 20 and 1000 characters."
  }
  if (!phone || !/^\+?[0-9\s\-()]+$/.test(phone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = "Enter a valid phone number (10–15 digits)."
  } else if (phone.length > 24) {
    errors.phone = "Phone number must be 24 characters or fewer."
  }
  if (city.length < 2 || city.length > 60) {
    errors.city = "Please select or enter your city (2–60 characters)."
  }
  if (introduction.length < 10 || introduction.length > 1000) {
    errors.introduction = "Introduction must be between 10 and 1000 characters."
  }
  if (motivation.length < 10 || motivation.length > 1000) {
    errors.motivation = "Motivation must be between 10 and 1000 characters."
  }

  return errors
}

function inputClass(invalid: boolean): string {
  return cn(
    "block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-[#8B8585] transition-colors",
    focusRing,
    invalid ? "border-red-400" : "border-[#E8DCD7] hover:border-burgundy/40",
  )
}

export function BuyerBecomeSeller() {
  const router = useRouter()
  const { user, hydrated, refreshProfile } = useAuth()
  const authLoading = !hydrated

  const [application, setApplication] = React.useState<SellerApplicationOwn | null>(null)
  const [loadingApp, setLoadingApp] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  const [reapplying, setReapplying] = React.useState(false)
  const [values, setValues] = React.useState<SellerApplicationData>(EMPTY_FORM)
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [submitting, setSubmitting] = React.useState(false)

  const loadApplication = React.useCallback(async () => {
    setLoadingApp(true)
    setLoadError(null)
    try {
      const app = await fetchMySellerApplication()
      setApplication(app)
      if (app?.status === "approved" && user?.role !== "seller") {
        await refreshProfile()
      }
      if (app?.status === "rejected") {
        setValues({
          businessName: app.data.businessName ?? "",
          businessDescription: app.data.businessDescription ?? "",
          phone: app.data.phone ?? "",
          city: app.data.city ?? "",
          introduction: app.data.introduction ?? "",
          motivation: app.data.motivation ?? "",
        })
      }
    } catch (err) {
      if (err instanceof SellerApplicationApiError && err.status === 401) {
        router.replace("/signin?next=/dashboard/buyer/become-seller")
        return
      }
      setLoadError(
        err instanceof Error ? err.message : "Unable to load your seller application.",
      )
    } finally {
      setLoadingApp(false)
    }
  }, [refreshProfile, router, user])

  React.useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace("/signin?next=/dashboard/buyer/become-seller")
      return
    }
    if (user.role !== "user") {
      return
    }
    let active = true
    fetchMySellerApplication()
      .then(async (app) => {
        if (!active) return
        setLoadError(null)
        setApplication(app)
        if (app?.status === "approved") {
          await refreshProfile()
        }
        if (app?.status === "rejected") {
          setValues({
            businessName: app.data.businessName ?? "",
            businessDescription: app.data.businessDescription ?? "",
            phone: app.data.phone ?? "",
            city: app.data.city ?? "",
            introduction: app.data.introduction ?? "",
            motivation: app.data.motivation ?? "",
          })
        }
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof SellerApplicationApiError && err.status === 401) {
          router.replace("/signin?next=/dashboard/buyer/become-seller")
          return
        }
        setLoadError(
          err instanceof Error ? err.message : "Unable to load your seller application.",
        )
      })
      .finally(() => {
        if (active) setLoadingApp(false)
      })
    return () => {
      active = false
    }
  }, [authLoading, refreshProfile, router, user])

  function setField(field: keyof SellerApplicationData, val: string) {
    setValues((prev) => ({ ...prev, [field]: val }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return

    const nextErrors = validateForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      toast.add({
        title: "Check your form",
        description: "Please fix the highlighted fields before submitting.",
        type: "error",
      })
      return
    }

    setSubmitting(true)
    try {
      const created = await submitMySellerApplication({
        businessName: values.businessName.trim(),
        businessDescription: values.businessDescription.trim(),
        phone: values.phone.trim(),
        city: values.city.trim(),
        introduction: values.introduction.trim(),
        motivation: values.motivation.trim(),
      })
      setApplication(created)
      setReapplying(false)
      await refreshProfile()
      toast.add({
        title: "Application submitted",
        description: "Your seller application is now pending admin review.",
        type: "success",
      })
    } catch (err) {
      if (err instanceof SellerApplicationApiError && err.status === 401) {
        router.replace("/signin?next=/dashboard/buyer/become-seller")
        return
      }
      toast.add({
        title: "Submission failed",
        description:
          err instanceof Error ? err.message : "Could not submit your seller application.",
        type: "error",
      })
      if (err instanceof SellerApplicationApiError && err.status === 409) {
        await loadApplication()
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading || (user?.role === "user" && loadingApp)) {
    return (
      <DashboardFormSkeleton minHeight="min-h-[420px] sm:min-h-[520px]" />
    )
  }

  if (user?.role === "admin") {
    return (
      <div className="rounded-2xl border border-[#EFE2DC] bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto size-10 text-burgundy" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-bold text-charcoal">
          Admin Accounts Cannot Apply as Buyers
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#8B8585]">
          You are signed in as an administrator. Review incoming seller requests from the Admin Dashboard.
        </p>
        <Link
          href="/dashboard/admin/seller-applications"
          className={cn(
            "mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-burgundy px-5 text-xs font-semibold text-white hover:bg-burgundy/90",
            focusRing,
          )}
        >
          Go to Seller Applications
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    )
  }

  if (user?.role === "seller" || application?.status === "approved") {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]">
            Become a Seller
          </h1>
          <p className="mt-1 text-sm text-[#8B8585]">
            Your marketplace account is approved for selling on Bechedaw.
          </p>
        </header>

        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="size-6" aria-hidden="true" />
              </span>
              <div>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Approved
                </span>
                <h2 className="mt-1.5 text-lg font-bold text-charcoal">
                  Seller Access Active
                </h2>
                <p className="mt-1 text-sm text-[#8B8585]">
                  You can now create product listings, reach buyers, and manage orders from your Seller Dashboard.
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/seller"
              className={cn(
                "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-burgundy px-5 text-xs font-semibold text-white hover:bg-burgundy/90",
                focusRing,
              )}
            >
              Open Seller Dashboard
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
        <AlertCircle className="mx-auto size-9 text-red-600" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-charcoal">{loadError}</p>
        <button
          type="button"
          onClick={() => void loadApplication()}
          className={cn(
            "mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
            focusRing,
          )}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Retry
        </button>
      </div>
    )
  }

  const showForm = !application || (application.status === "rejected" && reapplying)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]">
          Become a Seller
        </h1>
        <p className="mt-1 text-sm text-[#8B8585]">
          Apply to start selling on Bechedaw. Our team reviews every seller application before granting listing access.
        </p>
      </header>

      {/* Pending Status Card */}
      {application?.status === "pending" && (
        <section
          aria-label="Pending seller application"
          className="rounded-2xl border border-[#F1D4CA] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-warm-ivory text-burgundy">
              <Clock3 className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center rounded-full border border-[#F1D4CA] bg-[#FDF1EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
                Pending Review
              </span>
              <h2 className="mt-2 text-lg font-bold text-charcoal">
                Your application is awaiting admin review
              </h2>
              <p className="mt-1 text-sm text-[#8B8585]">
                Submitted on <strong className="text-charcoal">{formatDate(application.submittedAt)}</strong>. You will see the updated decision right here once an administrator reviews your application.
              </p>

              <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[#F3E7E2] bg-warm-ivory/40 p-4 text-xs sm:grid-cols-2">
                {application.data.businessName && (
                  <div>
                    <dt className="text-[#8B8585]">Business Name</dt>
                    <dd className="mt-1 font-semibold text-charcoal">
                      {application.data.businessName}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-[#8B8585]">City</dt>
                  <dd className="mt-1 font-semibold text-charcoal">{application.data.city}</dd>
                </div>
                <div>
                  <dt className="text-[#8B8585]">Phone</dt>
                  <dd className="mt-1 font-semibold text-charcoal">{application.data.phone}</dd>
                </div>
                {application.data.businessDescription && (
                  <div className="sm:col-span-2">
                    <dt className="text-[#8B8585]">Business Description</dt>
                    <dd className="mt-1 leading-relaxed text-charcoal">
                      {application.data.businessDescription}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </section>
      )}

      {/* Rejected Status Card */}
      {application?.status === "rejected" && !reapplying && (
        <section
          aria-label="Rejected seller application"
          className="rounded-2xl border border-red-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700">
              <XCircle className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
                Rejected
              </span>
              <h2 className="mt-2 text-lg font-bold text-charcoal">
                Your previous application was not approved
              </h2>
              <p className="mt-1 text-xs text-[#8B8585]">
                Reviewed on {formatDate(application.reviewedAt)}
              </p>

              {application.reason && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50/70 p-4 text-xs text-red-900">
                  <p className="font-bold uppercase tracking-wider text-red-700">
                    Admin Feedback
                  </p>
                  <p className="mt-1 leading-relaxed">{application.reason}</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setReapplying(true)}
                className={cn(
                  "mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-burgundy px-5 text-xs font-semibold text-white hover:bg-burgundy/90",
                  focusRing,
                )}
              >
                Update &amp; Reapply
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Application Form + Benefits */}
      {showForm && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            noValidate
            className="space-y-6 rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-xs lg:col-span-8"
          >
            {reapplying && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#F1D4CA] bg-warm-ivory/60 px-4 py-3 text-xs text-burgundy">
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

            {/* Section 1: Business Information */}
            <fieldset className="space-y-4">
              <legend className="text-base font-bold text-charcoal">
                Business Information
              </legend>
              <div>
                <label
                  htmlFor="bs-businessName"
                  className="block text-xs font-semibold text-charcoal"
                >
                  Business Name <span className="text-burgundy">*</span>
                </label>
                <input
                  id="bs-businessName"
                  type="text"
                  maxLength={100}
                  value={values.businessName}
                  onChange={(e) => setField("businessName", e.target.value)}
                  placeholder="e.g., Crafty Corner BD"
                  aria-invalid={Boolean(errors.businessName)}
                  className={cn("mt-1.5", inputClass(Boolean(errors.businessName)))}
                />
                {errors.businessName && (
                  <p className="mt-1 text-xs text-red-600">{errors.businessName}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bs-businessDescription"
                    className="block text-xs font-semibold text-charcoal"
                  >
                    Business Description <span className="text-burgundy">*</span>
                  </label>
                  <span className="text-[11px] text-[#8B8585]">
                    {values.businessDescription.trim().length}/1000
                  </span>
                </div>
                <textarea
                  id="bs-businessDescription"
                  rows={3}
                  maxLength={1000}
                  value={values.businessDescription}
                  onChange={(e) => setField("businessDescription", e.target.value)}
                  placeholder="Describe the products you plan to sell, their condition, and sourcing (20–1000 characters)..."
                  aria-invalid={Boolean(errors.businessDescription)}
                  className={cn("mt-1.5", inputClass(Boolean(errors.businessDescription)))}
                />
                {errors.businessDescription && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.businessDescription}
                  </p>
                )}
              </div>
            </fieldset>

            {/* Section 2: Contact Information */}
            <fieldset className="space-y-4 border-t border-[#F3E7E2] pt-5">
              <legend className="text-base font-bold text-charcoal">
                Contact Information
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="bs-phone"
                    className="block text-xs font-semibold text-charcoal"
                  >
                    Phone Number <span className="text-burgundy">*</span>
                  </label>
                  <input
                    id="bs-phone"
                    type="tel"
                    maxLength={24}
                    value={values.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    placeholder="+880 1712-345678"
                    aria-invalid={Boolean(errors.phone)}
                    className={cn("mt-1.5", inputClass(Boolean(errors.phone)))}
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="bs-city"
                    className="block text-xs font-semibold text-charcoal"
                  >
                    City <span className="text-burgundy">*</span>
                  </label>
                  <select
                    id="bs-city"
                    value={values.city}
                    onChange={(e) => setField("city", e.target.value)}
                    aria-invalid={Boolean(errors.city)}
                    className={cn("mt-1.5", inputClass(Boolean(errors.city)))}
                  >
                    <option value="">Select your city</option>
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  {errors.city && (
                    <p className="mt-1 text-xs text-red-600">{errors.city}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Section 3: About You */}
            <fieldset className="space-y-4 border-t border-[#F3E7E2] pt-5">
              <legend className="text-base font-bold text-charcoal">About You</legend>
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bs-introduction"
                    className="block text-xs font-semibold text-charcoal"
                  >
                    Introduction <span className="text-burgundy">*</span>
                  </label>
                  <span className="text-[11px] text-[#8B8585]">
                    {values.introduction.trim().length}/1000
                  </span>
                </div>
                <textarea
                  id="bs-introduction"
                  rows={3}
                  maxLength={1000}
                  value={values.introduction}
                  onChange={(e) => setField("introduction", e.target.value)}
                  placeholder="Tell our review team a bit about yourself (10–1000 characters)..."
                  aria-invalid={Boolean(errors.introduction)}
                  className={cn("mt-1.5", inputClass(Boolean(errors.introduction)))}
                />
                {errors.introduction && (
                  <p className="mt-1 text-xs text-red-600">{errors.introduction}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bs-motivation"
                    className="block text-xs font-semibold text-charcoal"
                  >
                    Motivation <span className="text-burgundy">*</span>
                  </label>
                  <span className="text-[11px] text-[#8B8585]">
                    {values.motivation.trim().length}/1000
                  </span>
                </div>
                <textarea
                  id="bs-motivation"
                  rows={3}
                  maxLength={1000}
                  value={values.motivation}
                  onChange={(e) => setField("motivation", e.target.value)}
                  placeholder="Why do you want to become a seller on Bechedaw? (10–1000 characters)..."
                  aria-invalid={Boolean(errors.motivation)}
                  className={cn("mt-1.5", inputClass(Boolean(errors.motivation)))}
                />
                {errors.motivation && (
                  <p className="mt-1 text-xs text-red-600">{errors.motivation}</p>
                )}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F3E7E2] pt-5">
              <p className="text-xs text-[#8B8585]">
                Your profile name and email ({user?.email ?? "account"}) are attached automatically.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className={cn(
                  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-burgundy px-6 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-55",
                  focusRing,
                )}
              >
                {submitting ? "Submitting..." : "Submit Application"}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </form>

          {/* Benefits Sidebar */}
          <aside className="space-y-4 rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-xs lg:col-span-4">
            <h2 className="text-base font-bold text-charcoal">
              What You Get as a Seller
            </h2>
            <ul className="space-y-4">
              {BENEFITS.map((benefit) => {
                const Icon = benefit.icon
                return (
                  <li key={benefit.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-warm-ivory text-burgundy">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-charcoal">
                        {benefit.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#8B8585]">
                        {benefit.description}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="rounded-xl bg-warm-ivory/70 p-3.5 text-xs text-charcoal/80">
              <strong className="text-burgundy">Review Process:</strong> Administrators review each application manually. You can check your live decision on this page at any time.
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
