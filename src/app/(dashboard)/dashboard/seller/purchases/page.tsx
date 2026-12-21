import type { Metadata } from "next"
import { DashboardError } from "@/components/dashboard/dashboard-error"
import { SellerPurchases } from "@/components/dashboard/seller-purchases"
import { SellerShell } from "@/components/dashboard/seller-shell"
import { getSellerProfile } from "@/lib/data/seller-profile"

export const metadata: Metadata = {
  title: "My Purchases - Seller Hub - Bechedaw",
  description: "Orders you placed as a buyer, alongside your seller activity on Bechedaw.",
}

export default async function SellerPurchasesPage() {
  const response = await getSellerProfile()

  if (!response.success) {
    return <DashboardError message={response.message} />
  }

  const { profile } = response.data

  return (
    <SellerShell profile={profile}>
      <SellerPurchases />
    </SellerShell>
  )
}
