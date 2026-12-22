import type { ApiResponse } from "@/lib/api/types"
import type { SellerVerificationDocumentMetadata } from "@/lib/api/seller-document"

export type SellerApplicationStatus = "pending" | "approved" | "rejected"

export interface SellerApplicationData {
  businessName: string
  businessDescription: string
  phone: string
  city: string
  introduction: string
  motivation: string
}

export interface SellerApplicationOwn {
  id: string
  status: SellerApplicationStatus
  data: SellerApplicationData
  submittedAt: string
  reviewedAt: string | null
  reason: string | null
  /** Safe metadata only; never contains storage ids or URLs. */
  verificationDocument?: SellerVerificationDocumentMetadata | null
}

export class SellerApplicationApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "SellerApplicationApiError"
    this.status = status
    this.code = code
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  })

  const parsed = (await res.json()) as ApiResponse<T>
  if (!res.ok || !parsed.success) {
    const message = parsed.message || `Request failed with status ${res.status}`
    const code = !parsed.success ? parsed.error.code : undefined
    throw new SellerApplicationApiError(message, res.status, code)
  }

  return parsed.data
}

export async function fetchMySellerApplication(): Promise<SellerApplicationOwn | null> {
  return requestJson<SellerApplicationOwn | null>("/api/sellers/me/application")
}

export async function submitMySellerApplication(
  data: SellerApplicationData,
): Promise<SellerApplicationOwn> {
  return requestJson<SellerApplicationOwn>("/api/sellers/applications", {
    method: "POST",
    body: JSON.stringify({ data }),
  })
}
