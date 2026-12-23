import Image from "next/image"
import {
  BadgeCheck,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react"
import type { WhyFeature } from "@/lib/types"
import { whyFeatures } from "@/lib/data/why-bechedaw"

const iconMap: Record<WhyFeature["icon"], LucideIcon> = {
  shieldCheck: ShieldCheck,
  badgeCheck: BadgeCheck,
  creditCard: CreditCard,
  star: Star,
  sparkles: Sparkles,
}

export function WhyBechedawSection({ features = whyFeatures }: { features?: WhyFeature[] }) {
  return (
    <section className="w-full bg-warm-ivory pt-14 pb-16" aria-labelledby="why-heading">
      <div className="container-custom">
        <div className="grid items-end gap-10 lg:grid-cols-[574fr_398fr]">
          {/* Left column: text and features */}
          <div>
            <p className="inline-block rounded-full border border-burgundy/15 bg-burgundy/5 px-3.5 py-1 text-[10px] font-bold uppercase leading-4 tracking-[0.08em] text-burgundy">
              Why Bechedaw
            </p>
            <h2 id="why-heading" className="mt-3 text-3xl font-bold leading-[1.2] tracking-tight text-charcoal">
              A better way to give
              <br className="hidden sm:block" />{" "}
              good things a second life.
            </h2>
            <p className="mt-2 max-w-[560px] text-[15px] leading-6 text-charcoal/65">
              Find useful pre-loved products, make smarter purchases, and keep great items in use.
            </p>

            <div className="mt-7 grid gap-x-6 gap-y-8 sm:grid-cols-2">
              {features.map((feature, i) => {
                const Icon = iconMap[feature.icon]
                return (
                  <article key={feature.number} className="border-t border-burgundy/10 pt-5">
                    <div className="flex items-center justify-between">
                      <div className="flex size-[30px] items-center justify-center rounded-full bg-burgundy/5 text-burgundy">
                        <Icon className="size-3.5" aria-hidden="true" />
                      </div>
                      <span className="text-[11px] font-medium text-burgundy">
                        0{i + 1}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold leading-6 text-charcoal">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-5 text-charcoal/65">
                      {feature.description}
                    </p>
                  </article>
                )
              })}
            </div>
          </div>

          {/* Right column: image */}
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-charcoal/10">
            <Image
              src="/why-bechedaw.jpg"
              alt="Two friends browsing pre-loved items together"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}