"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { BuyerBecomeSeller } from "@/components/dashboard/buyer-become-seller"

/**
 * Client gate used by `/dashboard/seller` when the authenticated account is a
 * pending or rejected seller applicant. Reuses the existing seller application
 * status + reapply component (`BuyerBecomeSeller`), which reads the real
 * `GET /api/sellers/me/application` API. Seller data APIs remain protected by
 * `requireApprovedSeller`; none of them are called here.
 */
export function SellerApplicationStatusGate() {
  const router = useRouter()
  const { user, hydrated } = useAuth()

  const role = user?.role ?? null
  const sellerStatus = user?.sellerStatus ?? null
  const isApprovedSeller =
    role === "seller" && (sellerStatus === "approved" || !sellerStatus)
  const isApplicant =
    hydrated &&
    Boolean(user) &&
    (role === "user" || role === "seller") &&
    (sellerStatus === "pending" || sellerStatus === "rejected")

  React.useEffect(() => {
    if (!hydrated) return
    if (!user) {
      router.replace("/signin?next=/dashboard/seller")
      return
    }
    if (isApprovedSeller) {
      // Status changed to approved in another tab/after refresh: re-render the
      // server page so the normal seller dashboard loads.
      router.refresh()
      return
    }
    if (!isApplicant) {
      router.replace("/unauthorized")
    }
  }, [hydrated, user, role, sellerStatus, isApprovedSeller, isApplicant, router])

  if (!hydrated || !user) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-svh w-full items-center justify-center bg-warm-ivory"
      >
        <span className="text-sm text-charcoal/55">Loading your application status…</span>
      </div>
    )
  }

  if (!isApplicant) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-svh w-full items-center justify-center bg-warm-ivory"
      >
        <span className="text-sm text-charcoal/55">Checking your access…</span>
      </div>
    )
  }

  return (
    <main className="min-h-svh bg-warm-ivory py-8">
      <div className="container-custom max-w-5xl">
        <BuyerBecomeSeller />
      </div>
    </main>
  )
}
