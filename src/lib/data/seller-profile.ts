import {
  SELLER_API_ENDPOINTS,
  type SellerProfileData,
  type SellerProfileResponse,
  type SellerProfileUpdate,
} from "@/lib/api/seller"
import { backendFetch, backendRequest } from "@/lib/api/server"

/**
 * Loads the signed-in seller's full profile from the Express API
 * (`GET /api/v1/sellers/me/profile`). Runs only on the server.
 */
export async function getSellerProfile(): Promise<SellerProfileResponse> {
  return backendFetch<SellerProfileData>(SELLER_API_ENDPOINTS.profile)
}

/** PATCHes editable profile fields via the server-side bridge. */
export async function patchSellerProfile(
  body: SellerProfileUpdate,
): Promise<{ status: number; body: SellerProfileResponse }> {
  const { status, body: response } = await backendRequest<SellerProfileData>(
    SELLER_API_ENDPOINTS.profile,
    { method: "PATCH", body },
  )
  return { status, body: response }
}
