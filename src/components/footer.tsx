import Link from "next/link"

const iconProps = {
  width: 14,
  height: 14,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

const socials = [
  {
    label: "Facebook",
    href: "https://facebook.com/bechedaw",
    icon: (
      <svg {...iconProps}>
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: "https://instagram.com/bechedaw",
    icon: (
      <svg {...iconProps}>
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <path d="M17.5 6.5h.01" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/company/bechedaw",
    icon: (
      <svg {...iconProps}>
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
]

const columns = [
  {
    title: "EXPLORE",
    links: [
      { label: "Browse Listings", href: "/browse" },
      { label: "Popular Categories", href: "/categories" },
      { label: "Featured Listings", href: "/featured" },
      { label: "How It Works", href: "/how-it-works" },
    ],
  },
  {
    title: "SELL ON BECHEDAW",
    links: [
      { label: "Start Selling", href: "/sell" },
      { label: "Seller Guidelines", href: "/seller-guidelines" },
      { label: "Listing Tips", href: "/listing-tips" },
      { label: "Seller Dashboard", href: "/seller-dashboard" },
    ],
  },
  {
    title: "ABOUT",
    links: [
      { label: "About Bechedaw", href: "/about" },
      { label: "Contact Us", href: "/contact" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="w-full bg-burgundy text-white pt-[52px] pb-6">
      <div className="container-custom">
        <div className="grid items-start gap-10 sm:grid-cols-3 lg:grid-cols-[433fr_173fr_260fr_147fr] lg:gap-0">
          {/* Brand column */}
          <div className="flex flex-col items-start sm:col-span-3 lg:col-span-1">
            <Link href="/" className="flex items-center gap-[7px]" aria-label="Bechedaw home">
              <svg width="27" height="27" viewBox="0 0 27 27" aria-hidden="true">
                <rect width="27" height="27" rx="7" fill="#fff4ef" />
                <path
                  className="fill-burgundy"
                  d="M9 8.5h6c2 0 3.2 1.3 3.2 3 0 1.1-.4 1.9-1.2 2.5 1.1.6 1.6 1.6 1.6 2.8 0 1.9-1.5 3.2-3.4 3.2H9z"
                />
                <circle cx="19" cy="7.8" r="2.5" fill="#e8a18c" />
              </svg>
              <span className="text-[15px] font-bold leading-none tracking-tight">Bechedaw</span>
            </Link>
            <p className="mt-4 max-w-[320px] text-[13px] leading-5 text-white/85">
              Give good things a second life. Discover, buy, and sell pre-loved products with your community.
            </p>
            <ul className="mt-4 flex gap-[7px]" aria-label="Social media links">
              {socials.map(({ label, href, icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex size-[30px] items-center justify-center rounded-full border border-white/20 text-white/90 transition-colors hover:bg-white/10"
                  >
                    {icon}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Navigation columns */}
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="mb-4 text-[10px] font-bold uppercase leading-4 tracking-[0.08em] text-[#e8a18c]">
                {column.title}
              </h3>
              <ul className="space-y-[7px]">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13px] leading-5 text-white/90 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom row */}
        <div className="mt-10 flex flex-col gap-4 border-t border-white/15 pt-5 text-[11px] font-semibold text-white/80 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 Bechedaw. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}