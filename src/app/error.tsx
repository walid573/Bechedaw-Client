"use client"

import * as React from "react"
import Link from "next/link"
import { Home, RefreshCw, TriangleAlert } from "lucide-react"
import { brandActionClass, brandOutlineActionClass } from "@/components/ui/button"

/**
 * Root unexpected-error page (App Router error boundary).
 *
 * Renders inside the root layout whenever a route segment throws while
 * rendering. Shows a friendly, on-brand message without exposing any
 * technical error details; the raw error is only logged to the console for
 * debugging. Does not touch `not-found.tsx` (404s) or the dedicated
 * `/unauthorized` page (403s), which handle their own cases.
 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  React.useEffect(() => {
    // Console-only: keeps the real cause available in devtools without
    // surfacing technical details in the UI.
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center bg-warm-ivory px-4 py-16 sm:px-6 lg:px-8">
      <div className="w-full max-w-xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy">
          <TriangleAlert className="size-3" aria-hidden="true" />
          Unexpected error
        </span>

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          Something went wrong
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-charcoal/65">
          We hit an unexpected problem while loading this page. It isn&apos;t
          anything you did — try again, or head back to the homepage.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button type="button" onClick={reset} className={brandActionClass}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Try again
          </button>
          <Link href="/" className={brandOutlineActionClass}>
            <Home className="size-4" aria-hidden="true" />
            Back to homepage
          </Link>
        </div>

        <p className="mt-8 text-xs text-charcoal/55">
          Keep running into this?{" "}
          <Link
            href="/contact"
            className="font-semibold text-burgundy underline-offset-2 hover:underline"
          >
            Contact support
          </Link>
          .
        </p>
      </div>
    </main>
  )
}
