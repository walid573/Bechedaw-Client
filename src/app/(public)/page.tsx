import { Suspense } from "react"
import { CategorySection, CategorySectionSkeleton } from "@/components/category-section"
import { ListingsSection } from "@/components/listings-section"
import { HowItWorksSection } from "@/components/how-it-works-section"
import { WhyBechedawSection } from "@/components/why-bechedaw-section"
import { StartSellingSection } from "@/components/start-selling-section"
import { Footer } from "@/components/footer"
import { getCategories } from "@/lib/data/categories"
import { getListings } from "@/lib/data/listings"
import { HeroSection } from "@/components/hero"

export const dynamic = "force-dynamic"

export default async function Home() {
  // Start both requests immediately so they run in parallel; the categories
  // promise is awaited inside CategorySection's Suspense boundary so the
  // skeleton can stream while it resolves.
  const categoriesPromise = getCategories()
  const listings = await getListings()

  return (
    <>
      <HeroSection />
      <Suspense fallback={<CategorySectionSkeleton />}>
        <CategorySection categoriesPromise={categoriesPromise} />
      </Suspense>
      <ListingsSection listings={listings} />
      <HowItWorksSection />
      <WhyBechedawSection />
      <StartSellingSection />
      
    </>
  )
}
