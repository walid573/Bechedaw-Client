import Image from "next/image"
import type { HowItWorksStep } from "@/lib/types"
import { howItWorksSteps } from "@/lib/data/how-it-works"

interface HowItWorksSectionProps {
  steps?: HowItWorksStep[]
}

export function HowItWorksSection({ steps = howItWorksSteps }: HowItWorksSectionProps) {
  return (
    <section
      id="how-it-works"
      className="w-full bg-warm-ivory"
      aria-labelledby="how-it-works-heading"
    >
      <div className="container-custom py-16 sm:py-20 lg:py-24">
        {/* Header */}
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
          <p className="mt-3 text-sm leading-relaxed text-charcoal/55">
            Buying and selling pre-loved products shouldn&apos;t be complicated.
            Here&apos;s how Bechedaw makes it simple.
          </p>
        </div>

        {/* Steps */}
        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((step) => (
            <article key={step.number}>
              {/* Step header: number, rule, label */}
              <div className="flex items-center gap-3">
                <span className="text-2xl font-bold tracking-tight text-burgundy">
                  {step.number}
                </span>
                <span className="h-px flex-1 bg-burgundy/20" aria-hidden="true" />
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-charcoal/45">
                  {step.label}
                </span>
              </div>

              {/* Image */}
              <div className="relative mt-5 aspect-4/3 overflow-hidden rounded-xl bg-burgundy/5 shadow-sm">
                <Image
                  src={step.image}
                  alt={step.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>

              {/* Copy */}
              <h3 className="mt-5 text-sm font-semibold text-charcoal">
                {step.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-charcoal/55">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}