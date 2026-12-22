import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import {
  SELLER_DOCUMENT_ALLOWED_TYPES,
  SELLER_DOCUMENT_MAX_BYTES,
  type SellerVerificationDocumentMetadata,
} from "@/lib/api/seller-document"

const BACKEND_PATH = "/api/v1/sellers/me/application/document"

type DocumentEnvelope = {
  document: SellerVerificationDocumentMetadata | null
}

function failure(message: string, code: string, status: number) {
  return NextResponse.json(
    { success: false, message, error: { code } },
    { status },
  )
}

/** Own verification document metadata (no storage ids or URLs). */
export async function GET() {
  const { status, body } = await backendRequest<DocumentEnvelope>(BACKEND_PATH)
  return NextResponse.json(body, { status })
}

/**
 * `POST /api/sellers/me/application/document`
 *
 * Accepts multipart/form-data with a single `document` file, checks basic
 * type/size limits, then forwards the raw bytes and declared content type to
 * the Express backend with the server-minted marketplace JWT. No user id or
 * storage fields are accepted from the client; the backend verifies the actual
 * file signature and ownership.
 */
export async function POST(request: Request) {
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return failure("Invalid request body. Upload a single document file.", "VALIDATION_ERROR", 400)
  }

  const candidate = form.get("document")
  if (
    !candidate ||
    typeof candidate === "string" ||
    typeof (candidate as Blob).arrayBuffer !== "function"
  ) {
    return failure("A verification document file is required.", "VALIDATION_ERROR", 400)
  }

  const file = candidate as File
  if (!(SELLER_DOCUMENT_ALLOWED_TYPES as readonly string[]).includes(file.type)) {
    return failure(
      "Verification document must be a PDF, JPG or PNG file.",
      "VALIDATION_ERROR",
      400,
    )
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return failure("Verification document is empty.", "VALIDATION_ERROR", 400)
  }
  if (file.size > SELLER_DOCUMENT_MAX_BYTES) {
    return failure(
      "Uploaded file is too large. The maximum size is 4 MB.",
      "PAYLOAD_TOO_LARGE",
      413,
    )
  }

  const bytes = await file.arrayBuffer()
  const { status, body } = await backendRequest<DocumentEnvelope>(BACKEND_PATH, {
    method: "POST",
    rawBody: bytes,
    headers: { "Content-Type": file.type },
  })
  return NextResponse.json(body, { status })
}

/** Removes the applicant's current verification document (idempotent). */
export async function DELETE() {
  const { status, body } = await backendRequest<DocumentEnvelope>(BACKEND_PATH, {
    method: "DELETE",
  })
  return NextResponse.json(body, { status })
}
