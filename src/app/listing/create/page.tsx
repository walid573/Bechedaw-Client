"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight, Eye, Heart, MapPin, UploadCloud, X, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

const categories = [
  { value: "electronics", label: "Electronics" },
  { value: "fashion", label: "Fashion" },
  { value: "home", label: "Home" },
  { value: "sports", label: "Sports" },
  { value: "books", label: "Books" },
] as const

const conditions = ["Like New", "Good", "Used"] as const
const cities = ["Dhaka", "Chattogram", "Sylhet", "Khulna"] as const
const MAX_IMAGES = 5

const fieldClass =
  "h-10 w-full rounded-lg border border-burgundy/10 bg-white px-3.5 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/40 focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10"
const labelClass = "mb-1.5 block text-xs font-semibold text-charcoal"

function Section({
  title,
  description,
  aside,
  children,
}: {
  title: string
  description?: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="border-t border-burgundy/10 py-7 first:border-t-0 first:pt-0 last:pb-0">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-charcoal">{title}</h2>
          {description && <p className="mt-1 text-xs leading-5 text-charcoal/60">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  )
}

export default function CreateListing() {
  const [tab, setTab] = React.useState<"create" | "submitted">("create")
  const [title, setTitle] = React.useState("Apple iPhone 13 — 128GB")
  const [category, setCategory] = React.useState("electronics")
  const [description, setDescription] = React.useState(
    "Apple iPhone 13 with 128GB storage in Midnight. Used carefully with a case and screen protector since day one. Includes original box and USB-C to Lightning cable."
  )
  const [price, setPrice] = React.useState("45000")
  const [condition, setCondition] = React.useState<(typeof conditions)[number]>("Like New")
  const [city, setCity] = React.useState<(typeof cities)[number]>("Dhaka")
  const [area, setArea] = React.useState("Dhanmondi")
  const [images, setImages] = React.useState<string[]>([])
  const [isDragging, setIsDragging] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const previewRef = React.useRef<HTMLElement>(null)

  const formattedPrice = price ? Number(price).toLocaleString("en-US") : ""

  const addFiles = (files: FileList | File[]) => {
    const accepted = Array.from(files)
      .filter((f) => ["image/jpeg", "image/png", "image/webp"].includes(f.type))
      .map((f) => URL.createObjectURL(f))
    setImages((prev) => [...prev, ...accepted].slice(0, MAX_IMAGES))
  }

  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index])
      return prev.filter((_, i) => i !== index)
    })
  }

  const moveImage = (index: number, direction: -1 | 1) => {
    setImages((prev) => {
      const next = [...prev]
      const target = index + direction
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: send the listing to your API
    setTab("submitted")
  }

  return (
    <main className="min-h-screen w-full bg-warm-ivory px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header */}
        <span className="inline-block rounded-full border border-burgundy/20 bg-burgundy/5 px-[13px] py-[2px] text-[10px] font-semibold uppercase leading-4 tracking-[0.08em] text-burgundy">
          Sell on Bechedaw
        </span>
        <h1 className="mt-3 text-4xl font-bold leading-[1.15] sm:text-5xl tracking-tight text-charcoal">
          List something
          <br />
          <span className="text-burgundy">worth discovering.</span>
        </h1>
        <p className="mt-5 text-sm text-charcoal/65 sm:text-base">Add your product details and help it find a new home.</p>

        {/* Tabs */}
        <div className="mt-5 flex gap-2" role="tablist">
          {(
            [
              { id: "create", label: "Create Listing" },
              { id: "submitted", label: "Submitted State" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                tab === t.id
                  ? "bg-burgundy text-white"
                  : "border border-burgundy/10 bg-white text-charcoal hover:bg-white/70"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "submitted" ? (
          <div className="mx-auto mt-8 max-w-xl rounded-2xl bg-white p-10 text-center shadow-sm">
            <CheckCircle2 className="mx-auto size-10 text-burgundy" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-charcoal">Listing submitted</h2>
            <p className="mx-auto mt-1.5 max-w-[300px] text-xs leading-5 text-charcoal/65">
              Your listing is pending approval. We&apos;ll let you know as soon as it goes live.
            </p>
            <button
              type="button"
              onClick={() => setTab("create")}
              className="mt-5 h-[34px] bg-burgundy px-5 text-[11px] font-bold text-white transition-colors hover:bg-burgundy/90"
            >
              Create another listing
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]"
          >
            <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            {/* Product images */}
            <Section
              title="Product Images"
              description="Upload clear photos of your item. The first photo will be used as your primary listing image."
            >
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  addFiles(e.dataTransfer.files)
                }}
                className={cn(
                  "flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-[#efa99a] bg-[#fff2ee] px-4 text-center transition-colors",
                  isDragging && "bg-[#ffe6df]"
                )}
              >
                <span className="flex size-9 items-center justify-center rounded-full border border-burgundy/10 bg-white text-charcoal/70">
                  <UploadCloud className="size-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold text-charcoal">
                  Drag &amp; drop product photos here, or{" "}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-medium underline underline-offset-2"
                  >
                    browse files
                  </button>
                </p>
                <p className="mt-1.5 text-xs text-charcoal/60">
                  Supports multiple images (JPG, PNG, WebP · up to {MAX_IMAGES} photos)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only"
                  aria-label="Upload product images"
                  onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files)
                    e.target.value = ""
                  }}
                />
              </div>

              {images.length > 0 && (
                <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {images.map((src, index) => (
                    <li
                      key={src}
                      className={cn(
                        "relative aspect-[4/3] overflow-hidden rounded-lg border",
                        index === 0 ? "border-burgundy" : "border-burgundy/10"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Product photo ${index + 1}`} className="h-full w-full object-cover" />
                      {index === 0 && (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-burgundy px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white">
                          Primary
                        </span>
                      )}
                      <div className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => moveImage(index, -1)}
                            aria-label="Move photo earlier"
                            className="flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm"
                          >
                            <ArrowLeft className="size-2.5" aria-hidden="true" />
                          </button>
                        )}
                        {index < images.length - 1 && (
                          <button
                            type="button"
                            onClick={() => moveImage(index, 1)}
                            aria-label="Move photo later"
                            className="flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm"
                          >
                            <ArrowRight className="size-2.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          aria-label="Remove photo"
                          className="ml-auto flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm"
                        >
                          <X className="size-2.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            {/* Product information */}
            <Section title="Product Information">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="title" className={labelClass}>
                    Product Title
                  </label>
                  <input
                    id="title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Apple iPhone 13"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="category" className={labelClass}>
                    Category
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={cn(fieldClass, "appearance-none bg-[length:10px] bg-[right_12px_center] bg-no-repeat")}
                    style={{
                      backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23555' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                    }}
                  >
                    {categories.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                </div>
                <div>
                  <label htmlFor="description" className={labelClass}>
                    Product Description
                  </label>
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your product..."
                    className={cn(fieldClass, "h-28 resize-none py-2.5 leading-6")}
                  />
                </div>
              </div>
            </Section>

            {/* Pricing & condition */}
            <Section title="Pricing & Condition">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="price" className={labelClass}>
                    Price (BDT)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-burgundy">
                      ৳
                    </span>
                    <input
                      id="price"
                      required
                      inputMode="numeric"
                      value={formattedPrice}
                      onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
                      placeholder="45,000"
                      className={cn(fieldClass, "pl-8")}
                    />
                  </div>
                </div>
                <fieldset>
                  <legend className={labelClass}>Condition</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {conditions.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCondition(c)}
                        aria-pressed={condition === c}
                        className={cn(
                          "h-10 rounded-lg border text-xs font-medium transition-colors",
                          condition === c
                            ? "border-burgundy/50 bg-[#ffe6df] text-burgundy"
                            : "border-burgundy/10 bg-white text-charcoal/65 hover:bg-warm-ivory"
                        )}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            </Section>

            {/* Location */}
            <Section title="Location">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="city" className={labelClass}>
                    City
                  </label>
                  <select
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value as (typeof cities)[number])}
                    className={cn(fieldClass, "appearance-none bg-[length:10px] bg-[right_12px_center] bg-no-repeat")}
                    style={{
                      backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23555' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                    }}
                  >
                    {cities.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="area" className={labelClass}>
                    Area / Location
                  </label>
                  <input
                    id="area"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g., Dhanmondi"
                    className={fieldClass}
                  />
                </div>
              </div>
            </Section>

            </div>

            {/* Sidebar: live preview and submit */}
            <aside className="rounded-2xl bg-white p-6 shadow-sm lg:sticky lg:top-24">
            {/* Listing preview */}
            <section ref={previewRef}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-medium text-charcoal">Listing Preview</h2>
                  <p className="mt-1 text-xs leading-5 text-charcoal/60">
                    How your product will appear in Browse Listings once approved.
                  </p>
                </div>
              </div>
              <span className="mb-4 inline-block rounded-full border border-burgundy/15 bg-[#ffe6df] px-3 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-burgundy">
                Pending Approval
              </span>

              <article className="w-full overflow-hidden rounded-xl border border-burgundy/10 bg-white">
                <div className="relative aspect-[4/3] bg-burgundy/5">
                  {images[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={images[0]} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-white text-charcoal">
                    <Heart className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div className="px-4 pt-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-medium leading-5 text-charcoal">{title || "Product title"}</h3>
                    <span className="mt-0.5 shrink-0 rounded-full bg-[#ffe6df] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-burgundy">
                      {condition}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-charcoal">৳{formattedPrice || "0"}</p>
                  <p className="mt-3 flex items-center gap-1.5 border-t border-burgundy/10 py-3 text-xs text-charcoal/70">
                    <MapPin className="size-3" aria-hidden="true" />
                    {city}
                    {area && <> &middot; {area}</>}
                  </p>
                </div>
              </article>
            </section>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-3 border-t border-burgundy/10 pt-6">
              <button
                type="submit"
                className="h-11 w-full bg-burgundy px-5 text-xs font-bold text-white transition-colors hover:bg-burgundy/90"
              >
                Submit for Approval
              </button>
              <button
                type="button"
                onClick={() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
                className="inline-flex h-11 w-full items-center justify-center gap-2 border border-burgundy/40 bg-white px-5 text-xs font-semibold text-charcoal transition-colors hover:bg-burgundy/5 lg:hidden"
              >
                <Eye className="size-3.5" aria-hidden="true" />
                Preview Listing
              </button>
            </div>
            </aside>
          </form>
        )}
      </div>
    </main>
  )
}