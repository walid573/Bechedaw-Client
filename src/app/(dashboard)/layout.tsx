"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { DASHBOARD_HOME } from "@/lib/navigation"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, hydrated } = useAuth()

  const role = user?.role ?? null
  const home = role ? DASHBOARD_HOME[role] : null
  const isDashboardRoot = pathname === "/dashboard"
  // Each role may only open its own dashboard section (admins → /dashboard/admin, etc.).
  const inOwnSection = home !== null && (pathname === home || pathname.startsWith(`${home}/`))
  const canAccessSection = isDashboardRoot || inOwnSection

  React.useEffect(() => {
    if (!hydrated) return

    if (!role) {
      router.replace("/signin")
      return
    }

    // `/dashboard` is the neutral role-resolver route. Every other path outside
    // the user's own section is a real cross-role access attempt: send them to
    // the dedicated 403 page. Backend RBAC still rejects every cross-role API call.
    if (!isDashboardRoot && !inOwnSection) {
      router.replace("/unauthorized")
    }
  }, [hydrated, role, isDashboardRoot, inOwnSection, router])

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
