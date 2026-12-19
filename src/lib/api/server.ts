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
  method?: "GET" | "POST" | "PATCH" | "DELETE"
  body?: unknown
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

  const hasBody = init?.body !== undefined
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? "GET",
      headers: {
        accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      },
      body: hasBody ? JSON.stringify(init?.body) : undefined,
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
