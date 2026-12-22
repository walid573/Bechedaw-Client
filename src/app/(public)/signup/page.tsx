"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, User, Upload, Check } from "lucide-react"
import { useAuth, type SignupIntent } from "@/components/auth-provider"
import {
  AuthPageShell,
  GoogleIcon,
  authFieldErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth-page-shell"
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULES,
  isValidEmail,
  oauthCallbackErrorMessage,
  resolvePostSignupDestination,
  validatePassword,
} from "@/lib/auth"
import {
  persistMarketplaceAvatar,
  saveAvatarFile,
  validateAvatarFile,
} from "@/lib/avatar"
import { cn } from "@/lib/utils"

interface SignupFieldErrors {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
  terms?: string
  image?: string
}

function SignUpContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { signup, signInWithGoogle, refreshProfile } = useAuth()
  const [role, setRole] = React.useState<SignupIntent>("buy")
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [image, setImage] = React.useState<File | null>(null)
  const [imagePreview, setImagePreview] = React.useState<string | null>(null)
  const [terms, setTerms] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [googleSubmitting, setGoogleSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = React.useState<SignupFieldErrors>({})
  const [postSignupNotice, setPostSignupNotice] = React.useState<{
    destination: string
    message: string
  } | null>(null)
  const previewUrlRef = React.useRef<string | null>(null)
  const imageInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    },
    [],
  )

  const oauthErrorCode = searchParams.get("error")
  React.useEffect(() => {
    const message = oauthCallbackErrorMessage(oauthErrorCode)
    if (message) setError(message)
  }, [oauthErrorCode])

  const passwordRequirements = {
    length:
      password.length >= PASSWORD_MIN_LENGTH &&
      password.length <= PASSWORD_MAX_LENGTH,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
  }

  function validate(): boolean {
    const errors: SignupFieldErrors = {}

    if (!name.trim()) errors.name = "Full name is required."
    if (!email.trim()) errors.email = "Email address is required."
    else if (!isValidEmail(email)) errors.email = "Enter a valid email address."
    if (!password) errors.password = "Password is required."
    else {
      const passwordError = validatePassword(password)
      if (passwordError) errors.password = passwordError
    }
    if (!confirmPassword) errors.confirmPassword = "Please confirm your password."
    else if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match."
    if (!terms) errors.terms = "You must agree to the Terms and Conditions and Privacy Policy."

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (submitting || googleSubmitting) return
    setError(null)
    if (!validate()) return

    if (image) {
      const imageError = validateAvatarFile(image)
      if (imageError) {
        setFieldErrors((previous) => ({ ...previous, image: imageError }))
        return
      }
    }

    setSubmitting(true)
    try {
      // Create the account first. The typed onboarding intent is never sent to
      // BetterAuth as a role: both Buy and Sell start as a normal buyer.
      const result = await signup(name, email, password, role)
      if (!result.ok) {
        setError(result.error)
        return
      }

      const destination = resolvePostSignupDestination(searchParams.get("next"), role)

      // Avatar uploads require an authenticated session, so this runs only
      // after signup succeeded. Failure never rolls back the new account.
      if (image) {
        const avatarOutcome = await saveAvatarFile(image, {
          persistImage: persistMarketplaceAvatar,
        })
        if (!avatarOutcome.ok) {
          setPostSignupNotice({
            destination,
            message: `Your account was created, but your profile photo could not be saved. ${avatarOutcome.message} You can upload a photo later in Profile Settings.`,
          })
          return
        }
        await refreshProfile().catch(() => null)
      }

      router.replace(destination)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogleSignIn() {
    if (submitting || googleSubmitting) return
    setError(null)
    setGoogleSubmitting(true)

    const rawNext = searchParams.get("next")
    const safeNext =
      rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
        ? rawNext
        : null
    // Existing users return through /signin so the role-aware effect sends
    // them to the right dashboard. New Google users follow the selected
    // Buy/Sell onboarding intent, just like email signup.
    const callbackPath = safeNext
      ? `/signin?next=${encodeURIComponent(safeNext)}`
      : "/dashboard"
    const newUserDestination = resolvePostSignupDestination(safeNext, role)
    const errorCallbackPath = safeNext
      ? `/signup?next=${encodeURIComponent(safeNext)}`
      : "/signup"

    const result = await signInWithGoogle({
      callbackURL: new URL(callbackPath, window.location.origin).toString(),
      newUserCallbackURL: new URL(
        newUserDestination,
        window.location.origin,
      ).toString(),
      errorCallbackURL: new URL(
        errorCallbackPath,
        window.location.origin,
      ).toString(),
    })

    if (!result.ok) {
      setError(result.error)
      setGoogleSubmitting(false)
    }
    // On success the browser is redirected to Google; keep controls disabled
    // until navigation completes.
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    const preview = URL.createObjectURL(file)
    previewUrlRef.current = preview
    setImage(file)
    setImagePreview(preview)
    setFieldErrors((previous) => ({ ...previous, image: undefined }))
  }

  function removeSelectedImage() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setImage(null)
    setImagePreview(null)
    setFieldErrors((previous) => ({ ...previous, image: undefined }))
    if (imageInputRef.current) imageInputRef.current.value = ""
  }

  const signinHref = (() => {
    const next = searchParams.get("next")
    if (!next || !next.startsWith("/") || next.startsWith("//")) return "/signin"
    return `/signin?next=${encodeURIComponent(next)}`
  })()

  const continueLabel =
    role === "sell" ? "Continue to Seller Application" : "Continue to Buyer Dashboard"

  if (postSignupNotice) {
    return (
      <AuthPageShell>
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-charcoal">Account created</h1>
          <p className="mt-1.5 text-sm leading-6 text-charcoal/60">
            Your Bechedaw account is ready to use.
          </p>
        </div>

        <div className="rounded-2xl bg-warm-ivory/70 p-5">
          <span className="flex size-10 items-center justify-center rounded-full bg-burgundy/10 text-burgundy">
            <Check className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-charcoal">Profile photo not saved</h2>
          <p role="alert" className="mt-2 text-sm leading-6 text-burgundy">
            {postSignupNotice.message}
          </p>
          <button
            type="button"
            onClick={() => router.replace(postSignupNotice.destination)}
            className={cn(authPrimaryButtonClass, "mt-5")}
          >
            {continueLabel}
          </button>
        </div>
      </AuthPageShell>
    )
  }

  return (
    <AuthPageShell>
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-charcoal">Create your account</h1>
        <p className="mt-1.5 text-sm leading-6 text-charcoal/60">
          Join Bechedaw and start exploring.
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
          {/* I want to */}
          <div>
            <label className={cn(authLabelClass, "mb-2")}>
              I want to
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("buy")}
                aria-pressed={role === "buy"}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] duration-150",
                  role === "buy"
                    ? "border-burgundy bg-burgundy/5 ring-1 ring-burgundy"
                    : "border-charcoal/15 bg-white hover:border-charcoal/30"
                )}
              >
                <div className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-burgundy">
                  {role === "buy" && <div className="size-2 rounded-full bg-burgundy" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-charcoal">Buy</p>
                  <p className="mt-0.5 text-[11px] text-charcoal/60">Active immediately</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("sell")}
                aria-pressed={role === "sell"}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] duration-150",
                  role === "sell"
                    ? "border-burgundy bg-burgundy/5 ring-1 ring-burgundy"
                    : "border-charcoal/15 bg-white hover:border-charcoal/30"
                )}
              >
                <div className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-charcoal/25">
                  {role === "sell" && <div className="size-2 rounded-full bg-burgundy" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-charcoal">Sell</p>
                  <p className="mt-0.5 text-[11px] text-charcoal/60">Requires admin approval</p>
                </div>
              </button>
            </div>
            {role === "sell" && (
              <p className="mt-2 text-[11px] leading-4 text-charcoal/55">
                We&apos;ll create your account first, then open the real seller application form for
                admin review.
              </p>
            )}
          </div>

          {/* Profile Image */}
          <div>
            <label htmlFor="profile-image-input" className={cn(authLabelClass, "mb-2")}>
              Profile Image <span className="font-normal text-charcoal/55">(optional)</span>
            </label>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-charcoal/15 bg-white p-3">
              <div className="flex items-center gap-3">
                <div className="size-11 shrink-0 overflow-hidden rounded-full border border-charcoal/15 bg-warm-ivory">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Profile preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-charcoal/40">
                      <User className="size-5" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-charcoal">
                    {image ? image.name : "No photo selected"}
                  </p>
                  <p className="text-[11px] text-charcoal/60">JPG, PNG or WebP · max 2 MB</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {image && (
                  <button
                    type="button"
                    onClick={removeSelectedImage}
                    className="rounded px-2 py-1.5 text-xs font-medium text-charcoal/60 transition-colors duration-100 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-medium text-charcoal transition-colors duration-100 hover:border-burgundy/40 hover:text-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
                >
                  <Upload className="size-3.5" aria-hidden="true" />
                  Upload
                </button>
              </div>
              <input
                ref={imageInputRef}
                id="profile-image-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handleImageChange}
              />
            </div>
            {fieldErrors.image && (
              <p role="alert" className={authFieldErrorClass}>{fieldErrors.image}</p>
            )}
          </div>

          {/* Full Name */}
          <div>
            <label htmlFor="signup-name" className={authLabelClass}>
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="Tasnim Rahman"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }))
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              className={authInputClass}
            />
            {fieldErrors.name && <p className={authFieldErrorClass}>{fieldErrors.name}</p>}
          </div>

          {/* Email Address */}
          <div>
            <label htmlFor="signup-email" className={authLabelClass}>
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }))
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              className={authInputClass}
            />
            {fieldErrors.email && <p className={authFieldErrorClass}>{fieldErrors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="signup-password" className={authLabelClass}>
              Password
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                maxLength={PASSWORD_MAX_LENGTH}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }))
                }}
                aria-invalid={Boolean(fieldErrors.password)}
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
            {fieldErrors.password && <p className={authFieldErrorClass}>{fieldErrors.password}</p>}

            {/* Password requirements indicators (mirrors server policy) */}
            <div className="mt-2.5 flex items-center gap-4 text-xs text-charcoal/60">
              {PASSWORD_RULES.map((rule) => {
                const met = passwordRequirements[rule.key]
                return (
                  <div key={rule.key} className="flex items-center gap-1.5">
                    <span className={cn("flex size-3 items-center justify-center rounded-full border text-[8px]", met ? "border-burgundy bg-burgundy text-white" : "border-charcoal/25")}>
                      {met && <Check className="size-2" aria-hidden="true" />}
                    </span>
                    <span>{rule.label}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="signup-confirm-password" className={authLabelClass}>
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter your password"
                maxLength={PASSWORD_MAX_LENGTH}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }))
                }}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                className={cn(authInputClass, "pr-12")}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((visible) => !visible)}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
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
            {fieldErrors.confirmPassword && <p className={authFieldErrorClass}>{fieldErrors.confirmPassword}</p>}
          </div>

          {/* Terms */}
          <div className="flex items-start gap-2.5 pt-1">
            <input
              type="checkbox"
              id="terms"
              checked={terms}
              onChange={(e) => {
                setTerms(e.target.checked)
                if (fieldErrors.terms) setFieldErrors((p) => ({ ...p, terms: undefined }))
              }}
              aria-invalid={Boolean(fieldErrors.terms)}
              className="mt-0.5 size-4 accent-burgundy"
            />
            <label htmlFor="terms" className="text-[13px] leading-5 text-charcoal/65 select-none">
              I agree to the{" "}
              <Link href="/terms" className="font-medium text-burgundy underline-offset-2 hover:underline">
                Terms and Conditions
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-medium text-burgundy underline-offset-2 hover:underline">
                Privacy Policy
              </Link>
              .
            </label>
          </div>
          {fieldErrors.terms && <p className={authFieldErrorClass}>{fieldErrors.terms}</p>}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting || googleSubmitting}
            className={cn(
              authPrimaryButtonClass,
              "disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
            )}
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-charcoal/60">
          Already have an account?{" "}
          <Link
            href={signinHref}
            className="rounded font-semibold text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
          >
            Sign In
          </Link>
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-burgundy/5 px-4 py-3 text-center text-[13px] font-medium leading-5 text-burgundy"
          >
            {error}
          </p>
        )}
    </AuthPageShell>
  )
}

export default function SignUpPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-warm-ivory text-sm text-charcoal/55">
          Loading sign up…
        </div>
      }
    >
      <SignUpContent />
    </React.Suspense>
  )
}
