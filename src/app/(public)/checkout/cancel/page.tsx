import * as React from "react"
import Link from "next/link"
import { XCircle, ArrowLeft, RefreshCw, ShoppingBag } from "lucide-react"
import { CheckoutHeader } from "@/components/checkout/checkout-header"

export const metadata = {
  title: "Checkout Cancelled — Bechedaw",
}

function isObjectIdLike(value: string | undefined): value is string {
  return typeof value === "string" && /^[a-fA-F0-9]{24}$/.test(value)
}

export default async function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>
}) {
  const { orderId } = await searchParams
  const validOrderId = isObjectIdLike(orderId) ? orderId : null
  const retryHref = validOrderId ? `/checkout/${validOrderId}` : "/dashboard/buyer"

  return (
    <div className="flex min-h-screen flex-col bg-warm-ivory">
      <CheckoutHeader backHref="/browse" backLabel="Continue Shopping" />

      <main className="container-custom flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-lg rounded-2xl border border-charcoal/10 bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-burgundy/10 text-burgundy">
            <XCircle className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-charcoal">
            Your checkout was cancelled.
          </h1>

          <p className="mt-3 text-sm leading-6 text-charcoal/65">
            No payment was completed. Your order may still be pending, so you can retry
            payment anytime or review your orders from your dashboard.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={retryHref}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Try Again
            </Link>
            <Link
              href="/dashboard/buyer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-charcoal/15 bg-white px-5 text-sm font-semibold text-charcoal transition-colors hover:bg-warm-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              View My Orders
            </Link>
          </div>

          <div className="mt-4">
            <Link
              href="/browse"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal/60 transition-colors hover:text-burgundy"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Browse Listings
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
