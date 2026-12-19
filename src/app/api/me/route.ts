import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

export interface MarketplaceProfile {
  id: string
  name: string
  email: string
  image: string | null
  phone: string
  city: string
  bio: string
  language: "en" | "bn"
  currency: "BDT" | "USD"
  role: "user" | "seller" | "admin"
  sellerStatus: "none" | "pending" | "approved" | "rejected"
  createdAt: string | null
}

/**
 * Proxies GET /api/v1/me using the Better Auth session cookie exchanged for a
 * backend JWT on the server. Returns the authoritative marketplace profile
 * (role and sellerStatus) so the frontend never trusts a stale session role.
 */
export async function GET() {
  const { status, body } = await backendRequest<{ user: MarketplaceProfile }>("/api/v1/me")
  return NextResponse.json(body, { status })
}
