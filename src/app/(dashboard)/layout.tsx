import { redirect } from "next/navigation"
import { backendRequest } from "@/lib/api/server"
import type { BuyerMarketplaceProfile } from "@/lib/api/buyer"
import { DashboardAccessGuard } from "@/components/dashboard/dashboard-access-guard"

/**
 * Server-side authentication guard for the whole `(dashboard)` route group.
 *
 * Mirrors the established `app/(public)/listing/create/layout.tsx` pattern:
 * the caller is resolved from the BetterAuth session cookie through
 * `GET /api/v1/me` (the cookie is exchanged server-side for a short-lived
 * backend JWT; the JWT and the resulting role never come from the browser).
 *
 * - Unauthenticated visitors (backend answers 401) are redirected to the
 *   existing `/signin` page before any protected dashboard content renders.
 * - Role-based authorization is unchanged: the client-side
 *   `DashboardAccessGuard` keeps enforcing buyer/seller/admin section
 *   boundaries, and backend RBAC remains authoritative for every API call.
 * - Transient backend failures (network errors, 5xx) deliberately fall through
 *   to the existing client guard instead of redirecting, so a backend outage
 *   cannot create an authentication redirect loop.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { status, body } = await backendRequest<{ user: BuyerMarketplaceProfile }>(
    "/api/v1/me",
  )
  const profile = status === 200 && body.success ? body.data?.user ?? null : null

  if (status === 401 || (status === 200 && !profile)) {
    redirect("/signin")
  }

  return <DashboardAccessGuard>{children}</DashboardAccessGuard>
}
