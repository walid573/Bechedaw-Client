import type { FooterColumn, FooterSocial, FooterPayment } from "@/lib/types"

/** Footer navigation columns. */
export const footerColumns: FooterColumn[] = [
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Press", href: "/press" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Center", href: "/help" },
      { label: "Contact Us", href: "/contact" },
      { label: "Safety Tips", href: "/safety" },
      { label: "Report Item", href: "/report" },
    ],
  },
  {
    title: "For Sellers",
    links: [
      { label: "Sell on Bechedaw", href: "/apply-seller" },
      { label: "Seller Guide", href: "/seller-guide" },
      { label: "Pricing", href: "/pricing" },
      { label: "Success Stories", href: "/success-stories" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Cookie Policy", href: "/cookies" },
      { label: "Community Guidelines", href: "/guidelines" },
    ],
  },
]

/** Footer social media links. */
export const footerSocial: FooterSocial[] = [
  { label: "Facebook", href: "https://facebook.com/bechedaw", icon: "facebook" },
  { label: "Instagram", href: "https://instagram.com/bechedaw", icon: "instagram" },
  { label: "Twitter", href: "https://twitter.com/bechedaw", icon: "twitter" },
  { label: "LinkedIn", href: "https://linkedin.com/company/bechedaw", icon: "linkedin" },
]

/** Footer payment method icons. */
export const footerPayments: FooterPayment[] = [
  { label: "Visa", icon: "visa" },
  { label: "Mastercard", icon: "mastercard" },
  { label: "American Express", icon: "amex" },
  { label: "PayPal", icon: "paypal" },
  { label: "Google Pay", icon: "googlePay" },
  { label: "Apple Pay", icon: "applePay" },
]