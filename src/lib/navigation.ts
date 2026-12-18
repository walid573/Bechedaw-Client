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

/** Account menu links for the signed-in user's role. */
export function getAccountLinks(role: UserRole): AccountLink[] {
  const dashboard =
    role === "seller"
      ? { href: "/dashboard/seller", label: "Seller Dashboard", icon: "dashboard" as const }
      : role === "admin"
        ? { href: "/dashboard/admin", label: "Admin Dashboard", icon: "dashboard" as const }
        : { href: "/dashboard/user", label: "Dashboard", icon: "dashboard" as const }

  const links: AccountLink[] = [dashboard]

  if (role === "seller") {
    links.push({ href: "/dashboard/seller/listings", label: "My Listings", icon: "listings" })
  }

  links.push(
    { href: "/dashboard/user/orders", label: "My Orders", icon: "orders" },
    { href: "/dashboard/user/settings", label: "Profile Settings", icon: "settings" }
  )

  return links
}

/** Make heading-style labels for the auth pages. */
export function roleLabel(role: UserRole): string {
  if (role === "seller") return "Seller account"
  if (role === "admin") return "Admin account"
  return "Buyer account"
}
