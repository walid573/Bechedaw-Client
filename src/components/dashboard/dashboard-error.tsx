import Link from "next/link"

/**
 * Full-page error state for dashboard routes whose API receiver returned a
 * failure envelope. Kept outside the dashboard shell so it also renders when
 * the profile payload could not be loaded.
 */
export function DashboardError({ message }: { message: string }) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-warm-ivory px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-burgundy/10 bg-white p-6 text-center">
        <h1 className="text-lg font-semibold text-charcoal">
          We couldn&apos;t load your dashboard
        </h1>
        <p className="mt-2 text-sm leading-6 text-charcoal/60">{message}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-burgundy/15 bg-white px-4 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-warm-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
          >
            Back to home
          </Link>
          <Link
            href="/signin"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-burgundy px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
          >
            Sign in again
          </Link>
        </div>
      </div>
    </div>
  )
}
