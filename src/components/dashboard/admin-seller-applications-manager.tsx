"use client"

import * as React from "react"
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react"
import { toast } from "@/components/ui/toast"
import {
  approveAdminSellerApplication,
  fetchAdminSellerApplications,
  rejectAdminSellerApplication,
  type AdminSellerApplicationItem,
  type AdminSellerApplicationsCounts,
  type SellerApplicationStatus,
} from "@/lib/api/admin"
import {
  adminVerificationDocumentUrl,
  documentTypeLabel,
  formatDocumentSize,
} from "@/lib/api/seller-document"
import { cn } from "@/lib/utils"

import {
  DASHBOARD_DATA_MIN_HEIGHT,
  dashboardPaginationClass,
  DashboardTableSkeleton,
} from "@/components/dashboard/dashboard-layout"

const PAGE_LIMIT = 10

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function formatDate(iso: string | null): string {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

function ApplicationStatusBadge({ status }: { status: SellerApplicationStatus }) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
        <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
        APPROVED
      </span>
    )
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
        REJECTED
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-[#F1D4CA] bg-[#FDF1EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
      PENDING
    </span>
  )
}

const STATUS_TABS: Array<{ label: string; value: SellerApplicationStatus | "" }> = [
  { label: "All", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
]

export function AdminSellerApplicationsManager() {
  const [applications, setApplications] = React.useState<AdminSellerApplicationItem[]>([])
  const [counts, setCounts] = React.useState<AdminSellerApplicationsCounts>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  })
  const [statusFilter, setStatusFilter] = React.useState<SellerApplicationStatus | "">("")
  const [page, setPage] = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)
  const [total, setTotal] = React.useState(0)

  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [activeApp, setActiveApp] = React.useState<AdminSellerApplicationItem | null>(null)
  const [moderationMode, setModerationMode] = React.useState<
    "idle" | "confirm_approve" | "reject_form"
  >("idle")
  const [rejectionReason, setRejectionReason] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)

  const loadApplications = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchAdminSellerApplications({
        status: statusFilter,
        page,
        limit: PAGE_LIMIT,
      })
      setApplications(res.items)
      setCounts(res.meta.counts)
      setTotalPages(Math.max(1, res.meta.totalPages))
      setTotal(res.meta.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load seller applications.")
    } finally {
      setLoading(false)
    }
  }, [statusFilter, page])

  React.useEffect(() => {
    let active = true
    fetchAdminSellerApplications({
      status: statusFilter,
      page,
      limit: PAGE_LIMIT,
    })
      .then((res) => {
        if (!active) return
        setError(null)
        setApplications(res.items)
        setCounts(res.meta.counts)
        setTotalPages(Math.max(1, res.meta.totalPages))
        setTotal(res.meta.total)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : "Failed to load seller applications.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [statusFilter, page])

  function openReview(app: AdminSellerApplicationItem) {
    setActiveApp(app)
    setModerationMode("idle")
    setRejectionReason("")
  }

  async function handleApprove() {
    if (!activeApp || submitting) return
    setSubmitting(true)
    try {
      await approveAdminSellerApplication(activeApp.id)
      toast.add({
        title: "Application approved",
        description: `Approved ${activeApp.applicant?.name ?? "applicant"} as a Bechedaw seller.`,
        type: "success",
      })
      setActiveApp(null)
      setModerationMode("idle")
      await loadApplications()
    } catch (err) {
      toast.add({
        title: "Approval failed",
        description: err instanceof Error ? err.message : "Failed to approve application.",
        type: "error",
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleReject() {
    if (!activeApp || submitting) return
    const trimmed = rejectionReason.trim()
    if (trimmed.length < 3 || trimmed.length > 500) {
      toast.add({
        title: "Invalid reason",
        description: "Rejection reason must be between 3 and 500 characters.",
        type: "error",
      })
      return
    }
    setSubmitting(true)
    try {
      await rejectAdminSellerApplication(activeApp.id, trimmed)
      toast.add({
        title: "Application rejected",
        description: "Seller application rejected.",
        type: "success",
      })
      setActiveApp(null)
      setModerationMode("idle")
      setRejectionReason("")
      await loadApplications()
    } catch (err) {
      toast.add({
        title: "Rejection failed",
        description: err instanceof Error ? err.message : "Failed to reject application.",
        type: "error",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header>
        <h1
          className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
          style={{ fontFamily: "var(--font-admin-heading)" }}
        >
          Seller Applications
        </h1>
        <p className="mt-1 text-sm text-[#8B8585]">
          Review applications and manage access to selling on Bechedaw.
        </p>
      </header>

      {/* KPI Cards */}
      <section aria-label="Seller application counts">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <p className="text-xs font-medium text-[#8B8585]">Total Applications</p>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {counts.total.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <p className="text-xs font-medium text-[#8B8585]">Pending</p>
            <p
              className="mt-2 text-3xl font-bold text-burgundy"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {counts.pending.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <p className="text-xs font-medium text-[#8B8585]">Approved</p>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {counts.approved.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <p className="text-xs font-medium text-[#8B8585]">Rejected</p>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {counts.rejected.toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      {/* Status Filter Pills */}
      <section aria-label="Filter applications by status">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value)
                  setPage(1)
                }}
                className={cn(
                  "h-9 rounded-full px-4 text-xs font-semibold transition-colors",
                  focusRing,
                  active
                    ? "bg-burgundy text-white shadow-sm"
                    : "border border-[#EFE2DC] bg-white text-charcoal/80 hover:bg-warm-ivory hover:text-burgundy",
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* Applications Table / Cards */}
      <section aria-label="Seller applications list" className={DASHBOARD_DATA_MIN_HEIGHT}>
        {loading ? (
          <DashboardTableSkeleton rows={PAGE_LIMIT} />
        ) : error ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-white p-8 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <AlertCircle className="size-8 text-red-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-charcoal">{error}</p>
            <button
              type="button"
              onClick={() => void loadApplications()}
              className={cn(
                "mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                focusRing,
              )}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : applications.length === 0 ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-[#EFE2DC] bg-white p-10 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <ShieldCheck className="size-9 text-peach" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-charcoal">
              No seller applications found
            </p>
            <p className="mt-1 text-xs text-[#8B8585]">
              There are no applications matching the selected filter.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#EFE2DC] bg-white shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#F3E7E2] text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    <th className="px-5 py-3.5">Applicant Name</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Location</th>
                    <th className="px-4 py-3.5">Application Date</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE5] text-sm">
                  {applications.map((app) => (
                    <tr key={app.id} className="transition-colors hover:bg-warm-ivory/35">
                      <td className="px-5 py-3.5 font-semibold text-charcoal">
                        {app.applicant?.name ?? "Unknown Applicant"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                        {app.applicant?.email ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        {app.data.city || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                        {formatDate(app.submittedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <ApplicationStatusBadge status={app.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openReview(app)}
                          className={cn(
                            "inline-flex h-8 items-center rounded-lg border border-[#E8DCD7] bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory",
                            focusRing,
                          )}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-[#F5EAE5] md:hidden">
              {applications.map((app) => (
                <div key={app.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-charcoal">
                        {app.applicant?.name ?? "Unknown Applicant"}
                      </p>
                      <p className="truncate text-xs text-[#8B8585]">
                        {app.applicant?.email ?? "—"}
                      </p>
                    </div>
                    <ApplicationStatusBadge status={app.status} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8B8585]">
                    <span>
                      {app.data.city} · {formatDate(app.submittedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openReview(app)}
                      className={cn(
                        "inline-flex h-8 items-center rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal",
                        focusRing,
                      )}
                    >
                      Review
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className={cn(dashboardPaginationClass)}>
              <span>
                Showing page <strong className="text-charcoal">{page}</strong> of{" "}
                <strong className="text-charcoal">{totalPages}</strong> ({total} matching)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal disabled:opacity-45",
                    focusRing,
                  )}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal disabled:opacity-45",
                    focusRing,
                  )}
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Review Modal */}
      {activeApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="app-review-title"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2
                    id="app-review-title"
                    className="text-lg font-bold text-charcoal"
                    style={{ fontFamily: "var(--font-admin-heading)" }}
                  >
                    {activeApp.applicant?.name ?? "Seller Application"}
                  </h2>
                  <ApplicationStatusBadge status={activeApp.status} />
                </div>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  {activeApp.applicant?.email ?? "—"} · Submitted{" "}
                  {formatDate(activeApp.submittedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveApp(null)}
                aria-label="Close application review"
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[#F3E7E2] bg-warm-ivory/40 p-4 text-xs sm:grid-cols-2">
              {activeApp.data.businessName && (
                <div className="sm:col-span-2">
                  <dt className="text-[#8B8585]">Business Name</dt>
                  <dd className="mt-1 font-semibold text-charcoal">
                    {activeApp.data.businessName}
                  </dd>
                </div>
              )}
              {activeApp.data.businessDescription && (
                <div className="sm:col-span-2">
                  <dt className="text-[#8B8585]">Business Description</dt>
                  <dd className="mt-1 whitespace-pre-line leading-relaxed text-charcoal">
                    {activeApp.data.businessDescription}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[#8B8585]">Phone Number</dt>
                <dd className="mt-1 font-semibold text-charcoal">{activeApp.data.phone}</dd>
              </div>
              <div>
                <dt className="text-[#8B8585]">City / Location</dt>
                <dd className="mt-1 font-semibold text-charcoal">{activeApp.data.city}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[#8B8585]">Introduction</dt>
                <dd className="mt-1 whitespace-pre-line leading-relaxed text-charcoal">
                  {activeApp.data.introduction}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[#8B8585]">Motivation to Sell</dt>
                <dd className="mt-1 whitespace-pre-line leading-relaxed text-charcoal">
                  {activeApp.data.motivation}
                </dd>
              </div>
              {activeApp.reviewedAt && (
                <div className="sm:col-span-2">
                  <dt className="text-[#8B8585]">Reviewed On</dt>
                  <dd className="mt-1 font-medium text-charcoal">
                    {formatDate(activeApp.reviewedAt)}
                  </dd>
                </div>
              )}
              {activeApp.reason && (
                <div className="sm:col-span-2">
                  <dt className="text-red-700">Rejection Reason</dt>
                  <dd className="mt-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
                    {activeApp.reason}
                  </dd>
                </div>
              )}
            </dl>

            {/* Private verification document (admin-only download) */}
            <div className="mt-3 rounded-xl border border-[#F3E7E2] bg-white p-3.5 text-xs">
              {activeApp.verificationDocument ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-charcoal">Verification Document (NID)</p>
                    <p className="mt-0.5 text-[#8B8585]">
                      {documentTypeLabel(activeApp.verificationDocument.contentType)} ·{" "}
                      {formatDocumentSize(activeApp.verificationDocument.sizeBytes)} · Uploaded{" "}
                      {formatDate(activeApp.verificationDocument.uploadedAt)}
                    </p>
                  </div>
                  <a
                    href={adminVerificationDocumentUrl(activeApp.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "inline-flex h-8 items-center rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal hover:border-burgundy/30 hover:bg-warm-ivory",
                      focusRing,
                    )}
                  >
                    Download document
                  </a>
                </div>
              ) : (
                <p className="text-[#8B8585]">
                  No verification document was uploaded with this application.
                </p>
              )}
            </div>

            {/* Moderation Actions for Pending Applications */}
            {activeApp.status === "pending" && moderationMode === "idle" && (
              <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveApp(null)}
                  className={cn(
                    "h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory",
                    focusRing,
                  )}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => setModerationMode("reject_form")}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100",
                    focusRing,
                  )}
                >
                  <XCircle className="size-3.5" aria-hidden="true" />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => setModerationMode("confirm_approve")}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                    focusRing,
                  )}
                >
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  Approve Seller
                </button>
              </div>
            )}

            {activeApp.status === "pending" && moderationMode === "confirm_approve" && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="text-xs font-semibold text-emerald-900">
                  Confirm Approval
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  Approving this application will promote {activeApp.applicant?.name ?? "this user"} to marketplace role <strong>seller</strong> and set their seller status to <strong>approved</strong>.
                </p>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setModerationMode("idle")}
                    className={cn(
                      "h-8 rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal",
                      focusRing,
                    )}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleApprove()}
                    className={cn(
                      "h-8 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:opacity-50",
                      focusRing,
                    )}
                  >
                    {submitting ? "Approving..." : "Confirm Approve"}
                  </button>
                </div>
              </div>
            )}

            {activeApp.status === "pending" && moderationMode === "reject_form" && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50/60 p-4">
                <label
                  htmlFor="app-rejection-reason"
                  className="block text-xs font-semibold text-red-900"
                >
                  Rejection Reason (3–500 characters)
                </label>
                <textarea
                  id="app-rejection-reason"
                  rows={3}
                  maxLength={500}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why this seller application cannot be approved..."
                  className={cn(
                    "mt-2 w-full rounded-lg border border-red-200 bg-white p-2.5 text-xs text-charcoal placeholder:text-[#8B8585]",
                    focusRing,
                  )}
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#8B8585]">
                  <span>The applicant can reapply later with updated details.</span>
                  <span>{rejectionReason.trim().length}/500</span>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setModerationMode("idle")}
                    className={cn(
                      "h-8 rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal",
                      focusRing,
                    )}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting || rejectionReason.trim().length < 3}
                    onClick={() => void handleReject()}
                    className={cn(
                      "h-8 rounded-lg bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50",
                      focusRing,
                    )}
                  >
                    {submitting ? "Rejecting..." : "Confirm Reject"}
                  </button>
                </div>
              </div>
            )}

            {activeApp.status !== "pending" && (
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveApp(null)}
                  className={cn(
                    "h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory",
                    focusRing,
                  )}
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
