import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const ALLOWED_PARAMS = [
  "status",
  "search",
  "categoryId",
  "sellerId",
  "dateRange",
  "sort",
  "page",
  "limit",
] as const

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  for (const key of ALLOWED_PARAMS) {
    const val = searchParams.get(key)
    if (val !== null && val !== "") qs.set(key, val)
  }
  const query = qs.toString()
  const path = query ? `/api/v1/admin/listings?${query}` : "/api/v1/admin/listings"
  const { status, body } = await backendRequest(path)
  return NextResponse.json(body, { status })
}
