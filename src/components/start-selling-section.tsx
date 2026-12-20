import Image from "next/image"
import Link from "next/link"

export function StartSellingSection() {
  return (
    <section className="w-full bg-warm-ivory py-14 lg:pt-[52px] lg:pb-[72px]">
      <div className="container-custom">
        <div className="grid items-center gap-8 rounded-2xl border border-[#f8d3c5] bg-[#ffede7] p-6 sm:p-10 lg:grid-cols-2 lg:gap-10">
          {/* Left column: content */}
          <div className="flex flex-col items-start">
            <span className="rounded-full border border-burgundy/15 bg-white px-[13px] py-[2px] text-[10px] font-semibold uppercase leading-4 tracking-[0.08em] text-burgundy">
              Start Selling
            </span>
            <h2 className="mt-5 text-3xl font-bold leading-[37px] tracking-tight text-charcoal">
              Your unused things
              <br className="hidden sm:block" />{" "}
              could be someone else&apos;s
              <br className="hidden sm:block" />{" "}
              <span className="text-burgundy">next favourite find.</span>
            </h2>
            <p className="mt-3 max-w-[450px] text-[15px] leading-[23px] text-charcoal/65">
              Turn the things you no longer need into something valuable. List your pre-loved products and help them find a new home.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-5">
              <Link
                href="/listing/create"
                className="inline-flex h-11 items-center gap-1 bg-burgundy px-5 text-[13px] font-bold text-white transition-colors hover:bg-burgundy/90"
              >
                Start Selling <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/listings"
                className="text-[13px] font-semibold text-burgundy transition-colors hover:text-burgundy/70"
              >
                Explore Listings
              </Link>
            </div>
          </div>

          {/* Right column: image */}
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
            <Image
              src="/start-selling.png"
              alt="Woman arranging pre-loved items on a wooden table"
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}