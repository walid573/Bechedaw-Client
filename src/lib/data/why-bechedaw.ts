import type { WhyFeature } from "@/lib/types"

/**
 * Static content for the "Why Bechedaw" section. Each claim mirrors an
 * implemented platform feature: sellers pass an admin-approved application
 * (with verification document), listings start as `pending` and only go
 * public once an admin marks them `active`, payments run through Stripe
 * Checkout, reviews come from delivered orders, and the Gemini-powered
 * assistant answers shopping questions and recommends listings.
 */
export const whyFeatures: WhyFeature[] = [
  {
    number: "01",
    title: "Verified Sellers",
    description:
      "Sellers join through an application that our team reviews and approves before they can list.",
    icon: "shieldCheck",
  },
  {
    number: "02",
    title: "Moderated Listings",
    description:
      "Every listing is reviewed by our team before it becomes publicly visible.",
    icon: "badgeCheck",
  },
  {
    number: "03",
    title: "Secure Payments",
    description:
      "Check out through Stripe's secure payment flow — your card details never touch our servers.",
    icon: "creditCard",
  },
  {
    number: "04",
    title: "Community Reviews",
    description:
      "Buyers review sellers after delivery, so you can learn from real purchase experiences.",
    icon: "star",
  },
  {
    number: "05",
    title: "AI Shopping Assistant",
    description:
      "Ask the built-in assistant for shopping help — it answers questions and suggests listings.",
    icon: "sparkles",
  },
]
