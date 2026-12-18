import Image from "next/image"
import { Clock3, HeartHandshake, ShieldCheck } from "lucide-react"

const reviewPoints = [
  {
    icon: Clock3,
    title: "Reviewed within 24–48 hours",
    description: "We'll notify you by email as soon as your application is reviewed.",
  },
  {
    icon: HeartHandshake,
    title: "Built for real community sellers",
    description: "No fees or subscriptions required—apply once and start listing once approved.",
  },
]

const iconClass = "size-4 shrink-0 text-burgundy"

export function SellerInfoCards() {
  return (
    <aside aria-label="Seller review information" className="flex flex-col gap-5">
      <section
        aria-labelledby="seller-review-heading"
        className="rounded-2xl bg-white p-6 shadow-[0_10px_32px_-16px_rgba(112,45,60,0.25)] sm:p-8"
      >
        <div className="flex gap-3">
          <ShieldCheck className={`${iconClass} mt-1`} strokeWidth={1.8} aria-hidden="true" />
          <div>
            <h2
              id="seller-review-heading"
              className="text-base font-bold leading-6 tracking-tight text-charcoal"
            >
              How seller review works
            </h2>
            <p className="mt-1 text-sm leading-[21px] text-charcoal/60">
              Every seller application is reviewed by our team before seller access is granted,
              helping keep Bechedaw safe and trustworthy for everyone.
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-3 border-t border-charcoal/10 pt-4">
          {reviewPoints.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex gap-3">
              <Icon className={`${iconClass} mt-0.5`} strokeWidth={1.8} aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold leading-5 text-charcoal">{title}</h3>
                <p className="mt-1.5 text-sm leading-[21px] text-charcoal/60">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <figure className="rounded-2xl border border-[#f8d3c5] bg-[#ffede7] p-3.5">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
          <Image
            src="/how-passon.jpg"
            alt="A seller packing pre-loved books and sneakers into a box at home"
            fill
            sizes="(max-width: 1024px) 100vw, 420px"
            className="object-cover"
          />
        </div>
        <figcaption className="px-3 pb-1 pt-4 text-sm leading-6 text-charcoal/75">
          &ldquo;Selling unused things on Bechedaw takes minutes&mdash;and helps great items find
          their next home.&rdquo;
        </figcaption>
      </figure>
    </aside>
  )
}
