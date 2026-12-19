import type { UserRole } from "@/lib/types"

export interface NavLink {
  href: string
  label: string
}

export const navLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/browse", label: "Browse Listings" },
  { href: "/#categories", label: "Categories" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
]

export type AccountIcon = "dashboard" | "listings" | "orders" | "settings"

export interface AccountLink {
  href: string
  label: string
  icon: AccountIcon
}

/** Landing route for each role inside the role-guarded dashboard area. */
export const DASHBOARD_HOME: Record<UserRole, string> = {
  user: "/dashboard/buyer",
  seller: "/dashboard/seller",
  admin: "/dashboard/admin",
}

const DASHBOARD_LABELS: Record<UserRole, string> = {
  user: "Buyer Dashboard",
  seller: "Seller Dashboard",
  admin: "Admin Dashboard",
}

/** Account menu links for the signed-in user's role. */
export function getAccountLinks(role: UserRole): AccountLink[] {
  const base = DASHBOARD_HOME[role]
  const links: AccountLink[] = [
    { href: base, label: DASHBOARD_LABELS[role], icon: "dashboard" },
  ]

  if (role === "seller") {
    links.push({ href: `${base}/listings`, label: "My Listings", icon: "listings" })
  }

  links.push(
    { href: `${base}/orders`, label: "My Orders", icon: "orders" },
    { href: `${base}/settings`, label: "Profile Settings", icon: "settings" }
  )

  return links
}

/** Make heading-style labels for the auth pages. */
export function roleLabel(role: UserRole): string {
  if (role === "seller") return "Seller account"
  if (role === "admin") return "Admin account"
  return "Buyer account"
}
