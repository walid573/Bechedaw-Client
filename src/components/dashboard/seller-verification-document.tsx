"use client"

import * as React from "react"
import { FileText, LoaderCircle, Trash2, Upload } from "lucide-react"
import { toast } from "@/components/ui/toast"
import type { SellerApplicationOwn } from "@/lib/api/seller-application"
import {
  SELLER_DOCUMENT_ACCEPT,
  SellerDocumentApiError,
  deleteMyVerificationDocument,
  documentTypeLabel,
  formatDocumentSize,
  uploadMyVerificationDocument,
  validateSellerDocumentFile,
  type SellerVerificationDocumentMetadata,
} from "@/lib/api/seller-document"
import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function formatUploadedAt(iso: string | null | undefined): string {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

export function SellerVerificationDocumentPanel({
  application,
  onChange,
}: {
  application: Pick<SellerApplicationOwn, "status" | "verificationDocument">
  onChange?: (document: SellerVerificationDocumentMetadata | null) => void
}) {
  const [document, setDocument] = React.useState<SellerVerificationDocumentMetadata | null>(
    application.verificationDocument ?? null,
  )
  const [uploading, setUploading] = React.useState(false)
  const [removing, setRemoving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    setDocument(application.verificationDocument ?? null)
  }, [application.verificationDocument])

  const canEdit = application.status === "pending" || application.status === "rejected"
  const busy = uploading || removing

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file || busy) return

    const validationError = validateSellerDocumentFile(file)
    if (validationError) {
      setError(validationError)
      return
    }

    setError(null)
    setUploading(true)
    try {
      const saved = await uploadMyVerificationDocument(file)
      setDocument(saved)
      onChange?.(saved)
      toast.add({
        title: "Verification document saved",
        description: "Your document is stored privately for admin review.",
        type: "success",
      })
    } catch (err) {
      const message =
        err instanceof SellerDocumentApiError || err instanceof Error
          ? err.message
          : "We couldn't upload your verification document. Please try again."
      setError(message)
    } finally {
      setUploading(false)
    }
  }

  async function handleRemove() {
    if (busy) return
    setError(null)
    setRemoving(true)
    try {
      await deleteMyVerificationDocument()
      setDocument(null)
      onChange?.(null)
      toast.add({
        title: "Verification document removed",
        description: "Your saved verification document was deleted.",
        type: "success",
      })
    } catch (err) {
      const message =
        err instanceof SellerDocumentApiError || err instanceof Error
          ? err.message
          : "We couldn't remove your verification document. Please try again."
      setError(message)
    } finally {
      setRemoving(false)
    }
  }

  if (!canEdit && !document) return null

  return (
    <section
      aria-label="Verification document"
      className="mt-5 rounded-xl border border-[#F3E7E2] bg-white p-4"
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-warm-ivory text-burgundy">
          <FileText className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-charcoal">
            Verification Document (NID)
          </h3>
          <p className="mt-1 text-xs leading-5 text-[#8B8585]">
            Upload a PDF, JPG or PNG copy of your NID or identity document (max 4 MB).
            It is stored privately and visible only to administrators reviewing your
            application.
          </p>
        </div>
      </div>

      {document ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F3E7E2] bg-warm-ivory/40 p-3 text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-charcoal">
              {documentTypeLabel(document.contentType)} ·{" "}
              {formatDocumentSize(document.sizeBytes)}
            </p>
            <p className="mt-0.5 text-[#8B8585]">
              Uploaded {formatUploadedAt(document.uploadedAt)}
            </p>
          </div>
          {canEdit && (
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-55",
                  focusRing,
                )}
              >
                {uploading ? (
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="size-3.5" aria-hidden="true" />
                )}
                {uploading ? "Uploading…" : "Replace"}
              </button>
              <button
                type="button"
                onClick={() => void handleRemove()}
                disabled={busy}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-55",
                  focusRing,
                )}
              >
                {removing ? (
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="size-3.5" aria-hidden="true" />
                )}
                {removing ? "Removing…" : "Remove"}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-55",
              focusRing,
            )}
          >
            {uploading ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="size-3.5" aria-hidden="true" />
            )}
            {uploading ? "Uploading…" : "Upload document"}
          </button>
        </div>
      )}

      {canEdit && (
        <input
          ref={inputRef}
          type="file"
          accept={SELLER_DOCUMENT_ACCEPT}
          className="sr-only"
          aria-label="Upload verification document"
          onChange={(event) => void handleFileChange(event)}
        />
      )}

      {!canEdit && document && (
        <p className="mt-2 text-[11px] leading-4 text-[#8B8585]">
          Approved sellers cannot replace or remove verification documents.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </section>
  )
}
