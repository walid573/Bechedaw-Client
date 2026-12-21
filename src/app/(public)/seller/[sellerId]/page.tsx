import Link from "next/link"
import { notFound } from "next/navigation"
import { PublicSellerProfile } from "@/components/public-seller-profile"
import {
  PUBLIC_SELLER_PAGE_LIMIT,
  PUBLIC_SELLER_SORTS,
  type PublicSellerSort,
} from "@/lib/api/public-seller"
import { getPublicSellerProfileServer } from "@/lib/data/public-seller"

export const dynamic = "force-dynamic"

interface PageProps {
  params: Promise<{ sellerId: string }>
  searchParams: Promise<{
    page?: string | string[]
    sort?: string | string[]
  }>
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function parseSort(value: string | string[] | undefined): PublicSellerSort {
  const raw = firstValue(value)
  return raw && (PUBLIC_SELLER_SORTS as readonly string[]).includes(raw)
    ? (raw as PublicSellerSort)
    : "newest"
}

function parsePage(value: string | string[] | undefined): number {
  const raw = firstValue(value)
  const parsed = raw ? Number(raw) : 1
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1
}

export async function generateMetadata({ params }: PageProps) {
  const { sellerId } = await params
  const result = await getPublicSellerProfileServer(sellerId, {
    page: 1,
    limit: 1,
    sort: "newest",
  })
  const seller = result.data?.seller
  if (!seller) return { title: "Seller Not Found — Bechedaw" }
  return {
    title: `${seller.name} — Seller Profile | Bechedaw`,
    description:
      seller.bio || `Browse active listings from ${seller.name} on Bechedaw.`,
  }
}

export default async function SellerProfilePage({ params, searchParams }: PageProps) {
  const { sellerId } = await params
  const query = await searchParams
  const sort = parseSort(query.sort)
  const page = parsePage(query.page)

  let result = await getPublicSellerProfileServer(sellerId, {
    page,
    limit: PUBLIC_SELLER_PAGE_LIMIT,
    sort,
  })
  let currentPage = page

  // Clamp out-of-range page numbers (e.g. ?page=99) to the last page so users
  // see real listings instead of a misleading "no listings" empty state.
  if (
    result.status === 200 &&
    result.meta &&
    result.meta.total > 0 &&
    page > result.meta.totalPages
  ) {
    currentPage = result.meta.totalPages
    result = await getPublicSellerProfileServer(sellerId, {
      page: currentPage,
      limit: PUBLIC_SELLER_PAGE_LIMIT,
      sort,
    })
  }

  if (result.status === 404) {
    notFound()
  }

  if (!result.data || !result.meta) {
    return (
      <main className="min-h-screen w-full bg-warm-ivory pb-20">
        <div className="container-custom py-8 sm:py-10 lg:py-12">
          <div
            role="alert"
            className="mx-auto mt-10 max-w-xl rounded-2xl border border-burgundy/20 bg-white p-8 text-center shadow-sm"
          >
            <h1 className="text-lg font-semibold text-charcoal">
              We couldn&apos;t load this seller profile
            </h1>
            <p className="mt-2 text-sm leading-6 text-charcoal/60">
              {result.message}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/seller/${sellerId}`}
                className="inline-flex h-9 items-center rounded-lg bg-burgundy px-4 text-xs font-semibold text-white transition-colors hover:bg-burgundy/90"
              >
                Try again
              </Link>
              <Link
                href="/browse"
                className="inline-flex h-9 items-center rounded-lg border border-burgundy/15 bg-white px-4 text-xs font-semibold text-burgundy transition-colors hover:bg-warm-ivory"
              >
                Browse Listings
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <PublicSellerProfile
      key={sellerId}
      seller={result.data.seller}
      initialListings={result.data.listings}
      initialMeta={result.meta}
      initialSort={sort}
      initialPage={currentPage}
    />
  )
}
