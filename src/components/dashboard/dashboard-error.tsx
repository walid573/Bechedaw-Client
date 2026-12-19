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
        <p className="mt-2 text-sm text-charcoal/60">{message}</p>
      </div>
    </div>
  )
}
