"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { DASHBOARD_HOME } from "@/lib/navigation"

/** `/dashboard` has no content of its own — send each role to its home. */
export default function DashboardRedirect() {
  const { user, hydrated } = useAuth()
  const router = useRouter()

  React.useEffect(() => {
    if (!hydrated) return
    router.replace(user ? DASHBOARD_HOME[user.role] : "/signin")
  }, [hydrated, user, router])

  return null
}
