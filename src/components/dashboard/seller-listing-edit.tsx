"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  ImageOff,
  Loader2,
  MapPin,
  UploadCloud,
  X,
} from "lucide-react"
import {
  fetchCategories,
  updateSellerListing,
  uploadListingImage,
  type CategorySummary,
  type SellerListingCondition,
  type SellerListingDetail,
  type UpdateListingRequest,
} from "@/lib/api/seller"
import { CONDITION_OPTIONS } from "@/lib/conditions"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"
import { StatusPill } from "@/components/dashboard/status-pill"

const MAX_IMAGES = 5
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const fieldClass =
  "h-11 w-full rounded-xl border border-burgundy/10 bg-white px-3.5 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/40 focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10 disabled:cursor-not-allowed disabled:bg-warm-ivory/60 disabled:text-charcoal/60"

const labelClass = "mb-1.5 block text-xs font-semibold text-charcoal"

const selectBackgroundStyle = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23555' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
} as const

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date)
}

/** Browser-compatible base64 encoder (no Node.js Buffer dependency). */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = ""
  const bytes = new Uint8Array(buffer)
  const len = bytes.byteLength
  for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

interface PendingImage {
  /** Object URL for local preview only. Never submitted to the backend. */
  preview: string
  file: File
  status: "idle" | "uploading" | "error"
  error?: string
}

const STATUS_NOTES: Record<
  SellerListingDetail["status"],
  { tone: "info" | "warn" | "danger" | "muted"; title: string; body: string }
> = {
  pending: {
    tone: "info",
    title: "This listing is awaiting admin approval",
    body: "Saving your changes updates the pending submission. It becomes public only after an admin approves it.",
  },
  active: {
    tone: "warn",
    title: "This listing is live",
    body: "Changes you save are visible to buyers immediately. Price and photo edits apply straight away.",
  },
  rejected: {
    tone: "danger",
    title: "This listing was rejected",
    body: "Saving your changes resubmits it for admin review as a new pending submission. The rejection reason is cleared.",
  },
  sold: {
    tone: "muted",
    title: "This listing is sold",
    body: "A sold listing is kept as a historical record for its orders, so it can no longer be edited.",
  },
  removed: {
    tone: "danger",
    title: "This listing was removed by an administrator",
    body: "Removed listings are kept as records but can no longer be edited or relisted.",
  },
}

const TONE_CLASSES: Record<"info" | "warn" | "danger" | "muted", string> = {
  info: "border-burgundy/15 bg-white",
  warn: "border-peach/50 bg-[#FFF1EA]",
  danger: "border-burgundy/25 bg-[#fff2ee]",
  muted: "border-charcoal/10 bg-warm-ivory",
}

