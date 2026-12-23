"use client"

import * as React from "react"
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Heart,
  MapPin,
  UploadCloud,
  X,
  CheckCircle2,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  createListing,
  uploadListingImage,
  fetchCategories,
  type CategorySummary,
  type CreateListingRequest,
} from "@/lib/api/seller"
import {
  CONDITION_OPTIONS,
  formatConditionLabel,
  type Condition,
} from "@/lib/conditions"
import { CITIES } from "@/lib/locations"

const MAX_IMAGES = 5
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]

/** Browser-compatible base64 encoder (no Node.js Buffer dependency). */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = ""
  const bytes = new Uint8Array(buffer)
  const len = bytes.byteLength
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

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

type ImageState = {
  /** Object URL used for local preview only. Never submitted to the backend. */
  preview: string
  /** Original File object for upload. */
  file: File
  /** Upload status: "idle" | "uploading" | "done" | "error" */
  status: "idle" | "uploading" | "done" | "error"
  /** Cloudinary secure_url once uploaded. */
  secure_url?: string
  /** Error message if upload failed. */
  error?: string
}

export default function CreateListing() {
  const [title, setTitle] = React.useState("")
  const [categoryId, setCategoryId] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [price, setPrice] = React.useState("")
  const [condition, setCondition] = React.useState<Condition>("like_new")
  const [city, setCity] = React.useState<typeof CITIES[number]>("Dhaka")
  const [area, setArea] = React.useState("")
  const [images, setImages] = React.useState<ImageState[]>([])
  const [isDragging, setIsDragging] = React.useState(false)
  const [categories, setCategories] = React.useState<CategorySummary[]>([])
  const [categoriesStatus, setCategoriesStatus] = React.useState<"idle" | "loading" | "done" | "error">("loading")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [showSuccess, setShowSuccess] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const previewRef = React.useRef<HTMLElement>(null)
  const submittingRef = React.useRef(false)

  /** While a submission is in flight, every form interaction is locked. */
  const formLocked = isSubmitting

  const formattedPrice = price ? Number(price).toLocaleString("en-US") : ""

  // Load real categories on page load.
  React.useEffect(() => {
    let cancelled = false
    async function loadCategories() {
      setCategoriesStatus("loading")
      try {
        const res = await fetchCategories()
        // Ignore stale responses from an unmounted/remounted effect (React
        // StrictMode runs effects twice). A cancelled request must never
        // overwrite the status set by the active request.
        if (cancelled) return
        if (!res.body.success) {
          setCategoriesStatus("error")
          return
        }
        const loaded = res.body.data
        setCategories(loaded)
        setCategoriesStatus("done")
        // Drop a stale selection if it no longer exists in the fresh list.
        setCategoryId((prev) =>
          prev && !loaded.some((c) => c.id === prev) ? "" : prev,
        )
      } catch {
        if (!cancelled) setCategoriesStatus("error")
      }
    }
    loadCategories()
    return () => {
      cancelled = true
    }
  }, [])

  // Revoke all object URLs on unmount to avoid memory leaks.
  React.useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.preview))
    }
  }, [images])

  const addFiles = (files: FileList | File[]) => {
    if (formLocked) return
    const accepted: ImageState[] = Array.from(files)
      .filter((f) => ALLOWED_IMAGE_TYPES.includes(f.type))
      .filter((f) => f.size > 0 && f.size <= MAX_IMAGE_BYTES)
      .map((f) => ({
        preview: URL.createObjectURL(f),
        file: f,
        status: "idle" as const,
      }))

    setImages((prev) => {
      const next = [...prev, ...accepted].slice(0, MAX_IMAGES)
      return next
    })
  }

  const removeImage = (index: number) => {
    if (formLocked) return
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const moveImage = (index: number, direction: -1 | 1) => {
    if (formLocked) return
    setImages((prev) => {
      const next = [...prev]
      const target = index + direction
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const isCategoryValid = React.useMemo(() => {
    if (!categories.length) return false
    return categories.some((c) => c.id === categoryId)
  }, [categories, categoryId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Prevent duplicate submissions.
    if (submittingRef.current) return
    if (isSubmitting) return

    // Categories must be loaded before submission.
    if (categoriesStatus !== "done") {
      setSubmitError("Categories are still loading. Please wait before submitting.")
      return
    }

    // Validate all fields.
    const titleTrimmed = title.trim()
    if (titleTrimmed.length < 3 || titleTrimmed.length > 100) {
      setSubmitError("Title must be between 3 and 100 characters.")
      return
    }

    const descriptionTrimmed = description.trim()
    if (descriptionTrimmed.length < 10 || descriptionTrimmed.length > 2000) {
      setSubmitError("Description must be between 10 and 2000 characters.")
      return
    }

    const priceNum = Number(price.replace(/,/g, ""))
    if (!Number.isInteger(priceNum) || priceNum <= 0) {
      setSubmitError("Price must be a valid integer greater than zero.")
      return
    }

    if (!isCategoryValid) {
      setSubmitError("Please select a valid category.")
      return
    }

    const location = area.trim()
      ? `${city.trim()}, ${area.trim()}`
      : city.trim()
    if (location.length > 200) {
      setSubmitError("Location must not exceed 200 characters.")
      return
    }

    if (images.length === 0) {
      setSubmitError("At least one product image is required.")
      return
    }

    setSubmitError(null)
    setIsSubmitting(true)
    submittingRef.current = true

    try {
      // Upload selected images individually.
      const imageUrls: string[] = []
      const filesToUpload = images.filter((img) => img.status !== "done")

      for (let i = 0; i < filesToUpload.length; i++) {
        const img = filesToUpload[i]
        setImages((prev) =>
          prev.map((p) => (p === img ? { ...p, status: "uploading" } : p)),
        )

        const dataUrl = `data:${img.file.type};base64,${arrayBufferToBase64(await img.file.arrayBuffer())}`
        const res = await uploadListingImage(dataUrl)

        if (!res.body.success) {
          const msg = res.body.message ?? "Image upload failed."
          setImages((prev) =>
            prev.map((p) => (p === img ? { ...p, status: "error", error: msg } : p)),
          )
          setSubmitError(`Image upload failed: ${msg}`)
          submittingRef.current = false
          return
        }
        if (res.status !== 200) {
          setImages((prev) =>
            prev.map((p) => (p === img ? { ...p, status: "error", error: "Image upload failed." } : p)),
          )
          setSubmitError("Image upload failed.")
          submittingRef.current = false
          return
        }

        const uploadData = res.body as { data: { secure_url: string } }
        imageUrls.push(uploadData.data.secure_url)

        setImages((prev) =>
          prev.map((p) => (p === img ? { ...p, status: "done", secure_url: uploadData.data.secure_url } : p)),
        )
      }

      const payload: CreateListingRequest = {
        categoryId,
        title: titleTrimmed,
        description: descriptionTrimmed,
        price: priceNum,
        condition,
        images: imageUrls,
        location,
      }

      const res = await createListing(payload)

      if (!res.body.success) {
        const msg = res.body.message ?? "Failed to create listing."
        setSubmitError(msg)
        submittingRef.current = false
        return
      }
      if (res.status !== 201) {
        setSubmitError("Failed to create listing.")
        submittingRef.current = false
        return
      }

      setShowSuccess(true)
    } catch {
      setSubmitError("We couldn't reach the Bechedaw server. Please try again.")
      submittingRef.current = false
    } finally {
      setIsSubmitting(false)
      submittingRef.current = false
    }
  }

  const handleReset = () => {
    setShowSuccess(false)
    setSubmitError(null)
    setTitle("")
    setDescription("")
    setPrice("")
    setCondition("like_new")
    setCity("Dhaka")
    setArea("")
    setImages((prev) => {
      prev.forEach((img) => URL.revokeObjectURL(img.preview))
      return []
    })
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
        <p className="mt-5 text-sm text-charcoal/65 sm:text-base">
          Add your product details and help it find a new home.
        </p>

        {submitError && (
          <div className="mt-5 rounded-xl border border-burgundy/20 bg-[#fff2ee] px-4 py-3">
            <p className="text-sm text-burgundy">{submitError}</p>
          </div>
        )}

        {showSuccess ? (
          <div className="mx-auto mt-8 max-w-xl rounded-2xl bg-white p-10 text-center shadow-sm">
            <CheckCircle2 className="mx-auto size-10 text-burgundy" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-charcoal">Listing submitted</h2>
            <p className="mx-auto mt-1.5 max-w-[300px] text-xs leading-5 text-charcoal/65">
              Your listing is pending approval. We&apos;ll let you know as soon as it goes live.
            </p>
            <button
              type="button"
              onClick={handleReset}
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
                  onDragLeave={() => {
                    setIsDragging(false)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDragging(false)
                    addFiles(e.dataTransfer.files)
                  }}
                  className={cn(
                    "flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-[#efa99a] bg-[#fff2ee] px-4 text-center transition-colors",
                    isDragging && "bg-[#ffe6df]",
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
                      disabled={formLocked}
                      className="font-medium underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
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
                    disabled={formLocked}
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
                    {images.map((img, index) => (
                      <li
                        key={img.preview}
                        className={cn(
                          "relative aspect-[4/3] overflow-hidden rounded-lg border",
                          index === 0 ? "border-burgundy" : "border-burgundy/10",
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.preview} alt={`Product photo ${index + 1}`} className="h-full w-full object-cover" />
                        {index === 0 && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-burgundy px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white">
                            Primary
                          </span>
                        )}
                        {img.status === "uploading" && (
                          <span className="absolute left-1.5 bottom-1.5 rounded-full bg-white px-2 py-0.5 text-[8px] font-bold text-burgundy shadow-sm">
                            Uploading…
                          </span>
                        )}
                        {img.status === "error" && (
                          <span className="absolute left-1.5 bottom-1.5 rounded-full bg-[#fff2ee] px-2 py-0.5 text-[8px] font-bold text-destructive shadow-sm">
                            Upload failed
                          </span>
                        )}
                        <div className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1">
                          {index > 0 && (
                            <button
                              type="button"
                              onClick={() => moveImage(index, -1)}
                              disabled={formLocked}
                              aria-label="Move photo earlier"
                              className="flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <ArrowLeft className="size-2.5" aria-hidden="true" />
                            </button>
                          )}
                          {index < images.length - 1 && (
                            <button
                              type="button"
                              onClick={() => moveImage(index, 1)}
                              disabled={formLocked}
                              aria-label="Move photo later"
                              className="flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <ArrowRight className="size-2.5" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            disabled={formLocked}
                            aria-label="Remove photo"
                            className="ml-auto flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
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
                        disabled={formLocked}
                        placeholder="e.g., Apple iPhone 13"
                        className={cn(fieldClass, "disabled:cursor-not-allowed disabled:bg-warm-ivory/60 disabled:text-charcoal/60")}
                      />
                    </div>
                    <div>
                      <label htmlFor="category" className={labelClass}>
                        Category
                      </label>
                      <select
                        id="category"
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        disabled={formLocked}
                        className={cn(fieldClass, "appearance-none bg-[length:10px] bg-[right_12px_center] bg-no-repeat disabled:cursor-not-allowed disabled:bg-warm-ivory/60 disabled:text-charcoal/60")}
                        style={{
                          backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23555' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                        }}
                      >
                        {categoriesStatus === "loading" ? (
                          <option disabled value="">
                            <Loader2 className="mr-1 size-4 animate-spin" /> Loading categories…
                          </option>
                        ) : categoriesStatus === "error" ? (
                          <option disabled value="">Failed to load categories</option>
                        ) : (
                          <>
                            <option disabled value="">Select a category</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </>
                        )}
                      </select>
                      {categoriesStatus === "error" && (
                        <p className="mt-1 text-xs text-destructive">
                          We couldn&apos;t load categories. Refresh the page and try again.
                        </p>
                      )}
                      {!categoryId && categoriesStatus === "done" && (
                        <p className="mt-1 text-xs text-destructive">Please select a category.</p>
                      )}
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
                      disabled={formLocked}
                      placeholder="Describe your product..."
                      className={cn(fieldClass, "h-28 resize-none py-2.5 leading-6 disabled:cursor-not-allowed disabled:bg-warm-ivory/60 disabled:text-charcoal/60")}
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
                        value={price}
                        onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
                        disabled={formLocked}
                        placeholder="45,000"
                        className={cn(fieldClass, "pl-8 disabled:cursor-not-allowed disabled:bg-warm-ivory/60 disabled:text-charcoal/60")}
                      />
                    </div>
                  </div>
                  <fieldset>
                    <legend className={labelClass}>Condition</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {CONDITION_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setCondition(option.value)}
                          aria-pressed={condition === option.value}
                          disabled={formLocked}
                          className={cn(
                            "h-10 rounded-lg border text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                            condition === option.value
                              ? "border-burgundy/50 bg-[#ffe6df] text-burgundy"
                              : "border-burgundy/10 bg-white text-charcoal/65 hover:bg-warm-ivory",
                          )}
                        >
                          {option.label}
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
                      onChange={(e) => setCity(e.target.value as typeof CITIES[number])}
                      disabled={formLocked}
                      className={cn(fieldClass, "appearance-none bg-[length:10px] bg-[right_12px_center] bg-no-repeat disabled:cursor-not-allowed disabled:bg-warm-ivory/60 disabled:text-charcoal/60")}
                      style={{
                        backgroundImage:
                          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23555' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                      }}
                    >
                      {CITIES.map((c) => (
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
                      disabled={formLocked}
                      placeholder="e.g., Dhanmondi"
                      className={cn(fieldClass, "disabled:cursor-not-allowed disabled:bg-warm-ivory/60 disabled:text-charcoal/60")}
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
                      <img src={images[0].preview} alt="" className="h-full w-full object-cover" />
                    )}
                    <span className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-white text-charcoal">
                      <Heart className="size-3.5" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="px-4 pt-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-medium leading-5 text-charcoal">
                        {title || "Product title"}
                      </h3>
                      <span className="mt-0.5 shrink-0 rounded-full bg-[#ffe6df] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-burgundy">
                        {formatConditionLabel(condition)}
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
                  disabled={isSubmitting || categoriesStatus !== "done"}
                  aria-busy={isSubmitting}
                  className={cn(
                    "inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap px-5 text-xs font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2",
                    isSubmitting || categoriesStatus !== "done"
                      ? "cursor-not-allowed bg-burgundy/40"
                      : "bg-burgundy hover:bg-burgundy/90",
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
                      Submitting…
                    </>
                  ) : (
                    "Submit for Approval"
                  )}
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
