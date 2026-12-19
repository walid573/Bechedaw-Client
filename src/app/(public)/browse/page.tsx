import { Suspense } from "react"
import { BrowseHeroSection } from "@/components/browse-hero-section"
import { ListingsPage } from "@/components/listings-page"
import { getListings } from "@/lib/data/listings"

export const dynamic = "force-dynamic"

function BrowseHeroSuspense() {
  return (
    <Suspense fallback={
      <div className="w-full bg-white">
        <div className="container-custom py-10 sm:py-14 lg:py-16">
          <div className="animate-pulse space-y-6 max-w-4xl">
            <div className="h-5 w-48 bg-charcoal/10 rounded-full" />
            <div className="h-8 w-3/4 bg-charcoal/10 rounded" />
            <div className="h-4 w-full bg-charcoal/10 rounded" />
            <div className="h-12 w-full bg-charcoal/10 rounded-md" />
            <div className="h-8 w-full bg-charcoal/10 rounded-md" />
          </div>
        </div>
      </div>
    }>
      <BrowseHeroSection />
    </Suspense>
  )
}

async function ListingsSuspense() {
  const initialListings = await getListings()
  return (
    <Suspense fallback={
      <div className="w-full bg-warm-ivory">
        <div className="container-custom py-10 sm:py-14 lg:py-20">
          <div className="animate-pulse space-y-6 max-w-5xl">
            <div className="h-8 w-1/3 bg-charcoal/10 rounded" />
            <div className="h-4 w-full bg-charcoal/10 rounded-md" />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="aspect-4/3 bg-charcoal/10 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    }>
      <ListingsPage initialListings={initialListings} />
    </Suspense>
  )
}

export default function BrowsePage() {
  return (
    <>
      <BrowseHeroSuspense />
      <ListingsSuspense />
    </>
  )
}