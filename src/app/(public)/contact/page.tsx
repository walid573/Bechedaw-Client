import type { Metadata } from "next"
import Link from "next/link"
import { Mail, MapPin } from "lucide-react"
import { ContactForm } from "@/components/contact-form"

export const metadata: Metadata = {
  title: "Contact — Bechedaw",
  description:
    "Get in touch with the Bechedaw team. Email support@bechedaw.com with questions about listings, orders or selling on the marketplace.",
}

export default function ContactPage() {
  return (
    <div className="bg-warm-ivory">
      <section className="container-custom pb-10 pt-14 sm:pt-16 lg:pb-12 lg:pt-20">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] text-charcoal sm:text-5xl">
            We&apos;d love to hear from you.
          </h1>
          <p className="mt-5 text-base leading-7 text-charcoal/70 sm:text-lg sm:leading-8">
            Questions about a listing, an order or selling on Bechedaw? Send us a note and our team
            will get back to you.
          </p>
        </div>
      </section>

      <section className="container-custom pb-16 lg:pb-24" aria-label="Contact details and message form">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">Contact details</h2>
            <div className="mt-6 space-y-5">
              <div className="flex gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-burgundy">
                  <Mail className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-charcoal/60">Email</p>
                  <a
                    href="mailto:support@bechedaw.com"
                    className="mt-0.5 block rounded text-base font-semibold text-burgundy underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
                  >
                    support@bechedaw.com
                  </a>
                </div>
              </div>

              <div className="flex gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-burgundy">
                  <MapPin className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-charcoal/60">Based in</p>
                  <p className="mt-0.5 text-base font-semibold text-charcoal">
                    Chattogram, Bangladesh
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-2xl bg-white p-5">
              <h3 className="text-base font-semibold text-charcoal">Ready to sell?</h3>
              <p className="mt-1.5 text-base leading-7 text-charcoal/70">
                If you have something worth passing on, start with the seller application. Every
                application is reviewed before selling begins.
              </p>
              <Link
                href="/apply-seller"
                className="mt-3 inline-flex min-h-11 items-center rounded text-sm font-semibold text-burgundy underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
              >
                Go to the seller application
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">Send a message</h2>
            <p className="mt-2 text-base leading-7 text-charcoal/70">
              Fill in the form and we&apos;ll prepare an email to our support team with your details.
            </p>
            <ContactForm />
          </div>
        </div>
      </section>
    </div>
  )
}