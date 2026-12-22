import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "About Us — Bechedaw",
  description:
    "Bechedaw is a community marketplace for pre-loved products in Bangladesh. Learn how buying and selling second-hand helps good things find new homes.",
}

const steps = [
  {
    title: "Discover something worth keeping",
    description:
      "Browse pre-loved finds across electronics, fashion, home, books and more. Search by keyword, filter by category and compare prices from sellers in your community.",
    image: "/how-discover.jpg",
    imageAlt: "Woman smiling while browsing listings on a laptop in a sunlit room",
  },
  {
    title: "Make it yours",
    description:
      "When a find feels right, choose it and complete your purchase through Bechedaw. Every new listing is reviewed before it appears in Browse.",
    image: "/how-connect.jpg",
    imageAlt: "Hands holding a phone over a wooden table with a camera and clothes",
  },
  {
    title: "Pass it on",
    description:
      "Enjoy your find, or list something you no longer need so someone else can give it a second life. Seller applications are reviewed before selling begins.",
    image: "/how-passon.jpg",
    imageAlt: "Woman packing pre-loved shoes and books into a box",
  },
]

const values = [
  {
    title: "Useful things, kept in use",
    description:
      "A well-made product shouldn't sit unused in a drawer. Bechedaw gives everyday items a second chapter instead of sending them to waste.",
  },
  {
    title: "Local by default",
    description:
      "Our listings come from people and sellers in your community, across cities like Dhaka, Chattogram, Sylhet and beyond.",
  },
  {
    title: "Checked before it goes live",
    description:
      "Seller applications are reviewed by our team, and every new listing is approved before buyers can see it. That keeps the marketplace trustworthy for everyone.",
  },
]

export default function AboutPage() {
  return (
    <div className="bg-warm-ivory">
      <section className="bg-[#FEF4F0]" aria-labelledby="about-heading">
        <div className="container-custom grid items-center gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-20">
          <div>
            <h1
              id="about-heading"
              className="text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-charcoal sm:text-5xl lg:text-[52px]"
            >
              Good things deserve a second chapter.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-charcoal/70 sm:text-lg sm:leading-8">
              Bechedaw is a community marketplace for pre-loved products. We connect people across
              Bangladesh who would rather pass on a well-loved item than let it go to waste.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/browse"
                className="inline-flex h-12 items-center justify-center rounded-full bg-burgundy px-6 text-sm font-semibold text-white transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
              >
                Browse listings
              </Link>
              <Link
                href="/apply-seller"
                className="inline-flex h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-burgundy transition-[background-color,scale,transform] duration-100 ease-out hover:bg-white/70 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
              >
                Start selling
              </Link>
            </div>
          </div>
          <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-burgundy/5">
            <Image
              src="/why-bechedaw.jpg"
              alt="Two friends browsing pre-loved items together"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-white" aria-labelledby="how-heading">
        <div className="container-custom py-16 lg:py-20">
          <div className="max-w-2xl">
            <h2
              id="how-heading"
              className="text-3xl font-bold tracking-tight text-charcoal sm:text-4xl"
            >
              How Bechedaw works
            </h2>
            <p className="mt-4 text-base leading-7 text-charcoal/70 sm:text-lg">
              Buying and selling pre-loved products shouldn&apos;t be complicated. Here is what the
              journey looks like from first browse to new home.
            </p>
          </div>

          <div className="mt-10 space-y-10 lg:mt-14 lg:space-y-14">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="grid items-center gap-6 lg:grid-cols-2 lg:gap-14"
              >
                <div
                  className={cn(
                    "relative aspect-16/10 overflow-hidden rounded-2xl bg-burgundy/5",
                    index % 2 === 1 && "lg:order-2"
                  )}
                >
                  <Image
                    src={step.image}
                    alt={step.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className={cn(index % 2 === 1 && "lg:order-1")}>
                  <h3 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
                    {step.title}
                  </h3>
                  <p className="mt-3 max-w-lg text-base leading-7 text-charcoal/70">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-warm-ivory" aria-labelledby="values-heading">
        <div className="container-custom py-16 lg:py-20">
          <h2
            id="values-heading"
            className="max-w-2xl text-3xl font-bold tracking-tight text-charcoal sm:text-4xl"
          >
            What we care about
          </h2>
          <div className="mt-9 grid gap-9 md:grid-cols-3 md:gap-8">
            {values.map((value) => (
              <div key={value.title}>
                <h3 className="text-lg font-semibold text-charcoal">{value.title}</h3>
                <p className="mt-2.5 text-base leading-7 text-charcoal/70">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-warm-ivory pb-14 lg:pb-20" aria-labelledby="about-cta-heading">
        <div className="container-custom">
          <div className="flex flex-col gap-6 rounded-2xl bg-burgundy px-6 py-10 text-white sm:px-10 sm:py-12 md:flex-row md:items-center md:justify-between lg:py-14">
            <div>
              <h2
                id="about-cta-heading"
                className="text-2xl font-bold tracking-tight sm:text-3xl"
              >
                Ready to find your next good thing?
              </h2>
              <p className="mt-2 max-w-xl text-base leading-7 text-white/80">
                Browse what the community is passing on, or list something you no longer need.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/browse"
                className="inline-flex h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-burgundy transition-[background-color,scale,transform] duration-100 ease-out hover:bg-warm-ivory active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-burgundy"
              >
                Browse listings
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-12 items-center justify-center rounded-full bg-white/10 px-6 text-sm font-semibold text-white transition-[background-color,scale,transform] duration-100 ease-out hover:bg-white/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-burgundy"
              >
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}