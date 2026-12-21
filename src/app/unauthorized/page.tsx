"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Home, LayoutDashboard, ShieldAlert } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { DASHBOARD_HOME } from "@/lib/navigation"

const primaryActionClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-colors duration-150 hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const secondaryActionClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-burgundy/15 bg-white px-5 text-sm font-semibold text-charcoal transition-colors duration-150 hover:border-burgundy/35 hover:bg-warm-ivory hover:text-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

/**
 * Dedicated "you do not have permission" page.
 *
 * The role guard in `app/(dashboard)/layout.tsx` redirects a signed-in user
 * here when they open a dashboard section that belongs to another role. The
 * page only reads the already-loaded session profile, so it never fetches or
 * reveals protected marketplace data, and it does not weaken backend RBAC -
 * every protected API still enforces its own role check.
 */
export default function UnauthorizedPage() {
  const router = useRouter()
  const { user, hydrated } = useAuth()

  const dashboardHome = user ? DASHBOARD_HOME[user.role] : null

  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center bg-warm-ivory px-4 py-16 sm:px-6 lg:px-8">
      <div className="w-full max-w-xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy">
          <ShieldAlert className="size-3" aria-hidden="true" />
          Error 403
        </span>

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          You don&apos;t have access to this area
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-charcoal/65">
          This section is restricted to a different account role. Your account is
          signed in, but it isn&apos;t allowed to view this page.
        </p>

        {!hydrated ? (
          <p className="mt-6 text-xs text-charcoal/55" role="status" aria-live="polite">
            Checking your account…
          </p>
        ) : (
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {dashboardHome ? (
              <Link href={dashboardHome} className={primaryActionClass}>
                <LayoutDashboard className="size-4" aria-hidden="true" />
                Go to my dashboard
              </Link>
            ) : (
              <Link href="/signin" className={primaryActionClass}>
                <ArrowLeft className="size-4 rotate-180" aria-hidden="true" />
                Sign in
              </Link>
            )}
            <Link href="/" className={secondaryActionClass}>
              <Home className="size-4" aria-hidden="true" />
              Back to homepage
            </Link>
          </div>
        )}

        <p className="mt-8 text-xs text-charcoal/55">
          Think you should have access?{" "}
          <Link
            href="/contact"
            className="font-semibold text-burgundy underline-offset-2 hover:underline"
          >
            Contact support
          </Link>
          .
        </p>

        <button
          type="button"
          onClick={() => router.back()}
          className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-charcoal/50 underline-offset-2 hover:text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
        >
          <ArrowLeft className="size-3" aria-hidden="true" />
          Go back
        </button>
      </div>
    </main>
  )
}
