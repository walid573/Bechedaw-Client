"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, LogOut, Sparkles } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { Logo } from "@/components/logo"
import { roleLabel } from "@/lib/navigation"
import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const buttonClass = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-[background-color,scale,color,border-color] duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
  focusRing,
)

/**
 * Temporary shell for roles whose dashboard has not been built yet
 * (buyer / admin). It keeps the account controls reachable so a user can
 * always log out and switch to the right role.
 */
export function DashboardPlaceholder({
  title,
  description,
}: {
  title: string
  description: string
}) {
  const router = useRouter()
  const { user, logout } = useAuth()
  const [loggingOut, setLoggingOut] = React.useState(false)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    const result = await logout()
    if (result?.ok === false) {
      setLoggingOut(false)
      return
    }
    router.replace("/signin")
  }

  return (
    <div className="flex min-h-svh flex-col bg-warm-ivory text-charcoal">
      <header className="flex h-16 items-center justify-between gap-3 border-b border-burgundy/10 bg-white px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-1.5">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-charcoal/65 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Back to site</span>
            <span className="sm:hidden">Home</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-charcoal/65 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy",
              focusRing,
            )}
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-burgundy/10 bg-white p-6 text-center sm:p-8">
          <span
            className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy"
            aria-hidden="true"
          >
            <Sparkles className="size-5" />
          </span>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-charcoal">
            {title} is on its way
          </h1>
          <p className="mt-2 text-sm leading-6 text-charcoal/60">{description}</p>

          {user && (
            <p className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 rounded-full bg-warm-ivory px-3.5 py-1.5 text-xs text-charcoal/65">
              Signed in as
              <span className="font-semibold text-charcoal">{user.name}</span>
              <span className="text-charcoal/30" aria-hidden="true">
                &middot;
              </span>
              <span>{roleLabel(user.role)}</span>
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className={cn(
                buttonClass,
                "bg-burgundy text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] hover:bg-burgundy/90",
              )}
            >
              <LogOut className="size-4" aria-hidden="true" />
              Log out &amp; switch account
            </button>
            <Link
              href="/browse"
              className={cn(
                buttonClass,
                "border border-charcoal/15 bg-white text-charcoal hover:border-burgundy/40 hover:text-burgundy",
              )}
            >
              Browse listings
            </Link>
          </div>

          <p className="mt-5 text-xs leading-5 text-charcoal/45">
            Using a seller account? The Seller Hub is ready — log in with a seller account to open
            it.
          </p>
        </div>
      </main>
    </div>
  )
}
