import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Privacy — Bechedaw",
  description: "How Bechedaw collects, uses and protects your information when you browse, buy and sell on our marketplace.",
}

export default function PrivacyPage() {
  return (
    <div className="bg-warm-ivory">
      <section className="container-custom py-10 sm:py-14 lg:py-16">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-charcoal sm:text-5xl">
            Privacy
          </h1>
          <p className="mt-5 text-base leading-7 text-charcoal/70 sm:text-lg sm:leading-8">
            This page describes how Bechedaw handles information when you browse, buy and sell on our marketplace. It is not legal advice and does not create any contractual obligation.
          </p>
        </div>

        <div className="mt-10 space-y-8">
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              Information we collect
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>
                Account details you provide when you register or sign in (name, email, profile image).
              </li>
              <li>
                Details you add to your marketplace profile (phone, city, bio, language preference).
              </li>
              <li>
                Listing details you submit (title, description, price, condition, location, images).
              </li>
              <li>
                Order and payment information you provide when you purchase an item (payment is handled by Stripe; Bechedaw does not store full card details).
              </li>
              <li>
                Wishlist listing IDs and embedded recent notifications stored on your user profile.
              </li>
              <li>Technical data such as IP addresses and cookies for site operation.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              How we use information
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>To operate the marketplace and show you listings.</li>
              <li>To process orders and payments with Stripe.</li>
              <li>To moderate listings and seller applications.</li>
              <li>To contact you about your account, orders or listings.</li>
              <li>To improve the service and prevent fraud.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              Sharing information
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>
                Your name, listing details and city may be shown publicly on listings you create and on your public seller profile.
              </li>
              <li>
                Payment details are handled by Stripe; see Stripe's own privacy notice for how they process payment data.
              </li>
              <li>We do not sell your personal information.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal">
              Your choices
            </h2>
            <ul className="mt-4 space-y-3 list-disc list-inside text-charcoal/70 leading-7">
              <li>You can view and update your profile from your dashboard.</li>
              <li>
                You can add or remove listings from your wishlist at any time.
              </li>
              <li>
                You can sign out or request account changes through your profile settings.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-charcoal/10 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-bold tracking-tight text-charcoal">
              Questions
            </h2>
            <p className="mt-2 text-base leading-7 text-charcoal/70">
              If you have questions about this notice, contact us at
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
            This notice describes the current Bechedaw implementation and may be updated. It is not legal advice.
          </p>
        </div>
      </section>
    </div>
  )
}