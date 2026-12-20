import type { ApiResponse, ApiSuccess } from "@/lib/api/types"

export type AdminUserRole = "user" | "seller" | "admin"
export type AdminSellerStatus = "none" | "pending" | "approved" | "rejected"
export type AdminListingStatus = "pending" | "active" | "rejected" | "sold"
export type SellerApplicationStatus = "pending" | "approved" | "rejected"

export type AdminOrderStatus = "pending" | "paid" | "delivered" | "failed" | "cancelled"
export type AdminPaymentStatus = "pending" | "paid" | "failed" | "expired" | "refunded"
export type AdminPaymentProvider = "stripe"
export type AdminDateRange = "all" | "7d" | "30d" | "90d"
export type AdminSortOrder = "newest" | "oldest"

/** Mirrors the backend `AdminOrderDto` from `services/admin-order.ts`. */
export interface AdminOrderItem {
  id: string
  orderNumber: string
  createdAt: string
  orderStatus: AdminOrderStatus
  amount: number
  currency: string
  listing: { title: string; price: number; image: string } | null
  buyer: { id: string; name: string; email: string } | null
  seller: { id: string; name: string; email: string } | null
  payment: {
    paymentId: string
    status: AdminPaymentStatus
    provider: string
    transactionId: string | null
    paidAt: string | null
  } | null
}

export interface AdminOrdersCounts {
  total: number
  pending: number
  paid: number
  delivered: number
  failed: number
  cancelled: number
}

export interface AdminOrdersResponse {
  items: AdminOrderItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    counts: AdminOrdersCounts
  }
}

/** Mirrors the backend `AdminPaymentDto` from `services/admin-payment.ts`. */
export interface AdminPaymentItem {
  id: string
  paymentId: string
  status: AdminPaymentStatus
  provider: string
  amount: number
  currency: string
  transactionId: string | null
  createdAt: string
  paidAt: string | null
  failedAt: string | null
  expiresAt: string | null
  requiresManualReview: boolean
  manualReviewReason: string | null
  order: { orderNumber: string; orderStatus: AdminOrderStatus } | null
  listing: { title: string; image: string; price: number } | null
  buyer: { id: string; name: string; email: string } | null
}

export interface AdminPaymentsCounts {
  total: number
  pending: number
  paid: number
  failed: number
  expired: number
  refunded: number
  requiresManualReview: number
}

export interface AdminPaymentsResponse {
  items: AdminPaymentItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    counts: AdminPaymentsCounts
  }
}

export interface AdminUserItem {
  id: string
  name: string
  email: string
  image: string | null
  phone: string
  city: string
  role: AdminUserRole
  sellerStatus: AdminSellerStatus
  isBanned: boolean
  createdAt: string
  updatedAt: string
}

export interface AdminUsersCounts {
  total: number
  buyers: number
  sellers: number
  admins: number
}

export interface AdminUsersResponse {
  items: AdminUserItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    counts: AdminUsersCounts
  }
}

export interface AdminSellerApplicationItem {
  id: string
  applicant: {
    id: string
    name: string
    email: string
    image: string | null
  } | null
  status: SellerApplicationStatus
  data: {
    businessName?: string
    businessDescription?: string
    phone: string
    city: string
    introduction: string
    motivation: string
  }
  submittedAt: string
  reviewedBy: string | null
  reviewedAt: string | null
  reason: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminSellerApplicationsCounts {
  total: number
  pending: number
  approved: number
  rejected: number
}

export interface AdminSellerApplicationsResponse {
  items: AdminSellerApplicationItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    counts: AdminSellerApplicationsCounts
  }
}

export interface AdminListingItem {
  id: string
  title: string
  description: string
  price: number
  currency: "BDT"
  condition: "new" | "like_new" | "good" | "fair"
  status: AdminListingStatus
  images: string[]
  location: string | null
  category: { id: string; name: string; slug: string } | null
  seller: { id: string; name: string; image: string | null } | null
  approvedAt: string | null
  approvedBy: string | null
  rejectionReason: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminListingsCounts {
  total: number
  pending: number
  active: number
  rejected: number
  sold: number
}

export interface AdminListingsResponse {
  items: AdminListingItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    counts: AdminListingsCounts
  }
}

export interface PublicCategoryItem {
  _id?: string
  id?: string
  name: string
  slug: string
}

