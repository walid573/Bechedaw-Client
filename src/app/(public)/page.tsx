import { CategorySection } from "@/components/category-section"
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
  const [categories, listings] = await Promise.all([
    getCategories(),
    getListings(),
  ])

  return (
    <>
      <HeroSection />
      <CategorySection categories={categories} />
      <ListingsSection listings={listings} />
      <HowItWorksSection />
      <WhyBechedawSection />
      <StartSellingSection />
      
    </>
  )
}