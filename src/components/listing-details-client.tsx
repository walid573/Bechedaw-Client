"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Heart, MapPin, Clock, ShieldAlert, ArrowRight, Loader2 } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { toast } from "@/components/ui/toast"
import { createOrder } from "@/lib/api/orders"
import { addBuyerWishlist, removeBuyerWishlist } from "@/lib/api/buyer"
import type { PublicSeller } from "@/lib/api/public-seller"
import type { Listing } from "@/lib/types"
import { formatPrice } from "@/lib/data/listings"
import { cn, isSafeImageUrl } from "@/lib/utils"

const PLACEHOLDER_IMAGE = "/listing-placeholder.svg"
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i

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

export function ListingDetailsClient({ listing, seller }: ListingDetailsClientProps) {
  const router = useRouter()
  const { user, hydrated } = useAuth()
  const [isSaved, setIsSaved] = React.useState(false)
  const [selectedImageIndex, setSelectedImageIndex] = React.useState(0)
  const [isCreatingOrder, setIsCreatingOrder] = React.useState(false)
  const [isWishlistPending, setIsWishlistPending] = React.useState(false)
  const [buyError, setBuyError] = React.useState<string | null>(null)
  const submittingRef = React.useRef(false)

  async function handleToggleWishlist() {
    if (isWishlistPending) return
    if (!isDatabaseListing) {
      toast.add({
        title: "Demo listing",
        description: "Browse live marketplace listings to save items to your wishlist.",
        type: "info",
      })
      return
    }
    if (hydrated && !user) {
      router.push(`/signin?next=${encodeURIComponent(`/listing/${listing.id}`)}`)
      return
    }
    setIsWishlistPending(true)
    try {
      if (isSaved) {
        const res = await removeBuyerWishlist(listing.id)
        if (res.body.success) {
          setIsSaved(false)
          toast.add({ title: "Removed from wishlist", type: "success" })
        }
      } else {
        const res = await addBuyerWishlist(listing.id)
        if (res.body.success) {
          setIsSaved(true)
          toast.add({ title: "Saved to wishlist", type: "success" })
        } else if (res.status === 409) {
          setIsSaved(true)
          toast.add({ title: "Already in wishlist", type: "info" })
        } else {
          toast.add({ title: "Wishlist error", description: res.body.message, type: "error" })
        }
      }
    } finally {
      setIsWishlistPending(false)
    }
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

  async function handleBuyNow() {
    if (submittingRef.current || isCreatingOrder) return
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

    submittingRef.current = true
    setIsCreatingOrder(true)

    try {
      const { status, body } = await createOrder(listing.id)

      if (status === 401) {
        const nextUrl = `/listing/${listing.id}`
        router.push(`/signin?next=${encodeURIComponent(nextUrl)}`)
        return
      }

      if (!body.success || !body.data?.id) {
        const errorMessage = !body.success
          ? body.error.code === "CONFLICT"
            ? "An order is already pending for this listing. Check My Orders or try again later."
            : body.message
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
            disabled={isWishlistPending}
            onClick={() => void handleToggleWishlist()}
            className={cn(
              "absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-white/95 shadow-sm backdrop-blur-sm transition-colors hover:text-burgundy",
              isSaved ? "text-burgundy" : "text-charcoal/60"
            )}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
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
            {listing.description ??
              `${listing.title} with full storage and pristine performance. The device is in very good condition and has been carefully used. It is suitable for everyday photography, communication, entertainment, and productivity.`}
          </p>
          <button type="button" className="mt-3 text-xs font-semibold text-burgundy hover:underline">
            Read More
          </button>
        </div>

        {/* Product Details Table */}
        <div className="rounded-2xl border border-charcoal/10 bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-base font-bold text-charcoal mb-4">Product Details</h2>
          <div className="divide-y divide-charcoal/10 text-sm">
            <div className="flex py-3 justify-between">
              <span className="text-charcoal/50 font-medium">Brand</span>
              <span className="text-charcoal font-semibold">Apple</span>
            </div>
            <div className="flex py-3 justify-between">
              <span className="text-charcoal/50 font-medium">Model</span>
              <span className="text-charcoal font-semibold">iPhone 13</span>
            </div>
            <div className="flex py-3 justify-between">
              <span className="text-charcoal/50 font-medium">Storage</span>
              <span className="text-charcoal font-semibold">128GB</span>
            </div>
            <div className="flex py-3 justify-between">
              <span className="text-charcoal/50 font-medium">Condition</span>
              <span className="text-charcoal font-semibold">{listing.condition}</span>
            </div>
            <div className="flex py-3 justify-between">
              <span className="text-charcoal/50 font-medium">Category</span>
              <span className="text-charcoal font-semibold">{listing.category}</span>
            </div>
            <div className="flex py-3 justify-between">
              <span className="text-charcoal/50 font-medium">Location</span>
              <span className="text-charcoal font-semibold">{listing.location}</span>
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
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Available
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal mb-4">
            {listing.title}
          </h1>

          <div className="flex items-baseline gap-3 mb-6">
            <span className="text-3xl sm:text-4xl font-extrabold text-burgundy">
              {formatPrice(listing.price, listing.currency)}
            </span>
            <span className="inline-flex items-center rounded-md bg-burgundy/5 px-2.5 py-1 text-xs font-semibold text-burgundy border border-burgundy/15">
              {listing.condition}
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-charcoal/60 mb-6 pb-6 border-b border-charcoal/10">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-burgundy shrink-0" />
              <span>{listing.location}, Bangladesh</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-burgundy shrink-0" />
              <span>Recently Listed</span>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={isCreatingOrder || !hydrated}
              onClick={handleBuyNow}
              aria-busy={isCreatingOrder}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-burgundy text-white font-semibold rounded-xl hover:bg-burgundy/90 transition-colors shadow-sm disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              {isCreatingOrder ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Creating Order…
                </>
              ) : (
                <>
                  Buy Now <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </button>
            {buyError && (
              <p
                role="alert"
                className="rounded-xl border border-burgundy/15 bg-burgundy/5 px-3.5 py-2.5 text-xs font-medium leading-5 text-burgundy"
              >
                {buyError}
              </p>
            )}
            <button
              type="button"
              disabled={isWishlistPending}
              onClick={() => void handleToggleWishlist()}
              className="w-full flex items-center justify-center gap-2 py-3.5 border border-charcoal/15 bg-white text-charcoal font-semibold rounded-xl hover:bg-charcoal/5 transition-colors disabled:opacity-60"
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