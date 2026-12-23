"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { DASHBOARD_HOME } from "@/lib/navigation"

/**
 * Client-side role guard for the dashboard route group.
 *
 * Authentication is already verified server-side by `app/(dashboard)/layout.tsx`
 * (BetterAuth session cookie exchanged for a backend JWT; unauthenticated
 * visitors are redirected to `/signin` before any dashboard HTML is rendered).
 * This guard layers the existing role-based authorization on top: each role may
 * only open its own dashboard section, pending/rejected seller applicants are
 * fenced to their application status page, and cross-role access is sent to the
 * dedicated 403 page. It is a UX layer only — the backend remains the
 * authoritative RBAC boundary for every protected API call.
 */
export function DashboardAccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, hydrated } = useAuth()

  const role = user?.role ?? null
  const sellerStatus = user?.sellerStatus ?? null
  const home = role ? DASHBOARD_HOME[role] : null
  const normalizedPath =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname
  const isDashboardRoot = normalizedPath === "/dashboard"
  // Pending/rejected seller applicants (role `user`, or legacy non-approved
  // `seller` accounts) have no seller dashboard data yet. They get the
  // dedicated application status experience at `/dashboard/seller`; deeper
  // seller routes redirect there instead of showing a generic dashboard error.
  const isSellerApplicant =
    (role === "user" || role === "seller") &&
    (sellerStatus === "pending" || sellerStatus === "rejected")
  const isSellerStatusRoute = normalizedPath === "/dashboard/seller"
  const isSellerSubRoute = normalizedPath.startsWith("/dashboard/seller/")
  // Each role may only open its own dashboard section (admins → /dashboard/admin, etc.).
  const inOwnSection =
    home !== null &&
    (normalizedPath === home || normalizedPath.startsWith(`${home}/`))
  const canAccessSection =
    (isDashboardRoot ||
      inOwnSection ||
      (isSellerApplicant && isSellerStatusRoute)) &&
    !(isSellerApplicant && isSellerSubRoute)

  React.useEffect(() => {
    if (!hydrated) return

    if (!role) {
      router.replace("/signin")
      return
    }

    // Keep account switching role-safe: a pending/rejected applicant's other
    // seller sub-routes always resolve to the status page.
    if (isSellerApplicant && isSellerSubRoute) {
      router.replace("/dashboard/seller")
      return
    }

    // `/dashboard` is the neutral role-resolver route. Every other path outside
    // the user's own section is a real cross-role access attempt: send them to
    // the dedicated 403 page. Backend RBAC still rejects every cross-role API call.
    if (
      !isDashboardRoot &&
      !inOwnSection &&
      !(isSellerApplicant && isSellerStatusRoute)
    ) {
      router.replace("/unauthorized")
    }
  }, [hydrated, role, isDashboardRoot, inOwnSection, isSellerApplicant, isSellerStatusRoute, isSellerSubRoute, router])

  if (!hydrated || !user || !canAccessSection) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-svh w-full items-center justify-center bg-warm-ivory"
      >
        <span className="text-sm text-charcoal/55">
          {hydrated && user && !canAccessSection
            ? "Checking your access…"
            : "Loading your dashboard…"}
        </span>
      </div>
    )
  }

  return <>{children}</>
}
