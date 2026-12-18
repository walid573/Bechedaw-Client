import type { Metadata } from "next"
import { SellerApplicationForm } from "@/components/seller-application-form"
import { SellerInfoCards } from "@/components/seller-info-cards"

export const metadata: Metadata = {
  title: "Become a Seller — Bechedaw",
  description:
    "Apply to sell pre-loved products on Bechedaw. Every seller application is reviewed within 24–48 hours.",
}

export default function ApplySellerPage() {
  return (
    <section className="bg-warm-ivory pb-20 pt-8 sm:pt-10 lg:pt-11">
      <div className="container-custom">
        <header className="max-w-3xl">
          <span className="flex w-fit items-center rounded-full border border-burgundy/15 bg-burgundy/5 px-3.5 py-1.5 text-[10px] font-bold uppercase leading-none tracking-[0.1em] text-burgundy">
            Become a Seller
          </span>
          <h1 className="mt-3.5 text-4xl font-extrabold leading-[1.1] tracking-[-0.03em] text-charcoal sm:text-5xl sm:leading-[1.12] lg:text-[50px]">
            <span className="block">Ready to sell</span>
            <span className="block">
              on <span className="text-burgundy">Bechedaw?</span>
            </span>
          </h1>
          <p className="mt-6 text-base leading-7 text-charcoal/60 sm:mt-16 sm:text-lg">
            Join our seller community and give your pre-loved products a new home.
          </p>
        </header>

        <div className="mt-10 grid items-start gap-8 lg:mt-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10 xl:gap-12">
          <SellerApplicationForm />
          <SellerInfoCards />
        </div>
      </div>
    </section>
  )
}