import Link from "next/link"
import { CheckCircle2, ArrowRight, ShoppingBag } from "lucide-react"
import { CheckoutHeader } from "@/components/checkout/checkout-header"

export const metadata = {
  title: "Checkout Submitted — Bechedaw",
}

export default function CheckoutSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-ivory">
      <CheckoutHeader backHref="/browse" backLabel="Continue Shopping" />

      <main className="container-custom flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-lg rounded-2xl border border-charcoal/10 bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-peach/25 text-burgundy">
            <CheckCircle2 className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-charcoal">
            Thank you! Your checkout has been submitted.
          </h1>

          <p className="mt-3 text-sm leading-6 text-charcoal/65">
            We&apos;ve received your return from Stripe Checkout. Payment confirmation is
            processed securely in the background and may take a short time to appear on
            your order.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/dashboard/buyer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              View My Orders
            </Link>
            <Link
              href="/browse"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-charcoal/15 bg-white px-5 text-sm font-semibold text-charcoal transition-colors hover:bg-warm-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              Continue Shopping
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
