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
  // Each role may only open its own dashboard section (admins → /dashboard/admin, etc.).
  const inOwnSection = home !== null && (pathname === home || pathname.startsWith(`${home}/`))

  React.useEffect(() => {
    if (!hydrated) return

    if (!role) {
      router.replace("/signin")
      return
    }

    // Authenticated but opening another role's section: send them to the
    // dedicated 403 page instead of silently bouncing them to their own
    // dashboard. Backend RBAC still rejects every cross-role API call.
    if (!inOwnSection) {
      router.replace("/unauthorized")
    }
  }, [hydrated, role, inOwnSection, router])

  if (!hydrated || !user || !inOwnSection) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-svh w-full items-center justify-center bg-warm-ivory"
      >
        <span className="text-sm text-charcoal/55">
          {hydrated && user && !inOwnSection
            ? "Checking your access…"
            : "Loading your dashboard…"}
        </span>
      </div>
    )
  }

  return <>{children}</>
}
