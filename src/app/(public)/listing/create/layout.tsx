import type { ReactNode } from "react"
import { redirect } from "next/navigation"
import { backendFetch } from "@/lib/api/server"
import type { BuyerMarketplaceProfile } from "@/lib/api/buyer"
import { resolveListingCreateAccess } from "@/lib/listing-create-access"

/**
 * Server-side access guard for `/listing/create`.
 *
 * Resolves the caller from the BetterAuth session cookie through the existing
 * `GET /api/v1/me` marketplace profile (trusted server-side data; never a
 * client-supplied role). The backend's `requireApprovedSeller` middleware
 * remains authoritative for every listing/image write; this guard only keeps
 * ineligible visitors out of the creation form.
 */
export default async function CreateListingLayout({
  children,
}: {
  children: ReactNode
}) {
  const me = await backendFetch<{ user: BuyerMarketplaceProfile }>("/api/v1/me")
  const profile = me.success && me.data?.user ? me.data.user : null
  const access = resolveListingCreateAccess(profile)

  if (!access.allowed) {
    redirect(access.redirectTo)
  }

  return children
}
