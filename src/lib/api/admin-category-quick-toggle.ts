import { backendRequest } from "./server"

export interface QuickToggleResponse {
  success: boolean
  message: string
  data: {
    isActive: boolean
    updatedAt: string
  }
}

/** Quick toggle for category active/inactive state. */
export async function quickToggleCategory(id: string, isActive: boolean): Promise<QuickToggleResponse> {
  const { status, body } = await backendRequest(
    `/api/admin/categories/${encodeURIComponent(id)}/toggle`,
    { method: "PATCH", body: JSON.stringify({ isActive }) },
  )
  return body
  return json
}