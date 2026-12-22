import type { Metadata } from "next"
import { DashboardError } from "@/components/dashboard/dashboard-error"
import { SellerApplicationStatusGate } from "@/components/dashboard/seller-application-status-gate"
import { SellerShell } from "@/components/dashboard/seller-shell"
import { SellerOverview } from "@/components/dashboard/seller-overview"
import { backendFetch } from "@/lib/api/server"
import type { BuyerMarketplaceProfile } from "@/lib/api/buyer"
import { getSellerDashboard } from "@/lib/data/seller-dashboard"

export const metadata: Metadata = {
  title: "Seller Hub - Bechedaw",
  description: "Track your listings, sales and recent orders on Bechedaw.",
}

export default async function SellerDashboardPage() {
  // Check the authoritative marketplace profile first. Pending/rejected seller
  // applicants see their application status instead of a 403 dashboard error;
  // approved sellers continue to the normal seller dashboard.
  const me = await backendFetch<{ user: BuyerMarketplaceProfile }>("/api/v1/me")
  if (!me.success) {
    return <DashboardError message={me.message} />
  }

  const { role, sellerStatus } = me.data.user
  if (role !== "seller" || sellerStatus !== "approved") {
    if (sellerStatus === "pending" || sellerStatus === "rejected") {
      return <SellerApplicationStatusGate />
    }
    return (
      <DashboardError message="Access denied. Approved seller account required." />
    )
  }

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
