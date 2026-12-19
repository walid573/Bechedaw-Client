"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuthPage = pathname === "/signin" || pathname === "/signup"
  const isCheckoutPage = pathname === "/checkout" || pathname.startsWith("/checkout/")
  // Dashboard routes bring their own app shell (sidebar / top bar) via the dashboard layout.
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/")

  if (isAuthPage || isCheckoutPage || isDashboard) return <>{children}</>

  return (
    <>
      <Navbar key={pathname} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  )
}
