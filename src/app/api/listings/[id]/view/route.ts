import { NextResponse } from "next/server"

interface RouteContext {
  params: Promise<{ id: string }>
}

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i
const VIEW_COOKIE_MAX_AGE_SECONDS = 30 * 60

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_AUTH_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

function viewerCookieName(listingId: string): string {
  return `bechedaw_bv_${listingId}`
}

function hasViewerCookie(request: Request, name: string): boolean {
  const cookieHeader = request.headers.get("cookie") ?? ""
  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .some((part) => part === `${name}=1` || part.startsWith(`${name}=`))
}

/**
 * `POST /api/listings/:id/view`
 *
 * Records one popularity view for a listing. The backend endpoint is public
 * (no JWT), so this proxy calls it directly instead of through the
 * authenticated server bridge. A per-browser cookie (30 minutes)
 * deduplicates repeat visits before the backend is even called; the backend
 * additionally deduplicates by viewer key. Only the listing id and a
 * forwarded viewer hint leave this route — clients can never supply a
 * view count.
 */
export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params
  if (!OBJECT_ID_PATTERN.test(id)) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid listing id.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const cookieName = viewerCookieName(id)
  if (hasViewerCookie(request, cookieName)) {
    return NextResponse.json(
      {
        success: true,
        message: "Listing view already counted",
        data: { id, counted: false },
      },
      { status: 200 },
    )
  }

  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  let status: number
  let body: unknown
  try {
    const res = await fetch(`${API_BASE}/api/v1/listings/${encodeURIComponent(id)}/view`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "x-viewer-key": forwardedFor || "unknown",
      },
      cache: "no-store",
    })
    status = res.status
    body = await res.json().catch(() => null)
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "We couldn't reach the Bechedaw server. Please try again.",
        error: { code: "NETWORK_ERROR" },
      },
      { status: 502 },
    )
  }

  if (!body || typeof body !== "object" || !("success" in body)) {
    return NextResponse.json(
      {
        success: false,
        message: "The server returned an unexpected response.",
        error: { code: "UPSTREAM_ERROR" },
      },
      { status: status >= 200 && status < 300 ? 502 : status },
    )
  }

  const response = NextResponse.json(body, { status })
  if ((body as { success?: unknown }).success === true) {
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : ""
    response.headers.append(
      "set-cookie",
      `${cookieName}=1; Path=/api/listings; Max-Age=${VIEW_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`,
    )
  }
  return response
}
