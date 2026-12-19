"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, User, Mail, Lock, Upload, Check } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { isValidEmail } from "@/lib/auth"
import { cn } from "@/lib/utils"

export default function SignUpPage() {
  const router = useRouter()
  const { signup } = useAuth()
  const [role, setRole] = React.useState<"buy" | "sell">("buy")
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

  const [fieldErrors, setFieldErrors] = React.useState<{
    name?: string
    email?: string
    password?: string
    confirmPassword?: string
    terms?: string
  }>({})

  const [passwordRequirements, setPasswordRequirements] = React.useState({
    length: false,
    uppercase: false,
    lowercase: false,
  })

  React.useEffect(() => {
    setPasswordRequirements({
      length: password.length >= 6,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
    })
  }, [password])

  function validate(): boolean {
    const errors: {
      name?: string
      email?: string
      password?: string
      confirmPassword?: string
      terms?: string
    } = {}

    if (!name.trim()) errors.name = "Full name is required."
    if (!email.trim()) errors.email = "Email address is required."
    else if (!isValidEmail(email)) errors.email = "Enter a valid email address."
    if (!password) errors.password = "Password is required."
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

    setSubmitting(true)
    try {
      const result = await signup(name, email, password)
      if (!result.ok) {
        setError(result.error)
        return
      }
      router.replace("/dashboard")
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setImage(file)
    setImagePreview(URL.createObjectURL(file))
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
          </div>

          {/* Profile Image */}
          <div>
            <label className="block text-xs font-semibold text-[#2b2124] mb-2">
              Profile Image
            </label>
            <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-white">
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <img
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop"
                      alt="Default avatar"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-[#2b2124]">
                    {image ? image.name : "profile-photo.jpg"}
                  </p>
                  <p className="text-[11px] text-[#73686a]">JPG or PNG, required</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  document.getElementById("profile-image-input")?.click()
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-[#2b2124] hover:bg-gray-50 transition-colors shadow-xs"
              >
                <Upload className="size-3.5 text-[#73686a]" />
                Upload
              </button>
              <input
                id="profile-image-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handleImageChange}
              />
            </div>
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
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {fieldErrors.password && <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>}

            {/* Password requirements indicators matching image 3 */}
            <div className="mt-2.5 flex items-center gap-4 text-xs text-[#73686a]">
              <div className="flex items-center gap-1.5">
                <span className={cn("size-3 rounded-full border flex items-center justify-center text-[8px]", passwordRequirements.length ? "border-[#5b2230] bg-[#5b2230] text-white" : "border-gray-300")} />
                <span>6+ characters</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={cn("size-3 rounded-full border flex items-center justify-center text-[8px]", passwordRequirements.uppercase ? "border-[#5b2230] bg-[#5b2230] text-white" : "border-gray-300")} />
                <span>1 uppercase</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={cn("size-3 rounded-full border flex items-center justify-center text-[8px]", passwordRequirements.lowercase ? "border-[#5b2230] bg-[#5b2230] text-white" : "border-gray-300")} />
                <span>1 lowercase</span>
              </div>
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
          <Link href="/signin" className="font-semibold text-[#5b2230] hover:underline">
            Sign In
          </Link>
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-100 p-3 text-xs text-red-700 text-center">
            {error}
          </div>
        )}
      </div>
    </div>
  )
}