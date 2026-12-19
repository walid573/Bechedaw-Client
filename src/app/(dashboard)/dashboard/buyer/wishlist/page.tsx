"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { AlertCircle, Heart, RefreshCw, Trash2 } from "lucide-react"
import { BuyerShell } from "@/components/dashboard/buyer-shell"
import { toast } from "@/components/ui/toast"
import {
  getBuyerWishlist,
  removeBuyerWishlist,
  type WishlistItem,
} from "@/lib/api/buyer"
import { formatPrice } from "@/lib/data/listings"

export default function BuyerWishlistPage() {
  const [items, setItems] = React.useState<WishlistItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [removingId, setRemovingId] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    const load = async () => {
      const res = await getBuyerWishlist()
      if (cancelled) return

      if (!res.body.success) {
        setError(res.body.message)
        setLoading(false)
        return
      }

      setItems(res.body.data)
      setError(null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadNonce])

  async function handleRemove(listingId: string) {
    if (removingId) return
    setRemovingId(listingId)

    try {
      const res = await removeBuyerWishlist(listingId)
      if (!res.body.success) {
        toast.add({
          title: "Couldn't remove item",
          description: res.body.message,
          type: "error",
        })
        return
      }

      setItems((prev) => prev.filter((item) => item.id !== listingId))
      toast.add({
        title: "Removed from wishlist",
        description: "The listing has been removed from your saved items.",
        type: "success",
      })
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <BuyerShell>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-charcoal">
            My Wishlist
          </h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Active pre-loved listings you&apos;ve saved for later.
          </p>
        </div>
        <Link
          href="/browse"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
        >
          Explore Listings
        </Link>
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-burgundy/15 bg-white p-8 text-center shadow-xs"
        >
          <AlertCircle className="mx-auto size-8 text-burgundy" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-charcoal">
            Couldn&apos;t load your wishlist
          </p>
          <p className="mt-1 text-xs text-charcoal/60">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setReloadNonce((n) => n + 1)
            }}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white p-12 text-center shadow-xs">
          <Heart className="mx-auto size-9 text-charcoal/25" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-charcoal">
            Your wishlist is empty
          </p>
          <p className="mt-1 text-xs text-charcoal/55">
            Tap the heart icon on any listing to save it here.
          </p>
          <Link
            href="/browse"
            className="mt-4 inline-flex h-9 items-center rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
          >
            Browse Listings
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-xs"
            >
              <Link
                href={`/listing/${item.id}`}
                className="relative aspect-4/3 w-full bg-warm-ivory"
              >
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  unoptimized={item.image.startsWith("http")}
                  className="object-cover"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-charcoal/45">
                    {item.category}
                  </span>
                  <h2 className="mt-1 line-clamp-2 text-base font-bold text-charcoal">
                    <Link href={`/listing/${item.id}`} className="hover:text-burgundy">
                      {item.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs text-charcoal/55">
                    Seller: {item.sellerName}
                  </p>
                  <p className="mt-2 text-lg font-extrabold text-burgundy">
                    {formatPrice(item.price, item.currency)}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-charcoal/10 pt-4">
                  <Link
                    href={`/listing/${item.id}`}
                    className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-burgundy px-3 text-xs font-semibold text-white hover:bg-burgundy/90"
                  >
                    View &amp; Buy
                  </Link>
                  <button
                    type="button"
                    disabled={removingId === item.id}
                    onClick={() => void handleRemove(item.id)}
                    aria-label={`Remove ${item.title} from wishlist`}
                    className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-charcoal/15 px-3 text-xs font-semibold text-charcoal/70 hover:bg-warm-ivory hover:text-burgundy disabled:opacity-50"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </BuyerShell>
  )
}
