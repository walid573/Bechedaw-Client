"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import AiAssistantWidget from "@/components/ai-assistant/ai-assistant-widget"

const isWidgetRoute = (pathname: string): boolean => {
  if (pathname === "/signin" || pathname === "/signup") return false
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) return false
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) return false
  return true
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="flex flex-col min-h-screen bg-warm-ivory">
      {children}
      {isWidgetRoute(pathname) && <AiAssistantWidget />}
    </div>
  );
}
