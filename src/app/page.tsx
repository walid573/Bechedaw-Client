import { Hero } from "@/components/hero"
import { CategorySection } from "@/components/category-section"
import { ListingsSection } from "@/components/listings-section"
import { HowItWorksSection } from "@/components/how-it-works-section"
import { WhyBechedawSection } from "@/components/why-bechedaw-section"
import { getCategories } from "@/lib/data/categories"
import { getListings } from "@/lib/data/listings"

export default async function Home() {
  // Mock data sources — swap these for real DB queries when the backend is ready.
  const [categories, listings] = await Promise.all([
    getCategories(),
    getListings(),
  ])

  return (
    <>
      <Hero />
      <CategorySection categories={categories} />
      <ListingsSection listings={listings} />
      <HowItWorksSection />
      <WhyBechedawSection />
    </>
  )
}