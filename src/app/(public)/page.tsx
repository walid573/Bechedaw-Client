import { Suspense } from "react"
import { CategorySection, CategorySectionSkeleton } from "@/components/category-section"
import { ListingsSection, ListingsSectionSkeleton } from "@/components/listings-section"
import { HowItWorksSection } from "@/components/how-it-works-section"
import { WhyBechedawSection } from "@/components/why-bechedaw-section"
import { StartSellingSection } from "@/components/start-selling-section"
import { Reveal } from "@/components/motion-reveal"
import { Footer } from "@/components/footer"
import { getCategories } from "@/lib/data/categories"
import { getListingsResult } from "@/lib/data/listings"
import { HeroSection } from "@/components/hero"

export const dynamic = "force-dynamic"

export default function Home() {
  // Start requests immediately so they run in parallel; each promise is
  // awaited inside its section's Suspense boundary so its skeleton can stream
  // while it resolves and the hero renders immediately.
  const categoriesPromise = getCategories()
  // Curated for You shows at most 8 listings (limit is an existing client-side
  // parameter; the API contract and selection logic are unchanged).
  const listingsPromise = getListingsResult(8)

  return (
    <>
      {/* The hero renders immediately with no animation so it is never blocked. */}
      <HeroSection />
      <Reveal>
        <Suspense fallback={<CategorySectionSkeleton />}>
          <CategorySection categoriesPromise={categoriesPromise} />
        </Suspense>
      </Reveal>
      <Reveal>
        <Suspense fallback={<ListingsSectionSkeleton />}>
          <ListingsSection listingsPromise={listingsPromise} />
        </Suspense>
      </Reveal>
      <Reveal>
        <HowItWorksSection />
      </Reveal>
      <Reveal>
        <WhyBechedawSection />
      </Reveal>
      <Reveal>
        <StartSellingSection />
      </Reveal>
      
    </>
  )
}
