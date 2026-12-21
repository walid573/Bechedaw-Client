import type { Metadata } from "next"
import { DashboardError } from "@/components/dashboard/dashboard-error"
import { SellerProfile } from "@/components/dashboard/seller-profile"
import { SellerShell } from "@/components/dashboard/seller-shell"
import { getSellerProfile } from "@/lib/data/seller-profile"

export const metadata: Metadata = {
  title: "Profile Settings - Seller Hub - Bechedaw",
  description: "Manage your personal details, account preferences and seller profile on Bechedaw.",
}

export default async function SellerSettingsPage() {
  const response = await getSellerProfile()

  if (!response.success) {
    return <DashboardError message={response.message} />
  }

  const { profile } = response.data

  return (
    <SellerShell profile={profile}>
      <SellerProfile profile={profile} />
    </SellerShell>
  )
}
