import type { Metadata } from "next"
import { SellerShell } from "@/components/dashboard/seller-shell"
import { SellerOverview } from "@/components/dashboard/seller-overview"
import { getSellerDashboard } from "@/lib/data/seller-dashboard"

export const metadata: Metadata = {
  title: "Seller Hub — Bechedaw",
  description: "Track your listings, sales and recent orders on Bechedaw.",
}

export default async function SellerDashboardPage() {
  const response = await getSellerDashboard()

  if (!response.success) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-warm-ivory px-4 py-10">
        <div className="w-full max-w-sm rounded-2xl border border-burgundy/10 bg-white p-6 text-center">
          <h1 className="text-lg font-semibold text-charcoal">
            We couldn&apos;t load your dashboard
          </h1>
          <p className="mt-2 text-sm text-charcoal/60">{response.message}</p>
        </div>
      </div>
    )
  }

  const { data } = response

  return (
    <SellerShell profile={data.profile}>
      <SellerOverview data={data} />
    </SellerShell>
  )
}
