import type { ApiResponse } from "@/lib/api/types"

export const SELLER_DOCUMENT_MAX_BYTES = 4 * 1024 * 1024

export const SELLER_DOCUMENT_ALLOWED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const

export const SELLER_DOCUMENT_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"

export type SellerVerificationDocumentContentType =
  (typeof SELLER_DOCUMENT_ALLOWED_TYPES)[number]

/** Safe metadata returned by the API. Never includes storage ids or URLs. */
export interface SellerVerificationDocumentMetadata {
  contentType: SellerVerificationDocumentContentType
  sizeBytes: number
  uploadedAt: string
}

export class SellerDocumentApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "SellerDocumentApiError"
    this.status = status
    this.code = code
  }
}

/** Client-side pre-upload validation matching the backend limits. */
export function validateSellerDocumentFile(
  file: Pick<File, "type" | "size">,
): string | null {
  if (!(SELLER_DOCUMENT_ALLOWED_TYPES as readonly string[]).includes(file.type)) {
    return "Verification document must be a PDF, JPG or PNG file."
  }
  if (file.size <= 0) {
    return "The selected file is empty. Please choose another document."
  }
  if (file.size > SELLER_DOCUMENT_MAX_BYTES) {
    return "Verification document must be 4 MB or smaller."
  }
  return null
}

export function formatDocumentSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function documentTypeLabel(contentType: string): string {
  if (contentType === "application/pdf") return "PDF"
  if (contentType === "image/jpeg") return "JPG"
  if (contentType === "image/png") return "PNG"
  return "File"
}

async function parseEnvelope<T>(res: Response): Promise<T> {
  const parsed = (await res.json().catch(() => null)) as ApiResponse<T> | null
  if (!parsed) {
    throw new SellerDocumentApiError(
      "The server returned an unexpected response. Please try again.",
      res.status,
    )
  }
  if (!res.ok || !parsed.success) {
    const message =
      !parsed.success && parsed.message
        ? parsed.message
        : `Request failed with status ${res.status}`
    const code = !parsed.success ? parsed.error.code : undefined
    throw new SellerDocumentApiError(message, res.status, code)
  }
  return parsed.data
}

/** Own verification document metadata via the authenticated proxy. */
export async function fetchMyVerificationDocument(): Promise<SellerVerificationDocumentMetadata | null> {
  const res = await fetch("/api/sellers/me/application/document", {
    method: "GET",
    headers: { accept: "application/json" },
    cache: "no-store",
  })
  const data = await parseEnvelope<{
    document: SellerVerificationDocumentMetadata | null
  }>(res)
  return data.document ?? null
}

/** Uploads or replaces the applicant's document through the Next proxy. */
export async function uploadMyVerificationDocument(
  file: File,
): Promise<SellerVerificationDocumentMetadata> {
  const validationError = validateSellerDocumentFile(file)
  if (validationError) {
    throw new SellerDocumentApiError(validationError, 400, "VALIDATION_ERROR")
  }

  const form = new FormData()
  form.append("document", file, file.name)

  const res = await fetch("/api/sellers/me/application/document", {
    method: "POST",
    body: form,
    headers: { accept: "application/json" },
    cache: "no-store",
  })
  const data = await parseEnvelope<{
    document: SellerVerificationDocumentMetadata | null
  }>(res)
  if (!data.document) {
    throw new SellerDocumentApiError(
      "The server did not return document metadata. Please try again.",
      502,
      "INVALID_RESPONSE",
    )
  }
  return data.document
}

/** Removes the applicant's current verification document (idempotent). */
export async function deleteMyVerificationDocument(): Promise<void> {
  const res = await fetch("/api/sellers/me/application/document", {
    method: "DELETE",
    headers: { accept: "application/json" },
    cache: "no-store",
  })
  await parseEnvelope<{ document: null }>(res)
}

/** Admin-only authenticated download URL (proxied through Next). */
export function adminVerificationDocumentUrl(applicationId: string): string {
  return `/api/admin/seller-applications/${encodeURIComponent(applicationId)}/document`
}
