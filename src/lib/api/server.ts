import { cookies } from "next/headers"
import type { ApiError, ApiResponse, ApiSuccess } from "@/lib/api/types"

/**
 * Server-side bridge between Next.js Server Components / Route Handlers and
 * the Express API.
 *
 * Better Auth keeps the session in a host-scoped cookie, so the Next server
 * can forward it to `GET /api/auth/token` to obtain a short-lived JWT and then
 * call the Express API with `Authorization: Bearer <token>`. The JWT never
 * leaves the server.
 *
 * Only import this module from Server Components or Route Handlers.
 */

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_AUTH_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

interface BackendInit {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
  body?: unknown
  /** Raw binary body (e.g. private verification document upload). */
  rawBody?: ArrayBuffer | Uint8Array
  /** Extra/override request headers. */
  headers?: Record<string, string>
}

export interface BackendResult<T> {
  status: number
  body: ApiResponse<T>
}

function failure(message: string, code: string): ApiError {
  return { success: false, message, error: { code } }
}

/** Exchanges the incoming Better Auth session cookie for a backend JWT. */
export async function getServerAuthToken(): Promise<string | null> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ")
  if (!cookieHeader) return null

  try {
    const res = await fetch(`${API_BASE}/api/auth/token`, {
      method: "GET",
      headers: { accept: "application/json", cookie: cookieHeader },
      cache: "no-store",
    })
    if (!res.ok) return null
    const data = (await res.json()) as { token?: unknown }
    return typeof data.token === "string" && data.token.length > 0 ? data.token : null
  } catch {
    return null
  }
}

/** Authenticated request to the Express API that keeps the upstream status. */
export async function backendRequest<T>(
  path: string,
  init?: BackendInit,
): Promise<BackendResult<T>> {
  const token = await getServerAuthToken()
  if (!token) {
    return {
      status: 401,
      body: failure(
        "Your session has expired. Please sign in again to continue.",
        "UNAUTHENTICATED",
      ),
    }
  }

  const hasJsonBody = init?.body !== undefined
  const hasRawBody = init?.rawBody !== undefined
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? "GET",
      headers: {
        accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(hasJsonBody ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
      body: hasRawBody
        ? (init?.rawBody as BodyInit)
        : hasJsonBody
          ? JSON.stringify(init?.body)
          : undefined,
      cache: "no-store",
    })

    if (res.status === 204) {
      const empty: ApiSuccess<T> = {
        success: true,
        message: "OK",
        data: undefined as T,
      }
      return { status: 204, body: empty }
    }

    let parsed: unknown = null
    try {
      parsed = await res.json()
    } catch {
      parsed = null
    }

    if (parsed && typeof parsed === "object" && "success" in parsed) {
      return { status: res.status, body: parsed as ApiResponse<T> }
    }

    return {
      status: res.status,
      body: failure(
        res.ok
          ? "The server returned an unexpected response."
          : `Request failed with status ${res.status}.`,
        "UPSTREAM_ERROR",
      ),
    }
  } catch {
    return {
      status: 502,
      body: failure(
        "We couldn't reach the Bechedaw server. Make sure the backend is running and try again.",
        "NETWORK_ERROR",
      ),
    }
  }
}

/** Convenience wrapper returning only the `ApiResponse` envelope. */
export async function backendFetch<T>(
  path: string,
  init?: BackendInit,
): Promise<ApiResponse<T>> {
  const { body } = await backendRequest<T>(path, init)
  return body
}

function jsonFailure(message: string, code: string): ApiError {
  return { success: false, message, error: { code } }
}

/**
 * Authenticated raw/binary GET proxy (e.g. admin-only verification document
 * downloads). Forwards only safe response headers and never buffers the body.
 */
export async function backendRawResponse(path: string): Promise<Response> {
  const token = await getServerAuthToken()
  if (!token) {
    return new Response(
      JSON.stringify(
        jsonFailure(
          "Your session has expired. Please sign in again to continue.",
          "UNAUTHENTICATED",
        ),
      ),
      { status: 401, headers: { "content-type": "application/json" } },
    )
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "GET",
      headers: {
        accept: "*/*",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    })

    const forwarded = new Headers()
    for (const name of [
      "content-type",
      "content-disposition",
      "content-length",
      "x-content-type-options",
      "cache-control",
      "content-security-policy",
      "referrer-policy",
    ] as const) {
      const value = res.headers.get(name)
      if (value !== null) forwarded.set(name, value)
    }
    if (!forwarded.has("content-type")) {
      forwarded.set("content-type", "application/octet-stream")
    }
    if (!forwarded.has("cache-control") && res.ok) {
      forwarded.set("cache-control", "private, no-store")
    }
    if (!forwarded.has("x-content-type-options")) {
      forwarded.set("x-content-type-options", "nosniff")
    }

    return new Response(res.body, { status: res.status, headers: forwarded })
  } catch {
    return new Response(
      JSON.stringify(
        jsonFailure(
          "We couldn't reach the Bechedaw server. Please try again.",
          "NETWORK_ERROR",
        ),
      ),
      { status: 502, headers: { "content-type": "application/json" } },
    )
  }
}
