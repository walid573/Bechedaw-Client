"use client"

import * as React from "react"
import type { FormEvent, ReactNode } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { fetchCategories, type CategorySummary } from "@/lib/api/seller"

// Condition values mirror the backend enum exactly
// (new | like_new | good | fair); "Used" listings are stored as `fair`.
const conditions = [
  { label: "New", value: "new" },
  { label: "Like New", value: "like_new" },
  { label: "Good", value: "good" },
  { label: "Used", value: "fair" },
]

const locations = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
]

// URL params owned by this component. Everything else (q, sort) is preserved.
const FILTER_KEYS = ["category", "minPrice", "maxPrice", "condition", "location"]

export function BrowseFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Categories come from the public categories API so labels/slugs always
  // match the database — including categories created later by admins.
  // Nothing is hardcoded; a failed load simply leaves only "All Categories".
  const [categories, setCategories] = React.useState<CategorySummary[]>([])
  React.useEffect(() => {
    let active = true
    fetchCategories()
      .then(({ body }) => {
        if (!active || !body.success) return
        setCategories(body.data ?? [])
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  const selectedCategories = searchParams.getAll("category")
  const selectedConditions = searchParams.getAll("condition")
  const minPrice = searchParams.get("minPrice") ?? ""
  const maxPrice = searchParams.get("maxPrice") ?? ""
  const location = searchParams.get("location") ?? ""
  const [priceError, setPriceError] = React.useState<string | null>(null)

  function push(params: URLSearchParams) {
    params.delete("page") // any filter change should return to page 1
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    push(params)
  }

  function toggleParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    const current = params.getAll(key)
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value]
    params.delete(key)
    next.forEach((v) => params.append(key, v))
    push(params)
  }

  function clearAll() {
    const params = new URLSearchParams(searchParams.toString())
    FILTER_KEYS.forEach((key) => params.delete(key))
    push(params)
  }

  function applyPrice(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const min = String(data.get("minPrice") ?? "").trim()
    const max = String(data.get("maxPrice") ?? "").trim()

    if (min && max && Number(min) > Number(max)) {
      setPriceError("Minimum price cannot be greater than maximum price.")
      return
    }
    setPriceError(null)

    const params = new URLSearchParams(searchParams.toString())
    if (min) params.set("minPrice", min)
    else params.delete("minPrice")
    if (max) params.set("maxPrice", max)
    else params.delete("maxPrice")
    // Legacy sidebar keys must never linger alongside the canonical ones.
    params.delete("min")
    params.delete("max")
    push(params)
  }

  const hasFilters = FILTER_KEYS.some((key) => searchParams.has(key))

  return (
    <aside
      aria-label="Filters"
      className="w-full self-start rounded-2xl border border-charcoal/10 bg-white p-5 shadow-sm lg:sticky lg:top-6 lg:w-64 lg:shrink-0"
    >
      <div className="flex items-center justify-between border-b border-charcoal/10 pb-4">
        <h2 className="text-sm font-semibold text-charcoal">Filters</h2>
        <button
          type="button"
          onClick={clearAll}
          disabled={!hasFilters}
          className="rounded text-xs font-semibold text-burgundy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
        >
          Clear All
        </button>
      </div>

      {/* Category */}
      <FilterSection title="Category" first>
        <CheckRow
          label="All Categories"
          checked={selectedCategories.length === 0}
          onChange={() => {
            if (selectedCategories.length === 0) return
            setParam("category", "")
          }}
        />
        {categories.map((c) => {
          const value = c.slug ?? c.id
          return (
            <CheckRow
              key={c.id}
              label={c.name}
              checked={selectedCategories.includes(value)}
              onChange={() => toggleParam("category", value)}
            />
          )
        })}
      </FilterSection>

      {/* Price range — key resets the inputs when the URL values change */}
      <FilterSection title="Price Range (৳)">
        <form key={`${minPrice}-${maxPrice}`} onSubmit={applyPrice} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-charcoal/60">
              Min (৳)
              <input
                type="number"
                name="minPrice"
                min={0}
                inputMode="numeric"
                defaultValue={minPrice}
                placeholder="৳0"
                className={fieldClass + " mt-1"}
              />
            </label>
            <label className="block text-xs text-charcoal/60">
              Max (৳)
              <input
                type="number"
                name="maxPrice"
                min={0}
                inputMode="numeric"
                defaultValue={maxPrice}
                placeholder="৳100,000"
                className={fieldClass + " mt-1"}
              />
            </label>
          </div>
          {priceError && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {priceError}
            </p>
          )}
          <button
            type="submit"
            className="h-8 w-full rounded-md border border-charcoal/10 bg-[#FEF4F0] text-xs font-semibold text-burgundy hover:bg-burgundy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy"
          >
            Apply
          </button>
        </form>
      </FilterSection>

      {/* Condition */}
      <FilterSection title="Condition">
        {conditions.map((c) => (
          <CheckRow
            key={c.value}
            label={c.label}
            checked={selectedConditions.includes(c.value)}
            onChange={() => toggleParam("condition", c.value)}
          />
        ))}
      </FilterSection>

      {/* Location */}
      <FilterSection title="Location">
        <div className="relative">
          <select
            aria-label="Location"
            value={location}
            onChange={(e) => setParam("location", e.target.value)}
            className={fieldClass + " h-9 appearance-none pr-8"}
          >
            <option value="">All Locations</option>
            {locations.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-charcoal/60"
            aria-hidden="true"
          />
        </div>
      </FilterSection>

    </aside>
  )
}

const fieldClass =
  "block h-8 w-full rounded-md border border-charcoal/10 bg-[#FEF4F0] px-2.5 text-xs text-charcoal outline-none placeholder:text-charcoal/40 focus:border-burgundy/40 focus-visible:ring-2 focus-visible:ring-burgundy/20"

function FilterSection({
  title,
  first = false,
  children,
}: {
  title: string
  first?: boolean
  children: ReactNode
}) {
  return (
    <section className={first ? "pt-4" : "mt-4 border-t border-charcoal/10 pt-4"}>
      <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-charcoal/60">
        {title}
      </h3>
      <div className="space-y-2.5">{children}</div>
    </section>
  )
}

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-charcoal">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-4 shrink-0 cursor-pointer rounded accent-burgundy"
      />
      {label}
    </label>
  )
}