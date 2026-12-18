"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, Eye, EyeOff } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import {
  AuthPageShell,
  GoogleIcon,
  authFieldErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth-page-shell"
import { PASSWORD_RULES, demoAccountFor, isValidEmail, passwordIsValid } from "@/lib/auth"
import { cn } from "@/lib/utils"

interface FieldErrors {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
  terms?: string
}

export default function SignUpPage() {
  const router = useRouter()
  const { user, hydrated, signup } = useAuth()
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [agreed, setAgreed] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [errors, setErrors] = React.useState<FieldErrors>({})
  const [formError, setFormError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (hydrated && user) router.replace("/")
  }, [hydrated, user, router])

  function validate(next: {
    name: string
    email: string
    password: string
    confirmPassword: string
    agreed: boolean
  }): FieldErrors {
    const nextErrors: FieldErrors = {}
    if (next.name.trim().length < 2) nextErrors.name = "Enter your full name."
    if (!next.email.trim()) nextErrors.email = "Enter your email address."
    else if (!isValidEmail(next.email)) nextErrors.email = "Enter a valid email address."
    else if (demoAccountFor(next.email)) {
      nextErrors.email = "This email already has an account. Sign in instead."
    }
    if (!next.password) nextErrors.password = "Create a password."
    else if (!passwordIsValid(next.password)) {
      nextErrors.password = "Use 8+ characters with 1 uppercase letter and 1 number."
    }
    if (!next.confirmPassword) nextErrors.confirmPassword = "Re-enter your password."
    else if (next.confirmPassword !== next.password) {
      nextErrors.confirmPassword = "Passwords do not match."
    }
    if (!next.agreed) nextErrors.terms = "Please accept the Terms and Privacy Policy to continue."
    return nextErrors
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setNotice(null)
    setFormError(null)
    const nextErrors = validate({ name, email, password, confirmPassword, agreed })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    const result = await signup(name, email, password)
    if (!result.ok) {
      setFormError(result.error)
      setSubmitting(false)
      return
    }
    router.replace("/")
  }

  return (
    <AuthPageShell>
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-charcoal">Create your account</h1>
        <p className="mt-1.5 text-sm leading-6 text-charcoal/60">
          Join Bechedaw and start exploring pre-loved finds.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setNotice("Google sign-up isn't connected in this demo yet. Use the form below.")
          setFormError(null)
        }}
        className="mb-5 flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-charcoal/15 bg-white text-sm font-semibold text-charcoal transition-[background-color,scale,transform] duration-100 ease-out hover:bg-warm-ivory/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
      >
        <GoogleIcon />
        Continue with Google
      </button>

      <p className="mb-5 text-center text-sm text-charcoal/50">or</p>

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
          <label htmlFor="signup-name" className={authLabelClass}>
            Full Name
          </label>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Tasnim Rahman"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
              setFormError(null)
            }}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "signup-name-error" : undefined}
            className={authInputClass}
          />
          {errors.name && (
            <p id="signup-name-error" className={authFieldErrorClass}>
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-email" className={authLabelClass}>
            Email Address
          </label>
          <input
            id="signup-email"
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
              if (email.trim()) {
                setErrors((prev) => ({
                  ...prev,
                  email: !isValidEmail(email)
                    ? "Enter a valid email address."
                    : demoAccountFor(email)
                      ? "This email already has an account. Sign in instead."
                      : undefined,
                }))
              }
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "signup-email-error" : undefined}
            className={authInputClass}
          />
          {errors.email && (
            <p id="signup-email-error" className={authFieldErrorClass}>
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-password" className={authLabelClass}>
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
                setFormError(null)
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "signup-password-error" : "signup-password-rules"}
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
          <ul id="signup-password-rules" className="mt-2.5 flex flex-wrap gap-x-4 gap-y-2">
            {PASSWORD_RULES.map((rule) => {
              const met = rule.test(password)
              return (
                <li key={rule.label} className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "flex size-4 items-center justify-center rounded border transition-colors duration-150",
                      met
                        ? "border-burgundy bg-burgundy text-white"
                        : "border-charcoal/25 bg-transparent"
                    )}
                    aria-hidden="true"
                  >
                    {met && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span
                    className={cn(
                      "text-[13px] leading-4 transition-colors duration-150",
                      met ? "font-medium text-charcoal" : "text-charcoal/55"
                    )}
                  >
                    {rule.label}
                  </span>
                </li>
              )
            })}
          </ul>
          {errors.password && (
            <p id="signup-password-error" className={authFieldErrorClass}>
              {errors.password}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-confirm-password" className={authLabelClass}>
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="signup-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                }
                setFormError(null)
              }}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? "signup-confirm-password-error" : undefined}
              className={cn(authInputClass, "pr-12")}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((visible) => !visible)}
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              aria-pressed={showConfirmPassword}
              className="absolute right-1 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-charcoal/50 transition-colors duration-100 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
            >
              {showConfirmPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p id="signup-confirm-password-error" className={authFieldErrorClass}>
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <div>
          <label className="flex min-h-11 cursor-pointer items-start gap-2.5 pt-2">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => {
                setAgreed(event.target.checked)
                if (errors.terms) setErrors((prev) => ({ ...prev, terms: undefined }))
                setFormError(null)
              }}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? "signup-terms-error" : undefined}
              className="mt-0.5 size-4 shrink-0 accent-burgundy"
            />
            <span className="text-sm leading-5 text-charcoal/65">
              I agree to the Terms and Privacy Policy.
            </span>
          </label>
          {errors.terms && (
            <p id="signup-terms-error" className={authFieldErrorClass}>
              {errors.terms}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={cn(
            authPrimaryButtonClass,
            "disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
          )}
        >
          {submitting ? "Creating Account..." : "Create Account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-charcoal/60">
        Already have an account?{" "}
        <Link
          href="/signin"
          className="rounded font-semibold text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
        >
          Sign In
        </Link>
      </p>

      <p className="mt-4 text-center text-[13px] leading-5 text-charcoal/60">
        New accounts are created as buyers. To preview a seller or admin menu, use a demo account on
        the Sign In page.
      </p>
    </AuthPageShell>
  )
}
