import { NextResponse } from "next/server"

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_AUTH_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

/**
 * `POST /api/ai/assistant`
 *
 * Proxies Bechedaw Assistant requests to the Express backend.
 * The backend endpoint is public (no JWT required), so no authentication
 * credentials are forwarded. The Gemini API key never leaves the backend.
 */
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid request body.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { message, conversation } = body as {
    message?: unknown
    conversation?: unknown
  }

  if (typeof message !== "string" || !message.trim()) {
    return NextResponse.json(
      {
        success: false,
        message: "Message is required.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  try {
    const res = await fetch(`${API_BASE}/api/v1/ai/assistant`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: message.trim(),
        ...(conversation ? { conversation } : {}),
      }),
      cache: "no-store",
    })

    const data = await res.json()
    const retryAfter = res.headers.get("retry-after")
    return NextResponse.json(data, {
      status: res.status,
      ...(retryAfter ? { headers: { "Retry-After": retryAfter } } : {}),
    })
  } catch {
    return NextResponse.json(
      {
        success: false,
        message:
          "We couldn't reach the Bechedaw server. Please try again later.",
        error: { code: "NETWORK_ERROR" },
      },
      { status: 502 },
    )
  }
}
