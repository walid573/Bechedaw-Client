import type { Metadata } from "next"
import { DashboardError } from "@/components/dashboard/dashboard-error"
import { SellerOrders } from "@/components/dashboard/seller-orders"
import { SellerShell } from "@/components/dashboard/seller-shell"
import { parseSellerOrdersMeta } from "@/lib/api/seller"
import { getSellerOrders } from "@/lib/data/seller-orders"

export const metadata: Metadata = {
  title: "Orders - Seller Hub - Bechedaw",
  description: "Track payments and deliveries for orders placed on your Bechedaw listings.",
}

const PAGE_SIZE = 10

export default async function SellerOrdersPage() {
  const response = await getSellerOrders({ page: 1, limit: PAGE_SIZE })

  if (!response.success) {
    return <DashboardError message={response.message} />
  }

  const { data } = response
  const meta = parseSellerOrdersMeta(response.meta, {
    page: 1,
    limit: PAGE_SIZE,
    orders: data.orders,
  })

  return (
    <SellerShell profile={data.profile}>
      <SellerOrders orders={data.orders} meta={meta} />
    </SellerShell>
  )
}
