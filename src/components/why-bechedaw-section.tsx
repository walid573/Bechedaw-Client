import Image from "next/image"
import { Tag, Compass, Recycle, MapPin } from "lucide-react"
import type { WhyFeature } from "@/lib/types"
import { whyFeatures } from "@/lib/data/why-bechedaw"

const iconMap = {
  tag: Tag,
  compass: Compass,
  recycle: Recycle,
  mapPin: MapPin,
} as const

interface WhyBechedawSectionProps {
  features?: WhyFeature[]
}

export function WhyBechedawSection({ features = whyFeatures }: WhyBechedawSectionProps) {
  return (
    <section
      id="why-bechedaw"
      className="w-full bg-warm-ivory"
      aria-labelledby="why-heading"
    >
      <div className="container-custom py-16 sm:py-20 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          {/* Left Column */}
          <div>
            <span className="inline-flex items-center rounded-full border border-burgundy/15 bg-burgundy/5 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-burgundy">
              Why Bechedaw
            </span>
            <h2
              id="why-heading"
              className="mt-3 text-2xl font-bold leading-tight tracking-tight text-charcoal sm:text-3xl"
            >
              A better way to give good things a second life.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/55">
              Find useful pre-loved products, make smarter purchases, and keep
              great items in use.
            </p>

            {/* Image */}
            <div className="relative mt-8 aspect-4/3 overflow-hidden rounded-xl bg-burgundy/5 shadow-sm sm:aspect-3/2 lg:aspect-4/3">
              <Image
                src="/why-bechedaw.jpg"
                alt="Two friends smiling while sorting through pre-loved finds"
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />
            </div>
          </div>

          {/* Right Column — Feature Grid */}
          <div className="grid grid-cols-1 gap-x-8 gap-y-8 self-center sm:grid-cols-2 sm:gap-y-10">
            {features.map((feature) => {
              const Icon = iconMap[feature.icon]
              return (
                <article key={feature.number} className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-8 items-center justify-center rounded-full border border-burgundy/15 bg-white text-burgundy">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="text-[10px] font-semibold tracking-wide text-charcoal/35">
                      {feature.number}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-charcoal">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-charcoal/55">
                    {feature.description}
                  </p>
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}