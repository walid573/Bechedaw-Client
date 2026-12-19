import { NextResponse } from "next/server"
import {
  SELLER_API_ENDPOINTS,
  type AvatarUploadData,
} from "@/lib/api/seller"
import { backendRequest } from "@/lib/api/server"

const MAX_FILE_BYTES = 2 * 1024 * 1024
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const

/**
 * Accepts an avatar from the profile form, forwards it to the Express API as
 * a base64 data URL and returns the stored URL. The browser never sees the
 * backend JWT; validation happens both here and on the backend.
 */
export async function POST(request: Request) {
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Upload must be sent as form data.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const file = form.get("file")
  if (!(file instanceof File)) {
    return NextResponse.json(
      {
        success: false,
        message: "Choose a profile picture to upload.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }
  if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
    return NextResponse.json(
      {
        success: false,
        message: "Profile picture must be a JPG, PNG or WebP image.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }
  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      {
        success: false,
        message: "Profile picture must be 2 MB or smaller.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const dataUrl = `data:${file.type};base64,${buffer.toString("base64")}`
  const { status, body } = await backendRequest<AvatarUploadData>(
    SELLER_API_ENDPOINTS.avatarUpload,
    { method: "POST", body: { image: dataUrl } },
  )
  return NextResponse.json(body, { status })
}
