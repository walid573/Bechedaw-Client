import type { ApiResponse } from "@/lib/api/types"

/** Backend shared avatar upload endpoint (via server-side proxy). */
export const AVATAR_UPLOAD_BACKEND_PATH = "/api/v1/uploads/avatar"

/** Browser-facing Next.js avatar upload proxy. */
export const AVATAR_UPLOAD_PROXY_PATH = "/api/uploads/avatar"

export interface AvatarUploadData {
  /** Cloudinary secure HTTPS URL. */
  secure_url: string
  /** Server-controlled Cloudinary public_id. */
  public_id: string
}

export type AvatarUploadResponse = ApiResponse<AvatarUploadData>

/**
 * Calls the Next.js avatar upload proxy for the selected image data URL.
 * The proxy obtains the marketplace JWT server-side; this client never sends a
 * user ID or any Cloudinary credentials.
 */
export async function uploadAvatarImage(
  image: string,
): Promise<{ status: number; body: AvatarUploadResponse }> {
  const res = await fetch(AVATAR_UPLOAD_PROXY_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image }),
    cache: "no-store",
  })
  const body = (await res.json().catch(() => null)) as AvatarUploadResponse | null
  return {
    status: res.status,
    body:
      body ??
      ({
        success: false,
        message: "Upload failed.",
        error: { code: "UNKNOWN_ERROR" },
      } as AvatarUploadResponse),
  }
}
