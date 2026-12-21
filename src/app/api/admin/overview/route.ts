import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { AdminOverviewData } from "@/lib/api/admin"

/**
 * Proxies `GET /api/v1/admin/overview` (platform-wide aggregation statistics).
 * The JWT is minted server-side from the Better Auth session cookie, so the
 * admin token never reaches the browser and the backend stays the only
 * authority for role checks.
 */
export async function GET() {
  const { status, body } = await backendRequest<AdminOverviewData>(
    "/api/v1/admin/overview",
  )
  return NextResponse.json(body, { status })
}
