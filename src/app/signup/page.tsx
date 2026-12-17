"use client"

import * as React from "react"
import Link from "next/link"
import { Eye, ArrowLeft, Check } from "lucide-react"
import { Logo } from "@/components/logo"
import { cn } from "@/lib/utils"

export default function SignUpPage() {
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)

  const requirements = [
    { label: "8+ chars", met: password.length >= 8 },
    { label: "1 uppercase", met: /[A-Z]/.test(password) },
    { label: "1 number", met: /[0-9]/.test(password) },
  ]

  return (
    <div className="min-h-screen bg-warm-ivory flex flex-col">
      <header className="flex items-center justify-between p-6">
        <Logo showWordmark={true} />
        <Link href="/" className="text-sm text-charcoal/60 hover:text-burgundy flex items-center gap-2 transition-colors">
          <ArrowLeft className="size-4" />
          Back to Marketplace
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[420px] bg-white p-8 rounded-2xl shadow-sm border border-charcoal/5">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-charcoal mb-2">Create your account</h1>
            <p className="text-sm text-charcoal/60">Join Bechedaw and start exploring pre-loved finds.</p>
          </div>

          <button className="w-full flex items-center justify-center gap-3 py-3 border border-charcoal/15 rounded-lg text-sm font-semibold text-charcoal hover:bg-charcoal/5 transition-colors mb-6">
            <svg className="size-4" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </button>

          <div className="relative flex items-center gap-4 mb-6 text-sm text-charcoal/40 before:flex-1 before:border-t before:border-charcoal/10 after:flex-1 after:border-t after:border-charcoal/10">
            or
          </div>

          <form className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-1.5">Full Name</label>
              <input type="text" placeholder="Tasnim Rahman" className="w-full px-4 py-2.5 bg-warm-ivory/50 rounded-lg border border-charcoal/10 focus:border-burgundy focus:ring-1 focus:ring-burgundy outline-none transition-all" />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1.5">Email Address</label>
              <input type="email" placeholder="tasnim.rahman@gmail.com" className="w-full px-4 py-2.5 bg-warm-ivory/50 rounded-lg border border-charcoal/10 focus:border-burgundy focus:ring-1 focus:ring-burgundy outline-none transition-all" />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1.5">Password</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password" 
                  className="w-full px-4 py-2.5 bg-warm-ivory/50 rounded-lg border border-charcoal/10 focus:border-burgundy focus:ring-1 focus:ring-burgundy outline-none transition-all pr-10" 
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/40 hover:text-charcoal transition-colors"
                >
                  <Eye className="size-4" />
                </button>
              </div>
              <div className="flex gap-4 mt-2.5">
                {requirements.map((req) => (
                  <div key={req.label} className="flex items-center gap-1.5">
                    <div className={cn(
                      "size-3.5 rounded-sm border flex items-center justify-center transition-all",
                      req.met ? "bg-burgundy border-burgundy text-white" : "border-charcoal/20 bg-transparent"
                    )}>
                      {req.met && <Check className="size-2.5 stroke-[3]" />}
                    </div>
                    <span className={cn(
                      "text-[10px] font-medium transition-colors",
                      req.met ? "text-charcoal" : "text-charcoal/40"
                    )}>
                      {req.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1.5">Confirm Password</label>
              <div className="relative">
                <input 
                  type={showConfirmPassword ? "text" : "password"} 
                  placeholder="Re-enter your password" 
                  className="w-full px-4 py-2.5 bg-warm-ivory/50 rounded-lg border border-charcoal/10 focus:border-burgundy focus:ring-1 focus:ring-burgundy outline-none transition-all pr-10" 
                />
                <button 
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/40 hover:text-charcoal transition-colors"
                >
                  <Eye className="size-4" />
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2 pt-1">
              <input type="checkbox" className="size-4 mt-1 accent-burgundy" />
              <span className="text-sm text-charcoal/60">I agree to the Terms and Privacy Policy.</span>
            </label>

            <button type="submit" className="w-full py-3 bg-burgundy text-white font-semibold rounded-lg hover:bg-burgundy/90 transition-colors">
              Create Account
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal/60">
            Already have an account? <Link href="/signin" className="text-burgundy font-semibold hover:underline">Sign In</Link>
          </p>
        </div>
      </main>
    </div>
  )
}