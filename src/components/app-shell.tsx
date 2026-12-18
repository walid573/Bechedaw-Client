"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { Navbar } from "@/components/navbar"

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuthPage = pathname === "/signin" || pathname === "/signup"

  if (isAuthPage) return <>{children}</>

  return (
    <>
      <Navbar key={pathname} />
      <main className="flex-1">{children}</main>
    </>
  )
}
