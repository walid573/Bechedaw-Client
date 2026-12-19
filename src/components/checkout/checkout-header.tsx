import Link from "next/link"
import { ArrowLeft, Lock } from "lucide-react"
import { Logo } from "@/components/logo"

interface CheckoutHeaderProps {
  backHref?: string
  backLabel?: string
}

export function CheckoutHeader({
  backHref = "/browse",
  backLabel = "Continue Shopping",
}: CheckoutHeaderProps) {
  return (
    <header className="border-b border-charcoal/10 bg-white">
      <div className="container-custom flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <Logo />
          <span className="hidden h-5 w-px bg-charcoal/15 sm:inline-block" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/15 bg-burgundy/5 px-3 py-1 text-xs font-semibold text-burgundy">
            <Lock className="size-3.5" aria-hidden="true" />
            Secure Checkout
          </span>
        </div>

        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-charcoal/70 transition-colors hover:bg-warm-ivory hover:text-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 sm:text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      </div>
    </header>
  )
}
