import { backendRawResponse } from "@/lib/api/server"

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * `GET /api/admin/seller-applications/:id/document`
 *
 * Admin-only authenticated proxy for the private GridFS verification document.
 * Streams the backend response; authorization and storage live in Express.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  return backendRawResponse(
    `/api/v1/admin/seller-applications/${encodeURIComponent(id)}/document`,
  )
}
