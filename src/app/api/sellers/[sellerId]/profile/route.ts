import { NextResponse } from "next/server"

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_AUTH_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

interface RouteContext {
  params: Promise<{ sellerId: string }>
}

/**
 * `GET /api/sellers/[sellerId]/profile`
 *
 * Public proxy for `GET /api/v1/sellers/:sellerId/profile`. Only forwards the
 * allowlisted pagination/sort query params and preserves the backend status,
 * envelope and error codes (including 404 for unavailable sellers).
 */
export async function GET(request: Request, context: RouteContext) {
  const { sellerId } = await context.params
  const incoming = new URL(request.url).searchParams

  const forwarded = new URLSearchParams()
  for (const key of ["page", "limit", "sort"]) {
    const value = incoming.get(key)
    if (value !== null) forwarded.set(key, value)
  }
  const qs = forwarded.toString()

  try {
    const res = await fetch(
      `${API_BASE}/api/v1/sellers/${encodeURIComponent(sellerId)}/profile${qs ? `?${qs}` : ""}`,
      {
        method: "GET",
        headers: { accept: "application/json" },
        cache: "no-store",
      },
    )

    let parsed: unknown = null
    try {
      parsed = await res.json()
    } catch {
      parsed = null
    }

    if (!parsed || typeof parsed !== "object" || !("success" in parsed)) {
      return NextResponse.json(
        {
          success: false,
          message: "The server returned an unexpected response.",
          error: { code: "UPSTREAM_ERROR" },
        },
        { status: res.ok ? 502 : res.status },
      )
    }

    return NextResponse.json(parsed, { status: res.status })
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "We couldn't reach the Bechedaw server. Make sure the backend is running and try again.",
        error: { code: "NETWORK_ERROR" },
      },
      { status: 502 },
    )
  }
}
