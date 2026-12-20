import { NextResponse } from "next/server"

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_AUTH_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

/**
 * `GET /api/categories`
 *
 * Public proxy for `GET /api/v1/categories`. Returns category summaries with
 * `_id` and `name` so the frontend can build category selects without hardcoding
 * IDs or replacing the backend contract with slugs.
 */
export async function GET() {
  try {
    const res = await fetch(`${API_BASE}/api/v1/categories`, {
      method: "GET",
      headers: { accept: "application/json" },
      cache: "no-store",
    })

    let parsed: unknown = null
    try {
      parsed = await res.json()
    } catch {
      parsed = null
    }

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("success" in parsed)
    ) {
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
