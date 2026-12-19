import type { Metadata } from "next"
import { DashboardError } from "@/components/dashboard/dashboard-error"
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
    return <DashboardError message={response.message} />
  }

  const { data } = response

  return (
    <SellerShell profile={data.profile}>
      <SellerOverview data={data} />
    </SellerShell>
  )
}
