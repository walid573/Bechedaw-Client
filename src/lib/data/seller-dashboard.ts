import type { SellerDashboardResponse } from "@/lib/api/seller"

/**
 * Sample payload shaped exactly like the future seller dashboard API response.
 * Values follow the seller dashboard mockup (12 listings, ৳14k–৳38k monthly
 * sales, three recent orders, three recent listings).
 */
const mockSellerDashboardResponse: SellerDashboardResponse = {
  success: true,
  message: "OK",
  data: {
    profile: {
      id: "usr_seller_rahim",
      name: "Rahim Ahmed",
      location: "Dhaka, BD",
      avatar: "/avatar-demo.svg",
    },
    kpis: [
      { id: "total", label: "Total Listings", value: 12, icon: "listings" },
      { id: "active", label: "Active", value: 6, icon: "active" },
      { id: "pending", label: "Pending", value: 2, icon: "pending" },
      { id: "sold", label: "Sold", value: 4, icon: "sold" },
    ],
    salesOverview: {
      currency: "BDT",
      isSampleData: true,
      points: [
        { month: "Jul", revenue: 14000 },
        { month: "Aug", revenue: 22000 },
        { month: "Sep", revenue: 18000 },
        { month: "Oct", revenue: 31000 },
        { month: "Nov", revenue: 26000 },
        { month: "Dec", revenue: 38000 },
      ],
    },
    recentOrders: [
      {
        id: "ord_8421",
        orderNumber: "ORD-8421",
        itemTitle: "iPhone 13 (128GB)",
        amount: 45000,
        currency: "BDT",
        status: "pending",
        placedAt: "2026-12-18T10:24:00+06:00",
      },
      {
        id: "ord_8416",
        orderNumber: "ORD-8416",
        itemTitle: "Seiko 5 Classic Wristwatch",
        amount: 4500,
        currency: "BDT",
        status: "paid",
        placedAt: "2026-12-17T16:05:00+06:00",
      },
      {
        id: "ord_8365",
        orderNumber: "ORD-8365",
        itemTitle: "Minimalist Oak Study Desk",
        amount: 11500,
        currency: "BDT",
        status: "delivered",
        placedAt: "2026-12-15T11:40:00+06:00",
      },
    ],
    recentListings: [
      {
        id: "lst_iphone_13",
        title: "iPhone 13 (128GB)",
        price: 45000,
        currency: "BDT",
        status: "active",
        image: "/listing-phone.jpg",
        imageAlt: "Midnight iPhone on a light surface",
      },
      {
        id: "lst_desk_lamp",
        title: "Matte Ceramic Desk Lamp",
        price: 1800,
        currency: "BDT",
        status: "pending",
        image: "/listing-lamp.jpg",
        imageAlt: "Matte grey desk lamp against a light wall",
      },
      {
        id: "lst_wristwatch",
        title: "Seiko 5 Classic Wristwatch",
        price: 4500,
        currency: "BDT",
        status: "sold",
        image: "/listing-watch.jpg",
        imageAlt: "Classic automatic watch on a wooden surface",
      },
    ],
  },
}

/**
 * API-receiving seam for the seller dashboard.
 *
 * TODO(api): once the backend exposes the seller dashboard endpoint, replace
 * the mock body with the real request. Keep the `ApiResponse` envelope so the
 * page and components need no changes:
 *
 *   const res = await fetch(
 *     `${process.env.NEXT_PUBLIC_API_URL}${SELLER_API_ENDPOINTS.dashboard}`,
 *     {
 *       headers: { Authorization: `Bearer ${token}` },
 *       credentials: "include",
 *       next: { revalidate: 30 },
 *     }
 *   )
 *   return (await res.json()) as SellerDashboardResponse
 *
 * No `fetch` is wired up yet — this function only returns the sample payload.
 */
export async function getSellerDashboard(): Promise<SellerDashboardResponse> {
  return mockSellerDashboardResponse
}
