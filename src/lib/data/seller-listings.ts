import type { SellerListingsResponse } from "@/lib/api/seller"

/**
 * Sample payload shaped exactly like the future `GET /sellers/me/listings`
 * response. Counts line up with the seller dashboard KPI cards
 * (12 total · 6 active · 2 pending · 4 sold) and the mockup's recent listings.
 */
const mockSellerListingsResponse: SellerListingsResponse = {
  success: true,
  message: "OK",
  data: {
    profile: {
      id: "usr_seller_rahim",
      name: "Rahim Ahmed",
      location: "Dhaka, BD",
      avatar: "/avatar-demo.svg",
    },
    listings: [
      {
        id: "lst_iphone_13",
        publicId: "lst-iphone-13",
        title: "iPhone 13 (128GB)",
        category: "Electronics",
        condition: "like_new",
        price: 45000,
        currency: "BDT",
        status: "active",
        image: "/listing-phone.jpg",
        imageAlt: "Midnight iPhone on a light surface",
        location: "Dhaka",
        createdAt: "2026-12-18T09:30:00+06:00",
      },
      {
        id: "lst_ceramic_lamp",
        publicId: null,
        title: "Matte Ceramic Desk Lamp",
        category: "Home & Living",
        condition: "like_new",
        price: 1800,
        currency: "BDT",
        status: "pending",
        image: "/listing-lamp.jpg",
        imageAlt: "Matte grey desk lamp against a light wall",
        location: "Chattogram",
        createdAt: "2026-12-18T08:10:00+06:00",
      },
      {
        id: "lst_sony_xm4",
        publicId: "lst-sony-xm4",
        title: "Sony WH-1000XM4 Wireless",
        category: "Electronics",
        condition: "like_new",
        price: 18900,
        currency: "BDT",
        status: "active",
        image: "/listing-headphones.jpg",
        imageAlt: "Wireless over-ear headphones on a warm surface",
        location: "Dhaka",
        createdAt: "2026-12-16T19:45:00+06:00",
      },
      {
        id: "lst_nb_550",
        publicId: "lst-nb-550",
        title: "New Balance 550 Cream",
        category: "Fashion",
        condition: "good",
        price: 6800,
        currency: "BDT",
        status: "active",
        image: "/listing-sneakers.jpg",
        imageAlt: "Cream and orange sneaker on a light background",
        location: "Chattogram",
        createdAt: "2026-12-14T14:20:00+06:00",
      },
      {
        id: "lst_oak_desk",
        publicId: "lst-oak-desk",
        title: "Minimalist Oak Study Desk",
        category: "Home & Living",
        condition: "good",
        price: 11500,
        currency: "BDT",
        status: "active",
        image: "/listing-desk.jpg",
        imageAlt: "Minimalist desk with a laptop in a bright room",
        location: "Dhaka",
        createdAt: "2026-12-11T11:05:00+06:00",
      },
      {
        id: "lst_fujifilm_xt200",
        publicId: "lst-fujifilm-xt200",
        title: "Fujifilm X-T200 Mirrorless",
        category: "Electronics",
        condition: "like_new",
        price: 42000,
        currency: "BDT",
        status: "active",
        image: "/listing-camera.jpg",
        imageAlt: "Fujifilm mirrorless camera on a white background",
        location: "Sylhet",
        createdAt: "2026-12-08T16:30:00+06:00",
      },
      {
        id: "lst_seiko_5",
        publicId: "lst-seiko-5",
        title: "Seiko 5 Classic Automatic",
        category: "Fashion",
        condition: "good",
        price: 12400,
        currency: "BDT",
        status: "active",
        image: "/listing-watch.jpg",
        imageAlt: "Classic automatic watch on a wooden surface",
        location: "Dhaka",
        createdAt: "2026-12-05T10:15:00+06:00",
      },
      {
        id: "lst_textbooks",
        publicId: null,
        title: "Design & Systems Textbooks",
        category: "Books",
        condition: "good",
        price: 1450,
        currency: "BDT",
        status: "pending",
        image: "/listing-books.jpg",
        imageAlt: "Book resting on a wooden table",
        location: "Dhaka",
        createdAt: "2026-12-18T07:40:00+06:00",
      },
      {
        id: "lst_city_bicycle",
        publicId: null,
        title: "Single-Speed City Bicycle",
        category: "Vehicles",
        condition: "good",
        price: 9800,
        currency: "BDT",
        status: "sold",
        image: "/category-vehicles.jpg",
        imageAlt: "White single-speed bicycle against a pale wall",
        location: "Dhaka",
        createdAt: "2026-12-02T13:00:00+06:00",
      },
      {
        id: "lst_yoga_mats",
        publicId: null,
        title: "Yoga Mat Set (2 pcs)",
        category: "Sports",
        condition: "like_new",
        price: 1200,
        currency: "BDT",
        status: "sold",
        image: "/category-sports.jpg",
        imageAlt: "Rolled yoga mats stored on white shelves",
        location: "Chattogram",
        createdAt: "2026-11-26T17:25:00+06:00",
      },
      {
        id: "lst_fabric_sofa",
        publicId: null,
        title: "3-Seater Fabric Sofa",
        category: "Home & Living",
        condition: "good",
        price: 24000,
        currency: "BDT",
        status: "sold",
        image: "/category-home.jpg",
        imageAlt: "Light fabric sofa in a bright living room",
        location: "Dhaka",
        createdAt: "2026-11-19T12:50:00+06:00",
      },
      {
        id: "lst_milk_and_honey",
        publicId: null,
        title: "Milk and Honey — Rupi Kaur",
        category: "Books",
        condition: "good",
        price: 450,
        currency: "BDT",
        status: "sold",
        image: "/category-books.jpg",
        imageAlt: "Milk and Honey book resting on a wooden table",
        location: "Dhaka",
        createdAt: "2026-11-10T09:05:00+06:00",
      },
    ],
  },
}

/**
 * API-receiving seam for the seller's My Listings page.
 *
 * TODO(api): once the backend exposes `GET /sellers/me/listings`, replace the
 * mock body with the real request while keeping the `ApiResponse` envelope:
 *
 *   const params = new URLSearchParams({ page: "1", limit: "50" })
 *   const res = await fetch(
 *     `${process.env.NEXT_PUBLIC_API_URL}${SELLER_API_ENDPOINTS.listings}?${params}`,
 *     {
 *       headers: { Authorization: `Bearer ${token}` },
 *       credentials: "include",
 *       next: { revalidate: 30 },
 *     }
 *   )
 *   return (await res.json()) as SellerListingsResponse
 *
 * No `fetch` is wired up yet — this function only returns the sample payload.
 */
export async function getSellerListings(): Promise<SellerListingsResponse> {
  return mockSellerListingsResponse
}
