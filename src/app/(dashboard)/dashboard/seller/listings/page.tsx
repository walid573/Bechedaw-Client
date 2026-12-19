import type { Metadata } from "next"
import { DashboardError } from "@/components/dashboard/dashboard-error"
import { SellerListings } from "@/components/dashboard/seller-listings"
import { SellerShell } from "@/components/dashboard/seller-shell"
import { getSellerListings } from "@/lib/data/seller-listings"

export const metadata: Metadata = {
  title: "My Listings — Seller Hub — Bechedaw",
  description: "Track approvals, view live listings and manage what you're selling on Bechedaw.",
}

export default async function SellerListingsPage() {
  const response = await getSellerListings()

  if (!response.success) {
    return <DashboardError message={response.message} />
  }

  const { data } = response

  return (
    <SellerShell profile={data.profile}>
      <SellerListings listings={data.listings} />
    </SellerShell>
  )
}
