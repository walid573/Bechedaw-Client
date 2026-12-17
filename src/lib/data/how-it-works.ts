import type { HowItWorksStep } from "@/lib/types"

/** Static content for the "How It Works" section. */
export const howItWorksSteps: HowItWorksStep[] = [
  {
    number: "01",
    label: "Discover",
    title: "Find something you love.",
    description:
      "Explore interesting pre-loved finds across different categories and discover products that match your style and budget.",
    image: "/how-discover.jpg",
    imageAlt: "Woman smiling while browsing listings on a laptop in a sunlit room",
  },
  {
    number: "02",
    label: "Connect & Buy",
    title: "Make it yours.",
    description:
      "Choose your favorite find and complete your purchase through the marketplace.",
    image: "/how-connect.jpg",
    imageAlt: "Hands holding a phone over a wooden table with a camera and clothes",
  },
  {
    number: "03",
    label: "Give It A New Life",
    title: "Pass it on.",
    description:
      "Enjoy your new find or list something you no longer need so someone else can love it.",
    image: "/how-passon.jpg",
    imageAlt: "Woman packing pre-loved shoes and books into a box",
  },
]