export function SellerListingEdit({ listing }: { listing: SellerListingDetail }) {
  const router = useRouter()
  // Both are terminal, non-editable states on the backend: a sold listing is a
  // historical order record and a removed listing is a final moderation outcome
  // (PATCH /api/v1/listings/:id rejects both).
  const isLocked = listing.status === "sold" || listing.status === "removed"
  const isSold = listing.status === "sold"
  // Critical fields are locked when there are confirmed/shipped orders in progress.
  const hasInProgressOrders = listing.hasInProgressOrders === true
  const note = STATUS_NOTES[listing.status]

  const [title, setTitle] = React.useState(listing.title)
  const [description, setDescription] = React.useState(listing.description)
  const [price, setPrice] = React.useState(String(listing.price))
  const [categoryId, setCategoryId] = React.useState(listing.categoryId)
  const [condition, setCondition] = React.useState<SellerListingCondition>(listing.condition)
  const [location, setLocation] = React.useState(listing.location ?? "")

  const [keptImages, setKeptImages] = React.useState<string[]>(listing.images)
  const [pendingImages, setPendingImages] = React.useState<PendingImage[]>([])
  const [isDragging, setIsDragging] = React.useState(false)

  const [categories, setCategories] = React.useState<CategorySummary[]>([])
  const [categoriesStatus, setCategoriesStatus] = React.useState<
    "loading" | "done" | "error"
  >("loading")

  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [savedStatus, setSavedStatus] = React.useState<SellerListingDetail["status"] | null>(
    null,
  )

  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const submittingRef = React.useRef(false)

  // Load real categories for the dropdown (same source as Create Listing).
  React.useEffect(() => {
    let cancelled = false
    async function loadCategories() {
      try {
        const res = await fetchCategories()
        if (cancelled) return
        if (!res.body.success) {
          setCategoriesStatus("error")
          return
        }
        setCategories(res.body.data)
        setCategoriesStatus("done")
      } catch {
        if (!cancelled) setCategoriesStatus("error")
      }
    }
    void loadCategories()
    return () => {
      cancelled = true
    }
  }, [])

  // Release object URLs when previews are discarded.
  React.useEffect(() => {
    return () => {
      pendingImages.forEach((image) => URL.revokeObjectURL(image.preview))
    }
  }, [pendingImages])

  const totalImages = keptImages.length + pendingImages.length

  const addFiles = (files: FileList | File[]) => {
    const room = MAX_IMAGES - totalImages
    if (room <= 0) return

    const accepted: PendingImage[] = Array.from(files)
      .filter((file) => ALLOWED_IMAGE_TYPES.includes(file.type))
      .filter((file) => file.size > 0 && file.size <= MAX_IMAGE_BYTES)
      .slice(0, room)
      .map((file) => ({
        preview: URL.createObjectURL(file),
        file,
        status: "idle" as const,
      }))

    setPendingImages((prev) => [...prev, ...accepted].slice(0, room))
  }

  const removePending = (index: number) => {
    setPendingImages((prev) => {
      URL.revokeObjectURL(prev[index].preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= totalImages) return

    // Kept (already uploaded) images occupy the first slots, then pending ones.
    if (index < keptImages.length) {
      if (target >= keptImages.length) return
      setKeptImages((prev) => {
        const next = [...prev]
        ;[next[index], next[target]] = [next[target], next[index]]
        return next
      })
      return
    }
    const pendingIndex = index - keptImages.length
    const pendingTarget = target - keptImages.length
    setPendingImages((prev) => {
      const next = [...prev]
      ;[next[pendingIndex], next[pendingTarget]] = [next[pendingTarget], next[pendingIndex]]
      return next
    })
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (submittingRef.current || isSubmitting || isLocked) return

    if (categoriesStatus !== "done") {
      setSubmitError("Categories are still loading. Please wait before saving.")
      return
    }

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

    const priceNumber = Number(price.replace(/,/g, ""))
    // Mirrors the backend rule (price ≥ 1) so sellers get a clear message
    // instead of a generic validation failure from the server.
    if (!Number.isInteger(priceNumber) || priceNumber < 1) {
      setSubmitError("Price must be a whole number of BDT, at least ৳1.")
      return
    }

    if (!categories.some((category) => category.id === categoryId)) {
      setSubmitError("Please select a valid category.")
      return
    }

    const locationTrimmed = location.trim()
    if (locationTrimmed.length > 200) {
      setSubmitError("Location must be 200 characters or fewer.")
      return
    }

    if (totalImages === 0) {
      setSubmitError("At least one product image is required.")
      return
    }

    setSubmitError(null)
    setIsSubmitting(true)
    submittingRef.current = true

    try {
      // Upload any newly added photos with the existing listing upload route.
      const uploadedUrls: string[] = []
      for (let index = 0; index < pendingImages.length; index += 1) {
        const image = pendingImages[index]
        if (image.status === "error") {
          setSubmitError("Remove the failed photo or try uploading it again.")
          return
        }

        setPendingImages((prev) =>
          prev.map((item, i) => (i === index ? { ...item, status: "uploading" } : item)),
        )

        const dataUrl = `data:${image.file.type};base64,${arrayBufferToBase64(
          await image.file.arrayBuffer(),
        )}`
        const res = await uploadListingImage(dataUrl)

        if (!res.body.success || res.status !== 200) {
          const message = res.body.success
            ? "Image upload failed."
            : (res.body.message ?? "Image upload failed.")
          setPendingImages((prev) =>
            prev.map((item, i) =>
              i === index ? { ...item, status: "error", error: message } : item,
            ),
          )
          setSubmitError(`Image upload failed: ${message}`)
          return
        }

        uploadedUrls.push(res.body.data.secure_url)
        setPendingImages((prev) =>
          prev.map((item, i) => (i === index ? { ...item, status: "idle" } : item)),
        )
      }

      const payload: UpdateListingRequest = {
        title: titleTrimmed,
        description: descriptionTrimmed,
        price: priceNumber,
        categoryId,
        condition,
        images: [...keptImages, ...uploadedUrls],
        location: locationTrimmed,
      }

      const res = await updateSellerListing(listing.id, payload)

      if (!res.body.success) {
        setSubmitError(res.body.message || "We couldn't save your changes.")
        return
      }

      // Backend may move a rejected listing back to `pending`; mirror it here.
      const nextStatus = res.body.data?.status ?? listing.status
      setSavedStatus(nextStatus)
      setKeptImages(res.body.data?.images ?? payload.images ?? [])
      setPendingImages((prev) => {
        prev.forEach((image) => URL.revokeObjectURL(image.preview))
        return []
      })
      router.refresh()
    } catch {
      setSubmitError("We couldn't reach the Bechedaw server. Please try again.")
    } finally {
      setIsSubmitting(false)
      submittingRef.current = false
    }
  }

  const fieldDisabled = isSubmitting || isLocked
  // Critical fields are additionally locked when in-progress orders exist.
  const criticalFieldsDisabled = fieldDisabled || hasInProgressOrders

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/dashboard/seller/listings"
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal/60 transition-colors hover:text-burgundy",
              focusRing,
            )}
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to My Listings
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]">
            Edit Listing
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-charcoal/60">
            Update the details of your listing. Listing ID{" "}
            <span className="font-mono text-[11px] text-charcoal/50">{listing.id}</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <StatusPill status={listing.status} />
          <span className="text-xs text-charcoal/50">
            Listed {formatDate(listing.createdAt)}
          </span>
        </div>
      </header>

      {/* Status explanation */}
      <div
        className={cn(
          "flex items-start gap-3 rounded-2xl border px-4 py-3.5",
          TONE_CLASSES[note.tone],
        )}
      >
        {note.tone === "muted" ? (
          <Clock3 className="mt-0.5 size-4 shrink-0 text-charcoal/50" aria-hidden="true" />
        ) : (
          <AlertCircle
            className={cn(
              "mt-0.5 size-4 shrink-0",
              note.tone === "warn" ? "text-burgundy/70" : "text-burgundy",
            )}
            aria-hidden="true"
          />
        )}
        <div>
          <p className="text-sm font-semibold text-charcoal">{note.title}</p>
          <p className="mt-0.5 text-xs leading-5 text-charcoal/65">{note.body}</p>
          {listing.status === "rejected" && listing.rejectionReason && (
            <p className="mt-1.5 text-xs leading-5 text-burgundy">
              Admin feedback: {listing.rejectionReason}
            </p>
          )}
        </div>
      </div>

      {/* Success */}
      {savedStatus && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-burgundy/20 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-charcoal">Listing updated</p>
              <p className="mt-0.5 text-xs leading-5 text-charcoal/65">
                {savedStatus === "pending"
                  ? "Your changes were saved and the listing is waiting for admin approval."
                  : savedStatus === "active"
                    ? "Your changes are live on the marketplace."
                    : "Your changes were saved."}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              href="/dashboard/seller/listings"
              className={cn(
                "inline-flex h-9 items-center justify-center rounded-lg border border-charcoal/15 bg-white px-3.5 text-xs font-semibold text-charcoal hover:bg-warm-ivory",
                focusRing,
              )}
            >
              My Listings
            </Link>
            {savedStatus === "active" && (
              <Link
                href="/browse"
                className={cn(
                  "inline-flex h-9 items-center justify-center rounded-lg bg-burgundy px-3.5 text-xs font-semibold text-white hover:bg-burgundy/90",
                  focusRing,
                )}
              >
                View marketplace
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Errors */}
      {submitError && (
        <div role="alert" className="rounded-xl border border-burgundy/20 bg-[#fff2ee] px-4 py-3">
          <p className="text-sm text-burgundy">{submitError}</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="space-y-6">
          {/* Images */}
          <section className="rounded-2xl border border-burgundy/10 bg-white p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-charcoal">Product Images</h2>
              <p className="mt-1 text-xs leading-5 text-charcoal/60">
                The first photo is the primary listing image. Up to {MAX_IMAGES} photos.
              </p>
            </div>

            {/* 2 columns on small phones keeps preview + controls usable;
                3 columns on larger phones, 5 from sm up. */}
            {totalImages > 0 ? (
              <ul className="mb-4 grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-5">
                {keptImages.map((src, index) => (
                  <li
                    key={`kept-${src}-${index}`}
                    className={cn(
                      "relative aspect-[4/3] overflow-hidden rounded-lg border",
                      index === 0 ? "border-burgundy" : "border-burgundy/10",
                    )}
                  >
                    <Image
                      src={src}
                      alt={`Listing photo ${index + 1}`}
                      fill
                      sizes="120px"
                      unoptimized
                      className="object-cover"
                    />
                    {index === 0 && (
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-burgundy px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white">
                        Primary
                      </span>
                    )}
                    {!isLocked && (
                      <div className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => moveImage(index, -1)}
                            aria-label="Move photo earlier"
                            className={cn(
                              "flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm hover:text-burgundy",
                              focusRing,
                            )}
                          >
                            <ArrowLeft className="size-2.5" aria-hidden="true" />
                          </button>
                        )}
                        {index < totalImages - 1 && (
                          <button
                            type="button"
                            onClick={() => moveImage(index, 1)}
                            aria-label="Move photo later"
                            className={cn(
                              "flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm hover:text-burgundy",
                              focusRing,
                            )}
                          >
                            <ArrowRight className="size-2.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setKeptImages((prev) => prev.filter((_, i) => i !== index))
                          }
                          aria-label="Remove photo"
                          className={cn(
                            "ml-auto flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm hover:text-burgundy",
                            focusRing,
                          )}
                        >
                          <X className="size-2.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </li>
                ))}

                {pendingImages.map((image, pendingIndex) => {
                  const index = keptImages.length + pendingIndex
                  return (
                    <li
                      key={image.preview}
                      className={cn(
                        "relative aspect-[4/3] overflow-hidden rounded-lg border",
                        index === 0 ? "border-burgundy" : "border-burgundy/10",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.preview}
                        alt={`New photo ${pendingIndex + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-charcoal/75 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white">
                        New
                      </span>
                      {image.status === "uploading" && (
                        <span className="absolute left-1.5 bottom-1.5 rounded-full bg-white px-2 py-0.5 text-[8px] font-bold text-burgundy shadow-sm">
                          Uploading…
                        </span>
                      )}
                      {image.status === "error" && (
                        <span className="absolute left-1.5 bottom-1.5 rounded-full bg-[#fff2ee] px-2 py-0.5 text-[8px] font-bold text-destructive shadow-sm">
                          Upload failed
                        </span>
                      )}
                      <div className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => moveImage(index, -1)}
                            aria-label="Move photo earlier"
                            className={cn(
                              "flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm hover:text-burgundy",
                              focusRing,
                            )}
                          >
                            <ArrowLeft className="size-2.5" aria-hidden="true" />
                          </button>
                        )}
                        {index < totalImages - 1 && (
                          <button
                            type="button"
                            onClick={() => moveImage(index, 1)}
                            aria-label="Move photo later"
                            className={cn(
                              "flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm hover:text-burgundy",
                              focusRing,
                            )}
                          >
                            <ArrowRight className="size-2.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removePending(pendingIndex)}
                          aria-label="Remove photo"
                          className={cn(
                            "ml-auto flex size-5 items-center justify-center rounded-full bg-white text-charcoal shadow-sm hover:text-burgundy",
                            focusRing,
                          )}
                        >
                          <X className="size-2.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-dashed border-burgundy/20 bg-warm-ivory/50 px-3 py-2.5 text-xs text-charcoal/60">
                <ImageOff className="size-3.5 shrink-0" aria-hidden="true" />
                This listing has no photos. Add at least one before saving.
              </div>
            )}

            {!isLocked && !hasInProgressOrders && totalImages < MAX_IMAGES && (
              <>
                <div
                  onDragOver={(event) => {
                    event.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault()
                    setIsDragging(false)
                    addFiles(event.dataTransfer.files)
                  }}
                  className={cn(
                    "flex h-32 flex-col items-center justify-center rounded-xl border border-dashed border-[#efa99a] bg-[#fff2ee] px-4 text-center transition-colors",
                    isDragging && "bg-[#ffe6df]",
                  )}
                >
                  <span className="flex size-8 items-center justify-center rounded-full border border-burgundy/10 bg-white text-charcoal/70">
                    <UploadCloud className="size-4" aria-hidden="true" />
                  </span>
                  <p className="mt-2 text-xs font-semibold text-charcoal">
                    Drag &amp; drop photos, or{" "}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="font-medium underline underline-offset-2"
                    >
                      browse files
                    </button>
                  </p>
                  <p className="mt-1 text-[11px] text-charcoal/60">
                    JPG, PNG or WebP · up to 2 MB each
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    aria-label="Add product images"
                    onChange={(event) => {
                      if (event.target.files) addFiles(event.target.files)
                      event.target.value = ""
                    }}
                  />
                </div>
              </>
            )}
            {hasInProgressOrders && !isLocked && (
              <div className="mt-4 rounded-xl border border-burgundy/20 bg-[#fff2ee] p-3 text-center">
                <AlertCircle className="mx-auto size-5 text-burgundy/70" aria-hidden="true" />
                <p className="mt-1.5 text-xs text-burgundy/80">
                  Image changes are locked because this listing has confirmed or
                  shipped orders in progress. Non-critical fields (category,
                  condition, location) can still be edited.
                </p>
              </div>
            )}
          </section>

          {/* Details */}
          <section className="rounded-2xl border border-burgundy/10 bg-white p-5 sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-charcoal">Listing Details</h2>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-title" className={labelClass}>
                    Product Title
                    {hasInProgressOrders && (
                      <span className="ml-1 text-[10px] font-normal text-burgundy/70" aria-hidden="true">
                        (locked — in-progress orders)
                      </span>
                    )}
                  </label>
                  <input
                    id="edit-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={100}
                    disabled={criticalFieldsDisabled}
                    placeholder="e.g., Apple iPhone 13"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="edit-category" className={labelClass}>
                    Category
                  </label>
                  <select
                    id="edit-category"
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    disabled={fieldDisabled || categoriesStatus === "loading"}
                    className={cn(fieldClass, "appearance-none bg-[length:10px] bg-[right_12px_center] bg-no-repeat")}
                    style={selectBackgroundStyle}
                  >
                    {categoriesStatus === "loading" ? (
                      <option value={categoryId}>Loading categories…</option>
                    ) : categoriesStatus === "error" ? (
                      <option value={categoryId}>Categories unavailable</option>
                    ) : (
                      <>
                        {categories.every((category) => category.id !== categoryId) && (
                          <option value={categoryId}>Current category</option>
                        )}
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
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
                </div>
              </div>

              <div>
                <label htmlFor="edit-description" className={labelClass}>
                  Product Description
                  {hasInProgressOrders && (
                    <span className="ml-1 text-[10px] font-normal text-burgundy/70" aria-hidden="true">
                      (locked — in-progress orders)
                    </span>
                  )}
                </label>
                <textarea
                  id="edit-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={2000}
                  disabled={criticalFieldsDisabled}
                  placeholder="Describe your product…"
                  className={cn(fieldClass, "h-32 resize-none py-2.5 leading-6")}
                />
                <p className="mt-1 text-[11px] text-charcoal/50">
                  {description.trim().length} / 2000 characters
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-price" className={labelClass}>
                    Price (BDT)
                    {hasInProgressOrders && (
                      <span className="ml-1 text-[10px] font-normal text-burgundy/70" aria-hidden="true">
                        (locked — in-progress orders)
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-burgundy">
                      ৳
                    </span>
                    <input
                      id="edit-price"
                      inputMode="numeric"
                      value={price}
                      onChange={(event) =>
                        setPrice(event.target.value.replace(/[^\d]/g, ""))
                      }
                      disabled={criticalFieldsDisabled}
                      placeholder="45000"
                      className={cn(fieldClass, "pl-8")}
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
                        disabled={fieldDisabled}
                        className={cn(
                          "h-11 rounded-lg border text-xs font-medium transition-colors disabled:cursor-not-allowed",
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

              <div>
                <label htmlFor="edit-location" className={labelClass}>
                  Location
                </label>
                <input
                  id="edit-location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  maxLength={200}
                  disabled={fieldDisabled}
                  placeholder="e.g., Dhaka, Dhanmondi"
                  className={fieldClass}
                />
                <p className="mt-1 text-[11px] text-charcoal/50">
                  Shown on the listing so buyers know where the item is.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 rounded-2xl border border-burgundy/10 bg-white p-5 lg:sticky lg:top-24">
          <div>
            <h2 className="text-base font-semibold text-charcoal">Preview</h2>
            <p className="mt-1 text-xs leading-5 text-charcoal/60">
              How buyers will see the listing once it is approved.
            </p>
          </div>

          <article className="overflow-hidden rounded-xl border border-burgundy/10 bg-white">
            <div className="relative aspect-[4/3] bg-burgundy/5">
              {(keptImages[0] ?? pendingImages[0]?.preview) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={keptImages[0] ?? pendingImages[0]?.preview}
                  alt=""
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="px-4 pb-4 pt-3">
              <h3 className="truncate text-sm font-medium text-charcoal">
                {title.trim() || "Product title"}
              </h3>
              <p className="mt-1.5 text-sm font-semibold text-burgundy">
                {formatPrice(Number(price.replace(/,/g, "")) || 0, "BDT")}
              </p>
              {location.trim() && (
                <p className="mt-2 flex items-center gap-1.5 border-t border-burgundy/10 pt-2.5 text-xs text-charcoal/70">
                  <MapPin className="size-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{location.trim()}</span>
                </p>
              )}
            </div>
          </article>

          <div className="flex flex-col gap-2.5 border-t border-burgundy/10 pt-4">
            <button
              type="submit"
              disabled={fieldDisabled || categoriesStatus !== "done"}
              className={cn(
                "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold text-white transition-colors",
                fieldDisabled || categoriesStatus !== "done"
                  ? "cursor-not-allowed bg-burgundy/40"
                  : "bg-burgundy hover:bg-burgundy/90",
                focusRing,
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : isSold ? (
                "Sold listings can't be edited"
              ) : isLocked ? (
                "Removed listings can't be edited"
              ) : (
                "Save Changes"
              )}
            </button>
            <Link
              href="/dashboard/seller/listings"
              className={cn(
                "inline-flex h-11 w-full items-center justify-center rounded-xl border border-burgundy/20 bg-white text-xs font-semibold text-charcoal transition-colors hover:bg-warm-ivory hover:text-burgundy",
                focusRing,
              )}
            >
              Cancel
            </Link>
          </div>
        </aside>
      </form>
    </div>
  )
}
