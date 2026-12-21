import { DashboardFormSkeleton } from "@/components/dashboard/dashboard-layout"

export default function SellerSettingsLoading() {
  return (
    <div
      className="min-h-svh bg-warm-ivory px-4 py-8 sm:px-6 lg:px-10"
      aria-busy="true"
      aria-label="Loading profile settings"
    >
      <div className="mx-auto w-full max-w-[1200px]">
        <div className="h-8 w-48 animate-pulse rounded bg-warm-ivory" />
        <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded bg-warm-ivory" />
        <DashboardFormSkeleton />
      </div>
    </div>
  )
}
