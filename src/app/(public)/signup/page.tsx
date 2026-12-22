"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, User, Mail, Lock, Upload, Check } from "lucide-react"
import { useAuth, type SignupIntent } from "@/components/auth-provider"
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULES,
  isValidEmail,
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
  const { signup, refreshProfile } = useAuth()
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
      <div className="min-h-screen w-full bg-white flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[460px]">
          <div className="mb-8">
            <h1 className="text-[32px] font-bold text-[#2b2124] tracking-tight">
              Account created
            </h1>
            <p className="mt-1 text-sm text-[#73686a]">
              Your Bechedaw account is ready to use.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFE2DC] bg-[#fdf8f7] p-6">
            <span className="flex size-10 items-center justify-center rounded-full bg-[#5b2230]/10 text-[#5b2230]">
              <Check className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-[#2b2124]">Profile photo not saved</h2>
            <p role="alert" className="mt-2 text-sm leading-6 text-[#5b2230]">
              {postSignupNotice.message}
            </p>
            <button
              type="button"
              onClick={() => router.replace(postSignupNotice.destination)}
              className="mt-5 w-full h-12 rounded-xl bg-[#5b2230] text-white font-semibold text-sm hover:bg-[#4a1c27] transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b2230] focus-visible:ring-offset-2"
            >
              {continueLabel}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[460px]">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[32px] font-bold text-[#2b2124] tracking-tight">Create your account</h1>
          <p className="mt-1 text-sm text-[#73686a]">Join Bechedaw and start exploring.</p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          {/* I want to */}
          <div>
            <label className="block text-xs font-semibold text-[#2b2124] mb-2">
              I want to
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("buy")}
                aria-pressed={role === "buy"}
                className={cn(
                  "flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all duration-150",
                  role === "buy"
                    ? "border-[#5b2230] bg-[#fdf8f7] ring-1 ring-[#5b2230]"
                    : "border-gray-200 bg-white hover:border-gray-300"
                )}
              >
                <div className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-[#5b2230]">
                  {role === "buy" && <div className="size-2 rounded-full bg-[#5b2230]" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#2b2124]">Buy</p>
                  <p className="text-[11px] text-[#73686a] mt-0.5">Active immediately</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("sell")}
                aria-pressed={role === "sell"}
                className={cn(
                  "flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all duration-150",
                  role === "sell"
                    ? "border-[#5b2230] bg-[#fdf8f7] ring-1 ring-[#5b2230]"
                    : "border-gray-200 bg-white hover:border-gray-300"
                )}
              >
                <div className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-gray-300">
                  {role === "sell" && <div className="size-2 rounded-full bg-[#5b2230]" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#2b2124]">Sell</p>
                  <p className="text-[11px] text-[#73686a] mt-0.5">Requires admin approval</p>
                </div>
              </button>
            </div>
            {role === "sell" && (
              <p className="mt-2 text-[11px] leading-4 text-[#73686a]">
                We&apos;ll create your account first, then open the real seller application form for
                admin review.
              </p>
            )}
          </div>

          {/* Profile Image */}
          <div>
            <label htmlFor="profile-image-input" className="block text-xs font-semibold text-[#2b2124] mb-2">
              Profile Image <span className="font-normal text-[#73686a]">(optional)</span>
            </label>
            <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-white">
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Profile preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-400">
                      <User className="size-5" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-[#2b2124]">
                    {image ? image.name : "No photo selected"}
                  </p>
                  <p className="text-[11px] text-[#73686a]">JPG, PNG or WebP · max 2 MB</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {image && (
                  <button
                    type="button"
                    onClick={removeSelectedImage}
                    className="px-2 py-1.5 text-xs font-medium text-[#73686a] hover:text-[#2b2124]"
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-[#2b2124] hover:bg-gray-50 transition-colors shadow-xs"
                >
                  <Upload className="size-3.5 text-[#73686a]" />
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
              <p role="alert" className="mt-1 text-xs text-red-600">{fieldErrors.image}</p>
            )}
          </div>

          {/* Full Name */}
          <div>
            <label htmlFor="signup-name" className="block text-xs font-semibold text-[#2b2124] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <User className="size-4" />
              </div>
              <input
                id="signup-name"
                type="text"
                placeholder="Tasnim Rahman"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }))
                }}
                className="w-full h-11 rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm text-[#2b2124] placeholder:text-gray-400 outline-none focus:border-[#5b2230] focus:ring-1 focus:ring-[#5b2230]"
              />
            </div>
            {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
          </div>

          {/* Email Address */}
          <div>
            <label htmlFor="signup-email" className="block text-xs font-semibold text-[#2b2124] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Mail className="size-4" />
              </div>
              <input
                id="signup-email"
                type="email"
                placeholder="tasnim.rahman@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }))
                }}
                className="w-full h-11 rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm text-[#2b2124] placeholder:text-gray-400 outline-none focus:border-[#5b2230] focus:ring-1 focus:ring-[#5b2230]"
              />
            </div>
            {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="signup-password" className="block text-xs font-semibold text-[#2b2124] mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Lock className="size-4" />
              </div>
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
                className="w-full h-11 rounded-xl border border-gray-200 bg-white pl-10 pr-10 text-sm text-[#2b2124] placeholder:text-gray-400 outline-none focus:border-[#5b2230] focus:ring-1 focus:ring-[#5b2230]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {fieldErrors.password && <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>}

            {/* Password requirements indicators (mirrors server policy) */}
            <div className="mt-2.5 flex items-center gap-4 text-xs text-[#73686a]">
              {PASSWORD_RULES.map((rule) => {
                const met = passwordRequirements[rule.key]
                return (
                  <div key={rule.key} className="flex items-center gap-1.5">
                    <span className={cn("size-3 rounded-full border flex items-center justify-center text-[8px]", met ? "border-[#5b2230] bg-[#5b2230] text-white" : "border-gray-300")}>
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
            <label htmlFor="signup-confirm-password" className="block text-xs font-semibold text-[#2b2124] mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Lock className="size-4" />
              </div>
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
                className="w-full h-11 rounded-xl border border-gray-200 bg-white pl-10 pr-10 text-sm text-[#2b2124] placeholder:text-gray-400 outline-none focus:border-[#5b2230] focus:ring-1 focus:ring-[#5b2230]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((p) => !p)}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>}
          </div>

          {/* Terms */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="terms"
              checked={terms}
              onChange={(e) => {
                setTerms(e.target.checked)
                if (fieldErrors.terms) setFieldErrors((p) => ({ ...p, terms: undefined }))
              }}
              className="size-4 rounded border-gray-300 text-[#5b2230] focus:ring-[#5b2230]"
            />
            <label htmlFor="terms" className="text-xs text-[#73686a] select-none">
              I agree to the <span className="underline cursor-pointer">Terms and Conditions</span> and <span className="underline cursor-pointer">Privacy Policy</span>.
            </label>
          </div>
          {fieldErrors.terms && <p className="text-xs text-red-600">{fieldErrors.terms}</p>}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl bg-[#5b2230] text-white font-semibold text-sm hover:bg-[#4a1c27] transition-colors shadow-sm disabled:opacity-50"
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-[#73686a]">
          Already have an account?{" "}
          <Link href={signinHref} className="font-semibold text-[#5b2230] hover:underline">
            Sign In
          </Link>
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-red-50 border border-red-100 p-3 text-xs text-red-700 text-center"
          >
            {error}
          </div>
        )}
      </div>
    </div>
  )
}

export default function SignUpPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#73686a]">
          Loading sign up.
        </div>
      }
    >
      <SignUpContent />
    </React.Suspense>
  )
}
