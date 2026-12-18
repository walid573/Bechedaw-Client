import * as React from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Logo } from "@/components/logo"

export const authInputClass =
  "w-full rounded-lg border border-charcoal/15 bg-warm-ivory/50 px-4 py-2.5 text-base text-charcoal outline-none transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-charcoal/40 focus:border-burgundy focus:bg-white focus:ring-2 focus:ring-burgundy/15 aria-[invalid=true]:border-burgundy"

export const authLabelClass = "mb-1.5 block text-sm font-medium text-charcoal"

export const authPrimaryButtonClass =
  "inline-flex h-12 w-full items-center justify-center rounded-lg bg-burgundy text-sm font-semibold text-white transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

export const authFieldErrorClass = "mt-1.5 text-[13px] font-medium text-burgundy"

export function AuthPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-warm-ivory">
      <header className="flex items-center justify-between gap-4 p-6">
        <Logo showWordmark />
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg text-sm text-charcoal/60 transition-colors duration-100 hover:text-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Marketplace
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 pb-12 pt-4 sm:px-6">
        <div className="w-full max-w-[440px] rounded-2xl bg-white p-6 sm:p-8">{children}</div>
      </main>
    </div>
  )
}

export function GoogleIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}
