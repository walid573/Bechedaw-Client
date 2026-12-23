import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Lock,
  PackageCheck,
  PackageSearch,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react"
import type { HowItWorksStep } from "@/lib/types"
import { howItWorksSteps } from "@/lib/data/how-it-works"

const iconMap: Record<HowItWorksStep["icon"], LucideIcon> = {
  userRound: UserRound,
  packageSearch: PackageSearch,
  shieldCheck: ShieldCheck,
  packageCheck: PackageCheck,
}

interface HowItWorksSectionProps {
  steps?: HowItWorksStep[]
}

function SignupPreview() {
  return (
    <div
      aria-hidden="true"
      className="flex h-8 items-center rounded-lg border border-burgundy/10 bg-[#FDF6F2] p-0.5"
    >
      <span className="flex h-full flex-1 items-center justify-center rounded-md bg-burgundy text-[9px] font-bold uppercase tracking-[0.12em] text-white">
        Buy
      </span>
      <span className="flex h-full flex-1 items-center justify-center text-[9px] font-bold uppercase tracking-[0.12em] text-burgundy/70">
        Sell
      </span>
    </div>
  )
}

function ProductPreview() {
  return (
    <div
      aria-hidden="true"
      className="flex h-10 items-center gap-2.5 rounded-lg border border-burgundy/10 bg-[#FDF6F2] p-1.5 pr-3"
    >
      <span className="relative size-7 shrink-0 overflow-hidden rounded-md bg-warm-ivory">
        <Image
          src="/listing-headphones.jpg"
          alt=""
          fill
          sizes="28px"
          className="object-cover"
        />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[10px] font-semibold leading-tight text-charcoal">
          Sony Headphones
        </span>
        <span className="mt-0.5 block text-[9px] leading-tight text-charcoal/55">
          ৳5,500 · Good
        </span>
      </span>
    </div>
  )
}

function CheckoutPreview() {
  return (
    <div
      aria-hidden="true"
      className="flex h-10 items-center justify-between gap-2 rounded-lg border border-burgundy/10 bg-[#FDF6F2] px-2.5"
    >
      <span className="inline-flex items-center gap-1.5 text-[9px] font-medium text-charcoal/75">
        <Lock className="size-3 text-burgundy" aria-hidden="true" />
        Stripe
      </span>
      <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-charcoal/45">
        Protected
      </span>
    </div>
  )
}

function DeliveryPreview() {
  return (
    <div
      aria-hidden="true"
      className="flex h-10 items-center justify-between gap-2 rounded-lg border border-burgundy/10 bg-[#FDF6F2] px-2.5"
    >
      <span className="inline-flex items-center gap-1.5 text-[9px] font-medium text-charcoal/75">
        <span className="size-1.5 rounded-full bg-emerald-500" />
        Delivered
      </span>
      <span className="text-[9px] font-medium text-charcoal/50">Dhaka, BD</span>
    </div>
  )
}

const stepPreviews = [SignupPreview, ProductPreview, CheckoutPreview, DeliveryPreview] as const

export function HowItWorksSection({ steps = howItWorksSteps }: HowItWorksSectionProps) {
  return (
    <section
      id="how-it-works"
      className="w-full bg-warm-ivory"
      aria-labelledby="how-it-works-heading"
    >
      <div className="container-custom py-12 sm:py-14">
        {/* Header */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center rounded-full border border-burgundy/15 bg-burgundy/5 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-burgundy">
              How It Works
            </span>
            <h2
              id="how-it-works-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl"
            >
              Good things find new homes.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-charcoal/55">
              Buying and selling pre-loved products shouldn&apos;t be complicated.
              Here&apos;s how Bechedaw makes it simple.
            </p>
          </div>

          <Link
            href="/browse"
            className="group inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-sm bg-burgundy px-4 text-[11px] font-semibold text-white transition-colors hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 focus-visible:ring-offset-warm-ivory sm:self-auto"
          >
            Explore Listings
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Steps */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = iconMap[step.icon]
            const Preview = stepPreviews[index % stepPreviews.length]

            return (
              <article
                key={step.number}
                className="flex min-h-[190px] flex-col rounded-xl border border-burgundy/10 bg-white p-4 shadow-[0_2px_10px_rgba(112,45,60,0.04)]"
              >
                {/* Step header: number, label, icon */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold tracking-tight text-burgundy">
                      {step.number}
                    </span>
                    <span className="text-[8px] font-semibold uppercase tracking-[0.14em] text-charcoal/45">
                      {step.label}
                    </span>
                  </div>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#FBEAE3] text-burgundy">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                </div>

                {/* Copy */}
                <h3 className="mt-4 text-sm font-semibold text-charcoal">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[11px] leading-4 text-charcoal/55">
                  {step.description}
                </p>

                {/* Preview */}
                <div className="mt-auto pt-4">
                  <Preview />
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