export class AdminApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "AdminApiError"
    this.status = status
    this.code = code
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiSuccess<T>> {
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
    throw new AdminApiError(message, res.status, code)
  }

  return parsed
}

export async function fetchAdminUsers(params: {
  search?: string
  role?: AdminUserRole | ""
  isBanned?: "true" | "false" | ""
  sort?: "newest" | "oldest"
  page?: number
  limit?: number
}): Promise<AdminUsersResponse> {
  const qs = new URLSearchParams()
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (params.role) qs.set("role", params.role)
  if (params.isBanned) qs.set("isBanned", params.isBanned)
  if (params.sort) qs.set("sort", params.sort)
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 12))

  const json = await requestJson<AdminUserItem[]>(`/api/admin/users?${qs.toString()}`)
  const meta = (json.meta ?? {}) as Partial<AdminUsersResponse["meta"]>
  return {
    items: json.data,
    meta: {
      page: meta.page ?? 1,
      limit: meta.limit ?? 12,
      total: meta.total ?? json.data.length,
      totalPages: meta.totalPages ?? 1,
      hasNext: Boolean(meta.hasNext),
      counts: meta.counts ?? {
        total: json.data.length,
        buyers: 0,
        sellers: 0,
        admins: 0,
      },
    },
  }
}

export async function fetchAdminUserDetail(id: string): Promise<AdminUserItem> {
  const json = await requestJson<AdminUserItem>(`/api/admin/users/${encodeURIComponent(id)}`)
  return json.data
}

export async function updateAdminUserBan(
  id: string,
  isBanned: boolean,
): Promise<AdminUserItem> {
  const json = await requestJson<AdminUserItem>(
    `/api/admin/users/${encodeURIComponent(id)}/ban`,
    {
      method: "PATCH",
      body: JSON.stringify({ isBanned }),
    },
  )
  return json.data
}

export async function updateAdminUserRole(
  id: string,
  role: AdminUserRole,
  reason?: string,
): Promise<AdminUserItem> {
  const json = await requestJson<AdminUserItem>(
    `/api/admin/users/${encodeURIComponent(id)}/role`,
    {
      method: "PATCH",
      body: JSON.stringify(reason ? { role, reason } : { role }),
    },
  )
  return json.data
}

export async function fetchAdminSellerApplications(params: {
  status?: SellerApplicationStatus | ""
  page?: number
  limit?: number
}): Promise<AdminSellerApplicationsResponse> {
  const qs = new URLSearchParams()
  if (params.status) qs.set("status", params.status)
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 12))

  const json = await requestJson<AdminSellerApplicationItem[]>(
    `/api/admin/seller-applications?${qs.toString()}`,
  )
  const meta = (json.meta ?? {}) as Partial<AdminSellerApplicationsResponse["meta"]>
  return {
    items: json.data,
    meta: {
      page: meta.page ?? 1,
      limit: meta.limit ?? 12,
      total: meta.total ?? json.data.length,
      totalPages: meta.totalPages ?? 1,
      hasNext: Boolean(meta.hasNext),
      counts: meta.counts ?? {
        total: json.data.length,
        pending: 0,
        approved: 0,
        rejected: 0,
      },
    },
  }
}

export async function approveAdminSellerApplication(
  id: string,
): Promise<AdminSellerApplicationItem> {
  const json = await requestJson<AdminSellerApplicationItem>(
    `/api/admin/seller-applications/${encodeURIComponent(id)}/approve`,
    { method: "PATCH" },
  )
  return json.data
}

