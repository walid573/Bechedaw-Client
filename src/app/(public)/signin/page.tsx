"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import {
  AuthPageShell,
  GoogleIcon,
  authFieldErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth-page-shell"
import {
  isValidEmail,
  oauthCallbackErrorMessage,
} from "@/lib/auth"
import { DASHBOARD_HOME } from "@/lib/navigation"
import type { UserRole } from "@/lib/types"
import { cn } from "@/lib/utils"

const SAFE_NEXT_ORIGIN = "https://bechedaw.local"

function getSafeNextPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null
  return raw
}

/**
 * Resolves where to send an authenticated user after login. Non-dashboard
 * destinations (checkout, listings, etc.) are preserved, while dashboard
 * destinations must match the freshly authenticated role's own section.
 */
export function resolvePostLoginDestination(
  rawNext: string | null,
  role: UserRole,
): string {
  const home = DASHBOARD_HOME[role]
  const nextPath = getSafeNextPath(rawNext)
  if (!nextPath) return home

  let pathname: string
  try {
    const parsed = new URL(nextPath, SAFE_NEXT_ORIGIN)
    if (parsed.origin !== SAFE_NEXT_ORIGIN) return home
    pathname = parsed.pathname
  } catch {
    return home
  }

  const isDashboardRoute = pathname === "/dashboard" || pathname.startsWith("/dashboard/")
  if (!isDashboardRoute) return nextPath

  const inOwnDashboard = pathname === home || pathname.startsWith(`${home}/`)
  return inOwnDashboard ? nextPath : home
}

function SignInContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawNext = searchParams.get("next")
  const { user, hydrated, login, signInWithGoogle } = useAuth()
  const role = user?.role
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [rememberMe, setRememberMe] = React.useState(true)
  const [submitting, setSubmitting] = React.useState(false)
  const [googleSubmitting, setGoogleSubmitting] = React.useState(false)
  const [errors, setErrors] = React.useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)
  const oauthErrorCode = searchParams.get("error")

  React.useEffect(() => {
    const message = oauthCallbackErrorMessage(oauthErrorCode)
    if (message) setFormError(message)
  }, [oauthErrorCode])

  // Single navigation point: wait until the fresh session and marketplace
  // profile role are ready, then resolve the role-safe destination.
  React.useEffect(() => {
    if (hydrated && role) {
      router.replace(resolvePostLoginDestination(rawNext, role))
    }
  }, [hydrated, role, rawNext, router])

  function validateEmail(value: string): string | undefined {
    if (!value.trim()) return "Enter your email address."
    if (!isValidEmail(value)) return "Enter a valid email address."
    return undefined
  }

  function validatePassword(value: string): string | undefined {
    if (!value) return "Enter your password."
    return undefined
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting || googleSubmitting) return
    setNotice(null)
    setFormError(null)
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    }
    setErrors(nextErrors)
    if (nextErrors.email || nextErrors.password) return

    setSubmitting(true)
    const result = await login(email, password, rememberMe)
    if (!result.ok) {
      setFormError(result.error)
      setSubmitting(false)
      return
    }
    // The hydration/role effect above owns the redirect after the fresh
    // marketplace profile is loaded. Keep the form disabled until it runs.
  }

  async function handleGoogleSignIn() {
    if (submitting || googleSubmitting) return
    setNotice(null)
    setFormError(null)
    setGoogleSubmitting(true)

    const safeNext = rawNext && getSafeNextPath(rawNext) ? rawNext : null
    const callbackPath = safeNext
      ? `/signin?next=${encodeURIComponent(safeNext)}`
      : "/dashboard"
    const errorCallbackPath = safeNext
      ? `/signin?next=${encodeURIComponent(safeNext)}`
      : "/signin"

    const result = await signInWithGoogle({
      callbackURL: new URL(callbackPath, window.location.origin).toString(),
      errorCallbackURL: new URL(errorCallbackPath, window.location.origin).toString(),
    })

    if (!result.ok) {
      setFormError(result.error)
      setGoogleSubmitting(false)
    }
    // On success the browser is redirected to Google; keep controls disabled
    // until navigation completes.
  }

  // Demo credentials are fetched from a server-only endpoint that is enabled
  // by the DEMO_LOGIN_ENABLED environment flag; the password is never part of
  // the client bundle. When the endpoint is disabled (404) the demo panel is
  // hidden and normal email/password + Google sign-in are unaffected.
  const [demoAccounts, setDemoAccounts] = React.useState<
    Array<{ email: string; label: string }>
  | null>(null)
  const demoPasswordRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch("/api/demo-accounts", { cache: "no-store" })
        if (!res.ok) return
        const data = (await res.json()) as {
          success?: boolean
          data?: { accounts?: Array<{ email: string; label: string }>; password?: unknown }
        }
        const accounts = data?.data?.accounts
        const demoPassword = data?.data?.password
        if (
          cancelled ||
          !data?.success ||
          !Array.isArray(accounts) ||
          accounts.length === 0 ||
          typeof demoPassword !== "string" ||
          demoPassword.length === 0
        ) {
          return
        }
        demoPasswordRef.current = demoPassword
        setDemoAccounts(accounts)
      } catch {
        // Demo login stays hidden on any fetch failure.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail)
    setPassword(demoPasswordRef.current ?? "")
    setErrors({})
    setFormError(null)
    setNotice(null)
  }

  return (
    <AuthPageShell>
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-charcoal">Welcome back</h1>
        <p className="mt-1.5 text-sm leading-6 text-charcoal/60">
          Sign in to your Bechedaw account to continue.
        </p>
      </div>

      <button
        type="button"
        onClick={() => void handleGoogleSignIn()}
        disabled={submitting || googleSubmitting}
        aria-busy={googleSubmitting}
        className="mb-5 flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-charcoal/15 bg-white text-sm font-semibold text-charcoal transition-[background-color,scale,transform] duration-100 ease-out hover:bg-warm-ivory/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
      >
        <GoogleIcon />
        {googleSubmitting ? "Redirecting to Google..." : "Continue with Google"}
      </button>

      <div className="mb-5 flex items-center gap-4 text-sm text-charcoal/50">
        <span className="h-px flex-1 bg-charcoal/10" aria-hidden="true" />
        or
        <span className="h-px flex-1 bg-charcoal/10" aria-hidden="true" />
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <p
            role="alert"
            className="rounded-xl bg-burgundy/5 px-4 py-3 text-[13px] font-medium leading-5 text-burgundy"
          >
            {formError}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="rounded-xl bg-warm-ivory px-4 py-3 text-[13px] leading-5 text-charcoal/70"
          >
            {notice}
          </p>
        )}

        <div>
          <label htmlFor="signin-email" className={authLabelClass}>
            Email Address
          </label>
          <input
            id="signin-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
              setFormError(null)
            }}
            onBlur={() => {
              if (email.trim()) setErrors((prev) => ({ ...prev, email: validateEmail(email) }))
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "signin-email-error" : undefined}
            className={authInputClass}
          />
          {errors.email && (
            <p id="signin-email-error" className={authFieldErrorClass}>
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label htmlFor="signin-password" className="block text-sm font-medium text-charcoal">
              Password
            </label>
            <button
              type="button"
              onClick={() =>
                setNotice("Password reset isn't connected in this demo yet. Use a demo account below.")
              }
              className="rounded text-[13px] text-burgundy transition-colors duration-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input
              id="signin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
                setFormError(null)
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "signin-password-error" : undefined}
              className={cn(authInputClass, "pr-12")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-1 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-charcoal/50 transition-colors duration-100 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p id="signin-password-error" className={authFieldErrorClass}>
              {errors.password}
            </p>
          )}
        </div>

        <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="size-4 accent-burgundy"
          />
          <span className="text-sm text-charcoal/65">Remember me for 30 days</span>
        </label>

        <button
          type="submit"
          disabled={submitting || googleSubmitting}
          className={cn(
            authPrimaryButtonClass,
            "disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
          )}
        >
          {submitting ? "Signing In..." : "Sign In"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-charcoal/60">
        Don&apos;t have an account?{" "}
        <Link
          href={
            rawNext && getSafeNextPath(rawNext)
              ? `/signup?next=${encodeURIComponent(rawNext)}`
              : "/signup"
          }
          className="rounded font-semibold text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
        >
          Create Account
        </Link>
      </p>

      {demoAccounts && (
      <div className="mt-6 rounded-2xl bg-warm-ivory/70 p-4">
        <p className="text-sm font-semibold text-charcoal">Try a demo account</p>
        <p className="mt-0.5 text-[13px] leading-5 text-charcoal/60">
          Password for all three: <span className="font-semibold text-charcoal">••••••••••••</span> (filled automatically)
        </p>
        <div className="mt-2 space-y-0.5">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemo(account.email)}
              className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-2 text-left text-[13px] text-charcoal transition-[background-color,scale,transform] duration-100 ease-out hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-1 active:scale-[0.99]"
            >
              <span className="truncate font-medium">{account.email}</span>
              <span className="shrink-0 font-semibold text-burgundy">{account.label}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 px-2 text-[13px] leading-5 text-charcoal/60">
          Demo accounts use the shared backend auth service. You can also create your own account.
        </p>
      </div>
      )}
    </AuthPageShell>
  )
}

export default function SignInPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center bg-warm-ivory text-sm text-charcoal/55">
          Loading sign-in…
        </div>
      }
    >
      <SignInContent />
    </React.Suspense>
  )
}