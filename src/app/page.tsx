import { Hero } from "@/components/hero"
import { CategorySection } from "@/components/category-section"
import { getCategories } from "@/lib/data/categories"

export default async function Home() {
  // Mock data source — swap `getCategories` for a real DB query later.
  const categories = await getCategories()

  return (
    <>
      <Hero />
      <CategorySection categories={categories} />
    </>
  )
}