import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, Compass, Home, SearchX } from "lucide-react"

export const metadata: Metadata = {
  title: "Page not found - Bechedaw",
  description: "The page you are looking for does not exist on Bechedaw.",
}

const primaryActionClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-colors duration-150 hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const secondaryActionClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-burgundy/15 bg-white px-5 text-sm font-semibold text-charcoal transition-colors duration-150 hover:border-burgundy/35 hover:bg-warm-ivory hover:text-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center bg-warm-ivory px-4 py-16 sm:px-6 lg:px-8">
      <div className="w-full max-w-xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-burgundy/20 bg-burgundy/5 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy">
          <SearchX className="size-3" aria-hidden="true" />
          Error 404
        </span>

        <p
          aria-hidden="true"
          className="mt-6 bg-gradient-to-b from-burgundy to-peach bg-clip-text text-7xl font-extrabold tracking-tight text-transparent sm:text-8xl"
        >
          404
        </p>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-charcoal/65">
          The link may be broken, or the listing or page may have been removed.
          Let&apos;s get you back to something worth discovering.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/" className={primaryActionClass}>
            <Home className="size-4" aria-hidden="true" />
            Back to homepage
          </Link>
          <Link href="/browse" className={secondaryActionClass}>
            <Compass className="size-4" aria-hidden="true" />
            Browse listings
          </Link>
        </div>

        <p className="mt-8 text-xs text-charcoal/55">
          Looking for your account?{" "}
          <Link
            href="/signin"
            className="inline-flex items-center gap-1 font-semibold text-burgundy underline-offset-2 hover:underline"
          >
            <ArrowLeft className="size-3 rotate-180" aria-hidden="true" />
            Sign in
          </Link>
        </p>
      </div>
    </main>
  )
}
