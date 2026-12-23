import { NextResponse } from "next/server"

/**
 * Optional demo-login helper for the sign-in page.
 *
 * Seeded demo accounts (see `bechedaw-server/src/scripts/seed-demo-users.ts`)
 * are convenient for demos and grading, but their shared password must never
 * be compiled into the browser bundle. This server-only endpoint therefore
 * hands the credentials to the sign-in page only when BOTH server environment
 * variables are set:
 *
 *   DEMO_LOGIN_ENABLED=true        # feature switch (absent/false = disabled)
 *   DEMO_LOGIN_PASSWORD=<secret>   # the seeded demo accounts' shared password
 *
 * When disabled the endpoint answers 404 and the sign-in page simply hides
 * the demo panel — normal email/password and Google sign-in are unaffected.
 * Never enable this in production, and never set these as NEXT_PUBLIC_*:
 * server-only environment variables are not inlined into client JavaScript.
 */
const DEMO_ACCOUNTS = [
  { email: "buyer@bechedaw.com", name: "Tasnim Rahman", role: "user", label: "Buyer" },
  { email: "seller@bechedaw.com", name: "Rafi Ahmed", role: "seller", label: "Seller" },
  { email: "admin@bechedaw.com", name: "Bechedaw Admin", role: "admin", label: "Admin" },
] as const

// Route handlers may otherwise be statically evaluated; the flag must be read
// per request so toggling the environment takes effect without a rebuild.
export const dynamic = "force-dynamic"

export async function GET() {
  if (process.env.DEMO_LOGIN_ENABLED !== "true") {
    return NextResponse.json(
      { success: false, message: "Not found.", error: { code: "NOT_FOUND" } },
      { status: 404 },
    )
  }

  const password = process.env.DEMO_LOGIN_PASSWORD
  if (!password) {
    return NextResponse.json(
      {
        success: false,
        message: "Demo login is enabled but no demo password is configured.",
        error: { code: "DEMO_PASSWORD_NOT_CONFIGURED" },
      },
      { status: 404 },
    )
  }

  return NextResponse.json({
    success: true,
    message: "OK",
    data: { accounts: DEMO_ACCOUNTS, password },
  })
}
