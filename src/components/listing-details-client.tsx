"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Heart, MapPin, Clock, ShieldAlert, ArrowRight, Loader2, Lock } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useWishlist } from "@/components/wishlist-provider"
import { UserAvatar } from "@/components/user-avatar"
import { toast } from "@/components/ui/toast"
import { createOrder, type ShippingAddressInput } from "@/lib/api/orders"
import type { PublicSeller } from "@/lib/api/public-seller"
import type { Listing } from "@/lib/types"
import { formatConditionLabel } from "@/lib/conditions"
import { formatPrice } from "@/lib/data/listings"
import { cn, isSafeImageUrl } from "@/lib/utils"

const PLACEHOLDER_IMAGE = "/listing-placeholder.svg"
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i

/** Friendly notice for the backend's specific one-pending-order-per-listing conflict. */
const RESERVED_TITLE = "This item is already reserved"
const RESERVED_DESCRIPTION =
  "Another buyer has already placed an order for this item. Please try again if it becomes available."
/** Matches only the server-generated message for the duplicate-pending-order unique index. */
const PENDING_ORDER_CONFLICT_PATTERN = /pending order already exists/i
const listingDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

function formatListedDate(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : listingDateFormatter.format(date)
}

/**
 * Displays the stored location without duplicating repeated comma-separated
 * segments or appending a second ", Bangladesh" suffix.
 */
function formatListingLocation(location: string | null | undefined): string {
  const raw = (location ?? "").trim()
  if (!raw) return "Bangladesh"
  const seen = new Set<string>()
  const parts: string[] = []
  for (const segment of raw.split(",")) {
    const part = segment.trim()
    if (!part) continue
    const key = part.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    parts.push(part)
  }
  if (parts.length === 0) return "Bangladesh"
  const base = parts.join(", ")
  return parts.some((part) => part.toLowerCase() === "bangladesh")
    ? base
    : `${base}, Bangladesh`
}

