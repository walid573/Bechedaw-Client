import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Terms — Bechedaw",
  description: "Terms of use for browsing, buying and selling on Bechedaw, a community marketplace for pre-loved products.",
}

export default function TermsPage() {
  return (
    <div className="bg-warm-ivory">
      <section className="container-custom py-10 sm:py-14 lg:py-16">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-charcoal sm:text-5xl">
            Terms of Use
          </h1>
          <p className="mt-5 text-base leading-7 text-charcoal/70 sm:text-lg sm:leading-8">
            These terms describe how Bechedaw operates as a community marketplace for pre-loved products. They are not legal advice and do not create any contractual obligation.
          </p>
        </div>

        <div className="mt-10 space-y-8">
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              Using the marketplace
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>You must register and sign in to buy, save to a wishlist, place orders or leave reviews.</li>
              <li>
                Only approved sellers may create listings. New listings are pending until an admin approves them.
              </li>
              <li>Only active (approved) listings are visible to the public.</li>
              <li>You may edit or delete only your own listings and your own reviews.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              Listings and pricing
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>Sellers set their own prices in Bangladeshi Taka (BDT).</li>
              <li>Listing details, condition and images are provided by the seller.</li>
              <li>
                Bechedaw reviews listings before they go live but does not guarantee the accuracy of seller-provided information.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              Orders and payments
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>
                Orders are created server-side; the amount comes from the order, not from the browser.
              </li>
              <li>
                Payments are processed through Stripe Checkout in test mode. Bechedaw does not store full card details.
              </li>
              <li>
                A listing is marked sold when the seller confirms a paid order. Payment itself is confirmed by Stripe webhooks, not by the browser.
              </li>
              <li>
                You may review only an order that has been delivered, and only once per order.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              Conduct
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>
                List only items you are allowed to sell. Prohibited, illegal or unsafe items are not permitted.
              </li>
              <li>
                Do not impersonate another person or submit false information.
              </li>
              <li>
                Reviews must be honest and related to a delivered order you received.
              </li>
              <li>
                Bechedaw may remove listings, reject seller applications, ban accounts or take other action to keep the marketplace safe.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              No guarantees
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>
                Bechedaw is a platform connecting buyers and sellers. We are not a party to the sale and do not guarantee the quality, condition or delivery of any item.
              </li>
              <li>
                Transactions between buyers and sellers are at their own risk. Meet in safe public places for local pickup.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-charcoal/10 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-bold tracking-tight text-charcoal">
              Questions
            </h2>
            <p className="mt-2 text-base leading-7 text-charcoal/70">
              If you have questions about these terms, contact us at
              <a
                href="mailto:support@bechedaw.com"
                className="font-semibold text-burgundy underline-offset-4 hover:underline"
              >
                support@bechedaw.com
              </a>
              .
            </p>
          </section>

          <p className="mt-6 text-xs text-charcoal/50">
            These terms describe the current Bechedaw implementation and may be updated. They are not legal advice.
          </p>
        </div>
      </section>
    </div>
  )
}