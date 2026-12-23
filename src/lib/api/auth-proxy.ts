/**
 * Same-origin Better Auth proxy.
 *
 * The browser talks to `/api/auth/*` on the Next.js origin so the Better Auth
 * session/state cookies are host-only to the frontend origin. Next.js server
 * proxies (`/api/me`, `/api/orders`, etc.) can then read that cookie via
 * `cookies()` and exchange it for a backend JWT. This module forwards each
 * request to the Express backend's real `/api/auth/*` handler.
 *
 * Only the `/api/auth` path prefix is accepted, and the upstream base URL is
 * intentionally resolved without `NEXT_PUBLIC_AUTH_URL` (which is the frontend
 * origin) to prevent proxy loops.
 */

const AUTH_PATH_PREFIX = "/api/auth"
const BACKEND_FALLBACK = "http://localhost:5000"

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "expect",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
])

/** Backend origin used by the auth proxy (never the frontend origin). */
export function getAuthProxyUpstreamBaseUrl(): string {
  const configured =
    process.env.API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    BACKEND_FALLBACK
  return configured.replace(/\/+$/, "")
}

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  })
}

function isAuthPath(pathname: string): boolean {
  return (
    pathname === AUTH_PATH_PREFIX || pathname.startsWith(`${AUTH_PATH_PREFIX}/`)
  )
}

/** Returns all Set-Cookie values independently (never comma-joined). */
function getSetCookieHeaders(headers: Headers): string[] {
  const withGetSetCookie = headers as Headers & {
    getSetCookie?: () => string[]
  }
  if (typeof withGetSetCookie.getSetCookie === "function") {
    return withGetSetCookie.getSetCookie()
  }
  const single = headers.get("set-cookie")
  return single ? [single] : []
}

/**
 * Rewrites only same-backend absolute redirects to the frontend origin.
 * External redirects (e.g. Google OAuth) and relative redirects pass through.
 */
function rewriteLocationHeader(
  location: string | null,
  incomingOrigin: string,
  upstreamOrigin: string,
): string | null {
  if (!location) return null
  if (location.startsWith("/") && !location.startsWith("//")) return location
  try {
    const parsed = new URL(location)
    if (parsed.origin === upstreamOrigin) {
      return `${incomingOrigin}${parsed.pathname}${parsed.search}${parsed.hash}`
    }
  } catch {
    // Leave malformed/non-URL Location values untouched.
  }
  return location
}

export async function proxyAuthRequest(
  request: Request,
  upstreamBaseUrl: string,
): Promise<Response> {
  let incomingUrl: URL
  let upstreamBase: URL
  try {
    incomingUrl = new URL(request.url)
    upstreamBase = new URL(upstreamBaseUrl)
  } catch {
    return jsonError("Authentication proxy is misconfigured.", 500)
  }

  if (!isAuthPath(incomingUrl.pathname)) {
    return jsonError("Not found.", 404)
  }

  // Never forward back to this same Next.js server (avoids redirect loops).
  if (upstreamBase.origin === incomingUrl.origin) {
    return jsonError("Authentication proxy upstream cannot be this origin.", 500)
  }

  const upstreamUrl = new URL(upstreamBase.origin)
  // Keep any configured base path (if present) joined with /api/auth.
  upstreamUrl.pathname = `${upstreamBase.pathname.replace(/\/+$/, "")}${incomingUrl.pathname}`
  upstreamUrl.search = incomingUrl.search

  const requestHeaders = new Headers()
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase()
    if (
      HOP_BY_HOP_HEADERS.has(lower) ||
      lower === "host" ||
      lower === "content-length" ||
      lower === "accept-encoding"
    ) {
      return
    }
    requestHeaders.append(key, value)
  })
  requestHeaders.set("x-forwarded-host", incomingUrl.host)
  requestHeaders.set("x-forwarded-proto", incomingUrl.protocol.replace(/:$/, ""))

  const method = request.method.toUpperCase()
  const init: RequestInit = {
    method,
    headers: requestHeaders,
    redirect: "manual",
    cache: "no-store",
  }

  if (method !== "GET" && method !== "HEAD") {
    try {
      const body = await request.arrayBuffer()
      if (body.byteLength > 0) init.body = body
    } catch {
      return jsonError("Invalid authentication request body.", 400)
    }
  }

  let upstreamResponse: Response
  try {
    upstreamResponse = await fetch(upstreamUrl, init)
  } catch {
    return jsonError("Authentication service is unavailable.", 502)
  }

  const responseHeaders = new Headers()
  upstreamResponse.headers.forEach((value, key) => {
    const lower = key.toLowerCase()
    if (
      HOP_BY_HOP_HEADERS.has(lower) ||
      lower === "set-cookie" ||
      lower === "content-encoding" ||
      lower === "content-length" ||
      lower === "location"
    ) {
      return
    }
    responseHeaders.append(key, value)
  })

  const location = rewriteLocationHeader(
    upstreamResponse.headers.get("location"),
    incomingUrl.origin,
    upstreamBase.origin,
  )
  if (location) responseHeaders.set("location", location)

  for (const cookie of getSetCookieHeaders(upstreamResponse.headers)) {
    responseHeaders.append("set-cookie", cookie)
  }

  const noBody =
    method === "HEAD" ||
    upstreamResponse.status === 204 ||
    upstreamResponse.status === 205 ||
    upstreamResponse.status === 304

  return new Response(noBody ? null : await upstreamResponse.arrayBuffer(), {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  })
}