/** Client mirror of the server shipping-address validation. */
function validateShippingAddress(
  value: ShippingAddressInput,
): Partial<Record<keyof ShippingAddressInput, string>> {
  const errors: Partial<Record<keyof ShippingAddressInput, string>> = {}
  const recipientName = value.recipientName.trim()
  const phone = value.phone.trim()
  const streetAddress = value.streetAddress.trim()
  const city = value.city.trim()
  const district = value.district.trim()
  const postalCode = (value.postalCode ?? "").trim()
  const deliveryInstructions = (value.deliveryInstructions ?? "").trim()
  const phoneDigits = phone.replace(/\D/g, "")

  if (recipientName.length < 2 || recipientName.length > 80) {
    errors.recipientName = "Recipient name must be 2–80 characters."
  }
  if (!phone || !/^\+?[0-9\s\-()]+$/.test(phone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = "Enter a valid phone number (10–15 digits)."
  }
  if (streetAddress.length < 3 || streetAddress.length > 300) {
    errors.streetAddress = "Street address must be 3–300 characters."
  }
  if (city.length < 2 || city.length > 60) {
    errors.city = "City must be 2–60 characters."
  }
  if (district.length < 2 || district.length > 60) {
    errors.district = "District must be 2–60 characters."
  }
  if (postalCode.length > 20) {
    errors.postalCode = "Postal code must be 20 characters or fewer."
  }
  if (deliveryInstructions.length > 500) {
    errors.deliveryInstructions = "Delivery instructions must be 500 characters or fewer."
  }
  return errors
}

const memberSinceFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatMemberSince(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : memberSinceFormatter.format(date)
}

interface ListingDetailsClientProps {
  listing: Listing
  seller: PublicSeller | null
}

function ShippingField({
  label,
  value,
  error,
  onChange,
  type = "text",
  inputMode,
  autoComplete,
  required = false,
}: {
  label: string
  value: string
  error?: string
  onChange: (value: string) => void
  type?: string
  inputMode?: "tel" | "text"
  autoComplete?: string
  required?: boolean
}) {
  const inputId = `shipping-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
  return (
    <label htmlFor={inputId} className="block text-xs font-semibold text-charcoal">
      {label}
      <input
        id={inputId}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        className={cn(
          "mt-1 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/35 focus:border-burgundy/50 focus:ring-2 focus:ring-burgundy/10",
          error ? "border-red-400" : "border-burgundy/10 hover:border-burgundy/30",
        )}
      />
      {error && (
        <span role="alert" className="mt-1 block text-[11px] font-medium text-red-600">
          {error}
        </span>
      )}
    </label>
  )
}

export function ListingDetailsClient({ listing, seller }: ListingDetailsClientProps) {
  const router = useRouter()
  const { user, hydrated } = useAuth()
  const {
    isSaved: isListingSaved,
    isPending: isWishlistPendingForListing,
    toggle: toggleWishlist,
  } = useWishlist()
  const isSaved = isListingSaved(listing.id)
  const isWishlistPending = isWishlistPendingForListing(listing.id)
  const [selectedImageIndex, setSelectedImageIndex] = React.useState(0)
  const [isCreatingOrder, setIsCreatingOrder] = React.useState(false)
  const [buyError, setBuyError] = React.useState<string | null>(null)
  const [listingReserved, setListingReserved] = React.useState(false)
  const [showShippingForm, setShowShippingForm] = React.useState(false)
  const [shipping, setShipping] = React.useState<ShippingAddressInput>({
    recipientName: "",
    phone: "",
    streetAddress: "",
    city: "",
    district: "",
    postalCode: "",
    deliveryInstructions: "",
  })
  const [shippingErrors, setShippingErrors] = React.useState<
    Partial<Record<keyof ShippingAddressInput, string>>
  >({})
  const submittingRef = React.useRef(false)
  const viewRecordedRef = React.useRef(false)

  // Record exactly one popularity view per detail-page visit. This fires
  // from the mounted client component only — server renders, list fetches,
  // and previews never reach this effect — and the proxy/backend dedupe
  // repeat visits from the same browser within 30 minutes.
  React.useEffect(() => {
    if (viewRecordedRef.current) return
    viewRecordedRef.current = true
    if (!OBJECT_ID_PATTERN.test(listing.id)) return
    fetch(`/api/listings/${listing.id}/view`, { method: "POST", keepalive: true }).catch(
      () => undefined,
    )
  }, [listing.id])

  async function handleToggleWishlist() {
    if (!hydrated || isWishlistPending) return
    if (!isDatabaseListing) {
      toast.add({
        title: "Demo listing",
        description: "Browse live marketplace listings to save items to your wishlist.",
        type: "info",
      })
      return
    }
    if (!user) {
      router.push(`/signin?next=${encodeURIComponent(`/listing/${listing.id}`)}`)
      return
    }
    // Shared with listing cards; success/error feedback and persisted state
    // live in the WishlistProvider.
    await toggleWishlist(listing.id)
  }

  const sellerName = seller?.name ?? listing.sellerName ?? null
  const sellerAvatar = seller?.avatar ?? listing.sellerImage
  const sellerProfileId = seller?.id ?? listing.sellerId ?? null
  const sellerProfileHref =
    sellerProfileId && OBJECT_ID_PATTERN.test(sellerProfileId)
      ? `/seller/${sellerProfileId}`
      : null
  const sellerCity = seller?.city?.trim() || null
  const sellerMemberSince = formatMemberSince(seller?.memberSince)
  const sellerMetaParts = [
    seller?.sellerStatus === "approved" ? "Approved Seller" : null,
    sellerCity,
    sellerMemberSince ? `Member since ${sellerMemberSince}` : null,
  ].filter((part): part is string => Boolean(part))

  const isDatabaseListing = /^[a-f\d]{24}$/i.test(listing.id)
  // Reservation state: server-derived from actual pending orders (isReserved
  // from the listing API) or confirmed by a 409 from a just-attempted order.
  // Never exposes the other buyer's identity or order information.
  const isReserved = listing.isReserved === true || listingReserved
  const listedDate = formatListedDate(listing.createdAt)
  const displayLocation = formatListingLocation(listing.location)
  const conditionLabel = listing.condition
    ? formatConditionLabel(listing.condition)
    : null

  async function handleBuyNow() {
    if (submittingRef.current || isCreatingOrder || listingReserved) return
    setBuyError(null)

    if (!isDatabaseListing) {
      const demoMessage =
        "This is a demo preview item and cannot be ordered. Browse live marketplace listings to purchase."
      setBuyError(demoMessage)
      toast.add({
        title: "Demo listing",
        description: demoMessage,
        type: "info",
      })
      return
    }

    if (hydrated && !user) {
      const nextUrl = `/listing/${listing.id}`
      router.push(`/signin?next=${encodeURIComponent(nextUrl)}`)
      return
    }

    // First click reveals the shipping-address form; the order (with its
    // immutable address snapshot) is created only when the form validates.
    if (!showShippingForm) {
      setShipping((current) =>
        current.recipientName.trim() ? current : { ...current, recipientName: user?.name ?? "" },
      )
      setShowShippingForm(true)
      return
    }

    const nextErrors = validateShippingAddress(shipping)
    setShippingErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    submittingRef.current = true
    setIsCreatingOrder(true)

    try {
      const { status, body } = await createOrder(listing.id, {
        recipientName: shipping.recipientName.trim(),
        phone: shipping.phone.trim(),
        streetAddress: shipping.streetAddress.trim(),
        city: shipping.city.trim(),
        district: shipping.district.trim(),
        postalCode: shipping.postalCode?.trim() ? shipping.postalCode.trim() : null,
        deliveryInstructions: shipping.deliveryInstructions?.trim()
          ? shipping.deliveryInstructions.trim()
          : null,
      })

      if (status === 401) {
        const nextUrl = `/listing/${listing.id}`
        router.push(`/signin?next=${encodeURIComponent(nextUrl)}`)
        return
      }

      if (!body.success || !body.data?.id) {
        if (!body.success) {
          // Handle ONLY the backend's specific one-pending-order-per-listing
          // conflict (unique partial index on the listing). Other 409s (e.g.
          // order-number generation retries) keep the generic error path.
          // No other buyer's identity or order details are involved or shown.
          const reservedByAnotherBuyer =
            status === 409 &&
            body.error.code === "CONFLICT" &&
            PENDING_ORDER_CONFLICT_PATTERN.test(body.message)
          if (reservedByAnotherBuyer) {
            setListingReserved(true)
            setShowShippingForm(false)
            setBuyError(RESERVED_DESCRIPTION)
            toast.add({
              title: RESERVED_TITLE,
              description: RESERVED_DESCRIPTION,
              type: "info",
            })
            return
          }
        }

        const errorMessage = !body.success
          ? body.message
          : "Could not create your order. Please try again."
        setBuyError(errorMessage)
        toast.add({
          title: "Unable to start checkout",
          description: errorMessage,
          type: "error",
        })
        return
      }

      router.push(`/checkout/${body.data.id}`)
    } finally {
      submittingRef.current = false
      setIsCreatingOrder(false)
    }
  }

  // Gallery strictly from this listing's own validated images (never mocks
  // and never images from another listing).
  const sourceImages =
    Array.isArray(listing.images) && listing.images.length > 0
      ? listing.images
      : listing.image && listing.image !== PLACEHOLDER_IMAGE
        ? [listing.image]
        : []
  const actualImages = sourceImages.filter(isSafeImageUrl)
  const hasImages = actualImages.length > 0
  const galleryImages = hasImages ? actualImages : [PLACEHOLDER_IMAGE]
  const currentImageIndex = Math.min(
    selectedImageIndex,
    galleryImages.length - 1,
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column — Gallery & Details Sections */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        {/* Main Image Container */}
        <div className="relative aspect-4/3 w-full overflow-hidden rounded-2xl bg-white border border-charcoal/10 shadow-sm">
          <Image
            src={galleryImages[currentImageIndex]}
            alt={hasImages ? listing.imageAlt : "No image available"}
            fill
            priority
            loading="eager"
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover transition-all duration-300"
          />
          <button
            type="button"
            disabled={!hydrated || isWishlistPending}
            aria-busy={isWishlistPending}
            onClick={() => void handleToggleWishlist()}
            className={cn(
              "absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-white/95 shadow-sm backdrop-blur-sm transition-colors hover:text-burgundy disabled:cursor-wait disabled:opacity-70",
              isSaved ? "text-burgundy" : "text-charcoal/60"
            )}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={isSaved}
          >
            <Heart className={cn("size-4", isSaved && "fill-current")} />
          </button>
          {hasImages && (
            <div className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
              {currentImageIndex + 1} / {actualImages.length}
            </div>
          )}
        </div>

        {/* Thumbnail Row */}
        {actualImages.length > 1 && (
          <div className="grid grid-cols-5 gap-3">
            {galleryImages.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setSelectedImageIndex(idx)}
                aria-label={`View image ${idx + 1}`}
                aria-pressed={currentImageIndex === idx}
                className={cn(
                  "relative aspect-4/3 overflow-hidden rounded-lg border bg-white transition-all",
                  currentImageIndex === idx ? "border-burgundy ring-2 ring-burgundy/20" : "border-charcoal/10 hover:border-burgundy/40 opacity-75 hover:opacity-100"
                )}
              >
                <Image src={img} alt={`Thumbnail ${idx + 1}`} fill sizes="120px" className="object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* About this product */}
        <div className="rounded-2xl border border-charcoal/10 bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-base font-bold text-charcoal mb-3">About this product</h2>
          <p className="text-sm leading-relaxed text-charcoal/70">
            {listing.description?.trim() || "No description provided."}
          </p>
        </div>

        {/* Product Details Table */}
        <div className="rounded-2xl border border-charcoal/10 bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-base font-bold text-charcoal mb-4">Product Details</h2>
          <div className="divide-y divide-charcoal/10 text-sm">
            {conditionLabel && (
              <div className="flex py-3 justify-between">
                <span className="text-charcoal/50 font-medium">Condition</span>
                <span className="text-charcoal font-semibold">{conditionLabel}</span>
              </div>
            )}
            <div className="flex py-3 justify-between">
              <span className="text-charcoal/50 font-medium">Category</span>
              <span className="text-charcoal font-semibold">{listing.category}</span>
            </div>
            <div className="flex py-3 justify-between">
              <span className="text-charcoal/50 font-medium">Location</span>
              <span className="text-charcoal font-semibold">{displayLocation}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column — Pricing, Actions, Seller & Reminder */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        {/* Main Buy Card */}
        <div className="rounded-2xl border border-charcoal/10 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-charcoal/45">
              {listing.category}
            </span>
            {isReserved ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                <Lock className="size-3.5" aria-hidden="true" />
                Reserved
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Available
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal mb-4">
            {listing.title}
          </h1>

          <div className="flex items-baseline gap-3 mb-6">
            <span className="text-3xl sm:text-4xl font-extrabold text-burgundy">
              {formatPrice(listing.price, listing.currency)}
            </span>
            {conditionLabel && (
              <span className="inline-flex items-center rounded-md bg-burgundy/5 px-2.5 py-1 text-xs font-semibold text-burgundy border border-burgundy/15">
                {conditionLabel}
              </span>
            )}
          </div>

          <div className="space-y-2.5 text-xs text-charcoal/60 mb-6 pb-6 border-b border-charcoal/10">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-burgundy shrink-0" />
              <span>{displayLocation}</span>
            </div>
            {listedDate && (
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-burgundy shrink-0" />
                <span>Listed {listedDate}</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={isReserved || isCreatingOrder || !hydrated}
              onClick={handleBuyNow}
              aria-busy={isCreatingOrder}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-burgundy text-white font-semibold rounded-xl hover:bg-burgundy/90 transition-colors shadow-sm disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              {isCreatingOrder ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Creating Order…
                </>
              ) : isReserved ? (
                <>
                  <Lock className="size-4" aria-hidden="true" />
                  Already Reserved
                </>
              ) : (
                <>
                  Buy Now <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </button>
            {isReserved && !buyError && (
              <p
                role="status"
                className="mt-3 rounded-xl border border-charcoal/10 bg-warm-ivory/70 px-3.5 py-2.5 text-xs leading-5 text-charcoal/65"
              >
                {RESERVED_DESCRIPTION}
              </p>
            )}
            {buyError && (
              <p
                role="alert"
                className="rounded-xl border border-burgundy/15 bg-burgundy/5 px-3.5 py-2.5 text-xs font-medium leading-5 text-burgundy"
              >
                {buyError}
              </p>
            )}
            {showShippingForm && (
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault()
                  void handleBuyNow()
                }}
                className="space-y-3 rounded-2xl border border-burgundy/10 bg-warm-ivory/60 p-4"
                aria-label="Shipping address"
              >
                <h3 className="text-sm font-bold text-charcoal">Shipping Address</h3>
                <p className="text-xs leading-5 text-charcoal/55">
                  Saved with your order and shown only to you and the seller fulfilling it.
                </p>
                <ShippingField
                  label="Recipient full name"
                  required
                  value={shipping.recipientName}
                  error={shippingErrors.recipientName}
                  onChange={(value) =>
                    setShipping((current) => ({ ...current, recipientName: value }))
                  }
                />
                <ShippingField
                  label="Phone number"
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={shipping.phone}
                  error={shippingErrors.phone}
                  onChange={(value) =>
                    setShipping((current) => ({ ...current, phone: value }))
                  }
                />
                <ShippingField
                  label="Street address"
                  required
                  value={shipping.streetAddress}
                  error={shippingErrors.streetAddress}
                  onChange={(value) =>
                    setShipping((current) => ({ ...current, streetAddress: value }))
                  }
                />
                <div className="grid grid-cols-2 gap-3">
                  <ShippingField
                    label="City"
                    required
                    value={shipping.city}
                    error={shippingErrors.city}
                    onChange={(value) =>
                      setShipping((current) => ({ ...current, city: value }))
                    }
                  />
                  <ShippingField
                    label="District"
                    required
                    value={shipping.district}
                    error={shippingErrors.district}
                    onChange={(value) =>
                      setShipping((current) => ({ ...current, district: value }))
                    }
                  />
                </div>
                <ShippingField
                  label="Postal code (optional)"
                  value={shipping.postalCode ?? ""}
                  error={shippingErrors.postalCode}
                  onChange={(value) =>
                    setShipping((current) => ({ ...current, postalCode: value }))
                  }
                />
                <ShippingField
                  label="Delivery instructions (optional)"
                  value={shipping.deliveryInstructions ?? ""}
                  error={shippingErrors.deliveryInstructions}
                  onChange={(value) =>
                    setShipping((current) => ({ ...current, deliveryInstructions: value }))
                  }
                />
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={isCreatingOrder}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-burgundy px-4 text-sm font-semibold text-white hover:bg-burgundy/90 disabled:opacity-60"
                  >
                    {isCreatingOrder ? "Creating Order…" : "Place Order"}
                  </button>
                  <button
                    type="button"
                    disabled={isCreatingOrder}
                    onClick={() => setShowShippingForm(false)}
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-burgundy/20 bg-white px-4 text-sm font-semibold text-burgundy hover:bg-warm-ivory disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            <button
              type="button"
              disabled={!hydrated || isWishlistPending}
              aria-busy={isWishlistPending}
              aria-pressed={isSaved}
              onClick={() => void handleToggleWishlist()}
              className="w-full flex items-center justify-center gap-2 py-3.5 border border-charcoal/15 bg-white text-charcoal font-semibold rounded-xl hover:bg-charcoal/5 transition-colors disabled:cursor-wait disabled:opacity-60"
            >
              {isSaved ? "Saved in Wishlist" : "Add to Wishlist"}{" "}
              <Heart className={cn("size-4", isSaved && "fill-current text-burgundy")} />
            </button>
          </div>
        </div>

        {/* Listed By Seller Card */}
        <div className="rounded-2xl border border-charcoal/10 bg-white p-6 sm:p-7 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-widest text-charcoal/40 block mb-3">
            Listed By
          </span>
          <div className="flex items-center gap-4 mb-4">
            <UserAvatar
              image={sellerAvatar}
              name={sellerName ?? "Seller"}
              alt={sellerName ?? "Seller avatar"}
              sizes="48px"
              className="size-12 bg-burgundy/10"
              fallbackClassName="bg-burgundy/10 text-base"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-charcoal truncate">
                {sellerName ?? "Seller information unavailable"}
              </h3>
              <p className="text-xs text-charcoal/55">
                {sellerMetaParts.length > 0
                  ? sellerMetaParts.join(" · ")
                  : "Seller details unavailable"}
              </p>
            </div>
          </div>
          {sellerProfileHref ? (
            <Link
              href={sellerProfileHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 rounded-sm"
            >
              View Seller Profile →
            </Link>
          ) : (
            <span className="text-xs font-medium text-charcoal/45">
              Seller profile unavailable
            </span>
          )}
        </div>

        {/* Quick Reminder Box */}
        <div className="rounded-2xl border border-burgundy/15 bg-burgundy/5 p-6 sm:p-7">
          <div className="flex items-start gap-3">
            <ShieldAlert className="size-5 text-burgundy shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-burgundy uppercase tracking-wider mb-1">
                A quick reminder
              </h4>
              <p className="text-xs leading-relaxed text-charcoal/70">
                Review the product details and condition carefully before completing your purchase. Meet in a safe public place for local pickups.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}