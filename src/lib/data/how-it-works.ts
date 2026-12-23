import type { HowItWorksStep } from "@/lib/types"

/**
 * Static content for the "How It Works" section — the platform's four
 * transactional steps, from account creation to receiving and reviewing.
 */
export const howItWorksSteps: HowItWorksStep[] = [
  {
    number: "01",
    label: "Get Started",
    title: "Create your account.",
    description:
      "Register as a buyer or seller and set up your Bechedaw profile in minutes.",
    icon: "userRound",
  },
  {
    number: "02",
    label: "List or Browse",
    title: "List or browse products.",
    description:
      "Sellers list pre-owned products, while buyers discover available products nearby.",
    icon: "packageSearch",
  },
  {
    number: "03",
    label: "Buy Safely",
    title: "Secure transaction.",
    description: "Pay securely through Stripe Checkout.",
    icon: "shieldCheck",
  },
  {
    number: "04",
    label: "Get It & Rate It",
    title: "Receive & review.",
    description:
      "Receive your purchased product and leave a review about your experience.",
    icon: "packageCheck",
  },
]
