import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  for (const key of ["status", "page", "limit"] as const) {
    const val = searchParams.get(key)
    if (val !== null && val !== "") qs.set(key, val)
  }
  const query = qs.toString()
  const path = query
    ? `/api/v1/admin/seller-applications?${query}`
    : "/api/v1/admin/seller-applications"
  const { status, body } = await backendRequest(path)
  return NextResponse.json(body, { status })
}
