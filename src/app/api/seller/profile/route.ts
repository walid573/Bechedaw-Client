import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import type { SellerProfileUpdate } from "@/lib/api/seller"
import { patchSellerProfile } from "@/lib/data/seller-profile"

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

const STRING_FIELDS = [
  "name",
  "phone",
  "city",
  "bio",
  "businessName",
  "businessDescription",
  "image",
] as const

function parseUpdate(value: unknown): SellerProfileUpdate | null {
  if (!value || typeof value !== "object") return null
  const input = value as Record<string, unknown>
  const update: SellerProfileUpdate = {}
  let count = 0

  for (const field of STRING_FIELDS) {
    const candidate = input[field]
    if (candidate === undefined) continue
    if (typeof candidate !== "string") return null
    update[field] = candidate
    count += 1
  }
  if (typeof input.language === "string" && ["en", "bn"].includes(input.language)) {
    update.language = input.language as "en" | "bn"
    count += 1
  }
  if (typeof input.currency === "string" && ["BDT", "USD"].includes(input.currency)) {
    update.currency = input.currency as "BDT" | "USD"
    count += 1
  }

  return count > 0 ? update : null
}

/**
 * Best-effort sync of Better Auth's own user record so the navbar and session
 * reflect a new name / avatar without requiring a fresh sign-in.
 */
async function syncAuthUser(
  update: SellerProfileUpdate,
  request: Request,
): Promise<void> {
  const authUpdate: { name?: string; image?: string | null } = {}
  if (update.name) authUpdate.name = update.name
  if (update.image !== undefined) authUpdate.image = update.image || null
  if (Object.keys(authUpdate).length === 0) return

  const session = (await cookies()).get("better-auth.session_token")?.value
  if (!session) return

  try {
    await fetch(`${API_BASE}/api/auth/update-user`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: `better-auth.session_token=${encodeURIComponent(session)}`,
        origin: request.headers.get("origin") ?? "http://localhost:3000",
      },
      body: JSON.stringify(authUpdate),
      cache: "no-store",
    })
  } catch {
    // Marketplace profile is updated; the session will reconcile on refresh.
  }
}

export async function PATCH(request: Request) {
  let payload: unknown = null
  try {
    payload = await request.json()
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

  const update = parseUpdate(payload)
  if (!update) {
    return NextResponse.json(
      {
        success: false,
        message: "Provide at least one valid profile field.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body } = await patchSellerProfile(update)
  if (body.success) await syncAuthUser(update, request)
  return NextResponse.json(body, { status })
}