export async function rejectAdminSellerApplication(
  id: string,
  reason: string,
): Promise<AdminSellerApplicationItem> {
  const json = await requestJson<AdminSellerApplicationItem>(
    `/api/admin/seller-applications/${encodeURIComponent(id)}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    },
  )
  return json.data
}

export async function fetchAdminListings(params: {
  status?: AdminListingStatus | ""
  search?: string
  categoryId?: string
  sellerId?: string
  dateRange?: "all" | "7d" | "30d"
  page?: number
  limit?: number
}): Promise<AdminListingsResponse> {
  const qs = new URLSearchParams()
  if (params.status) qs.set("status", params.status)
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (params.categoryId) qs.set("categoryId", params.categoryId)
  if (params.sellerId) qs.set("sellerId", params.sellerId)
  if (params.dateRange && params.dateRange !== "all") qs.set("dateRange", params.dateRange)
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 12))

  const json = await requestJson<AdminListingItem[]>(
    `/api/admin/listings?${qs.toString()}`,
  )
  const meta = (json.meta ?? {}) as Partial<AdminListingsResponse["meta"]>
  return {
    items: json.data,
    meta: {
      page: meta.page ?? 1,
      limit: meta.limit ?? 12,
      total: meta.total ?? json.data.length,
      totalPages: meta.totalPages ?? 1,
      hasNext: Boolean(meta.hasNext),
      counts: meta.counts ?? {
        total: json.data.length,
        pending: 0,
        active: 0,
        rejected: 0,
        sold: 0,
      },
    },
  }
}

export async function approveAdminListing(id: string): Promise<AdminListingItem> {
  const json = await requestJson<AdminListingItem>(
    `/api/admin/listings/${encodeURIComponent(id)}/approve`,
    { method: "PATCH" },
  )
  return json.data
}

export async function rejectAdminListing(
  id: string,
  reason: string,
): Promise<AdminListingItem> {
  const json = await requestJson<AdminListingItem>(
    `/api/admin/listings/${encodeURIComponent(id)}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    },
  )
  return json.data
}

export async function fetchAdminOrders(params: {
  search?: string
  status?: AdminOrderStatus | ""
  dateRange?: AdminDateRange
  sort?: AdminSortOrder
  page?: number
  limit?: number
}): Promise<AdminOrdersResponse> {
  const qs = new URLSearchParams()
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (params.status) qs.set("status", params.status)
  if (params.dateRange && params.dateRange !== "all") qs.set("dateRange", params.dateRange)
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort)
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 12))

  const json = await requestJson<AdminOrderItem[]>(`/api/admin/orders?${qs.toString()}`)
  const meta = (json.meta ?? {}) as Partial<AdminOrdersResponse["meta"]>
  return {
    items: json.data,
    meta: {
      page: meta.page ?? 1,
      limit: meta.limit ?? 12,
      total: meta.total ?? json.data.length,
      totalPages: meta.totalPages ?? 1,
      hasNext: Boolean(meta.hasNext),
      counts: meta.counts ?? {
        total: json.data.length,
        pending: 0,
        paid: 0,
        delivered: 0,
        failed: 0,
        cancelled: 0,
      },
    },
  }
}

export async function fetchAdminPayments(params: {
  search?: string
  status?: AdminPaymentStatus | ""
  provider?: AdminPaymentProvider | ""
  requiresManualReview?: "true" | "false" | ""
  dateRange?: AdminDateRange
  sort?: AdminSortOrder
  page?: number
  limit?: number
}): Promise<AdminPaymentsResponse> {
  const qs = new URLSearchParams()
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (params.status) qs.set("status", params.status)
  if (params.provider) qs.set("provider", params.provider)
  if (params.requiresManualReview) qs.set("requiresManualReview", params.requiresManualReview)
  if (params.dateRange && params.dateRange !== "all") qs.set("dateRange", params.dateRange)
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort)
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 12))

  const json = await requestJson<AdminPaymentItem[]>(`/api/admin/payments?${qs.toString()}`)
  const meta = (json.meta ?? {}) as Partial<AdminPaymentsResponse["meta"]>
  return {
    items: json.data,
    meta: {
      page: meta.page ?? 1,
      limit: meta.limit ?? 12,
      total: meta.total ?? json.data.length,
      totalPages: meta.totalPages ?? 1,
      hasNext: Boolean(meta.hasNext),
      counts: meta.counts ?? {
        total: json.data.length,
        pending: 0,
        paid: 0,
        failed: 0,
        expired: 0,
        refunded: 0,
        requiresManualReview: 0,
      },
    },
  }
}

export async function fetchPublicCategories(): Promise<Array<{ id: string; name: string }>> {
  const apiBase = (
    process.env.NEXT_PUBLIC_API_URL ??
    process.env.NEXT_PUBLIC_AUTH_URL ??
    "http://localhost:5000"
  ).replace(/\/+$/, "")

  try {
    const res = await fetch(`${apiBase}/api/v1/categories`, { cache: "no-store" })
    if (!res.ok) return []
    const json = (await res.json()) as { success?: boolean; data?: PublicCategoryItem[] }
    if (!json.success || !Array.isArray(json.data)) return []
    return json.data
      .map((cat) => ({
        id: String(cat._id ?? cat.id ?? ""),
        name: cat.name,
      }))
      .filter((cat) => cat.id && cat.name)
  } catch {
    return []
  }
}
