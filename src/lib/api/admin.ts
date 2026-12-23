import type { ApiResponse, ApiSuccess } from "@/lib/api/types"
import type { Condition } from "@/lib/conditions"

export type AdminUserRole = "user" | "seller" | "admin"
export type AdminSellerStatus = "none" | "pending" | "approved" | "rejected"
export type AdminListingStatus = "pending" | "active" | "rejected" | "sold" | "removed"
export type AdminListingSort = "newest" | "oldest" | "price_asc" | "price_desc"
export type SellerApplicationStatus = "pending" | "approved" | "rejected"

export type AdminOrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
export type AdminPaymentStatus = "pending" | "paid" | "failed" | "expired" | "refunded"
export type AdminRefundStatus = "none" | "processing" | "succeeded" | "failed"
export type AdminPaymentProvider = "stripe"
export type AdminDateRange = "all" | "7d" | "30d" | "90d"
export type AdminSortOrder = "newest" | "oldest"

/** Mirrors the backend `AdminOrderDto` from `services/admin-order.ts`. */
export interface AdminOrderItem {
  id: string
  orderNumber: string
  createdAt: string
  orderStatus: AdminOrderStatus
  /** Snapshot address for admin oversight (admin DTOs only). */
  shippingAddress: import("@/lib/api/orders").ShippingAddressDto | null
  confirmedAt: string | null
  shippedAt: string | null
  deliveredAt: string | null
  refundedAt: string | null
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
    refundStatus: AdminRefundStatus
    refundId: string | null
    refundedAt: string | null
  } | null
}

export interface AdminOrdersCounts {
  total: number
  pending: number
  confirmed: number
  shipped: number
  delivered: number
  cancelled: number
  refunded: number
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
  /** Safe internal failure/expiry reason; null while pending/paid. */
  failureReason: string | null
  createdAt: string
  updatedAt: string
  paidAt: string | null
  failedAt: string | null
  expiresAt: string | null
  requiresManualReview: boolean
  manualReviewReason: string | null
  manualReviewResolvedAt: string | null
  refundStatus: AdminRefundStatus
  refundId: string | null
  refundAmount: number | null
  refundRequestedAt: string | null
  refundedAt: string | null
  refundFailedAt: string | null
  refundFailureReason: string | null
  refundEligible: boolean
  refundIneligibleReason: string | null
  order: { orderNumber: string; orderStatus: AdminOrderStatus } | null
  listing: { title: string; image: string; price: number } | null
  buyer: { id: string; name: string; email: string } | null
  seller: { id: string; name: string; email: string } | null
}

export interface AdminPaymentRefundResponse {
  payment: AdminPaymentItem
  outcome: "succeeded" | "processing" | "failed"
  refundStatus: AdminRefundStatus
  message: string
}

export interface AdminPaymentsTotals {
  /** Sum of every matching payment's amount ("processed volume"). */
  all: number
  /** Sum of `paid` payments ("settled", excludes refunded). */
  paid: number
  /** Sum of `pending` payments ("awaiting confirmation"). */
  pending: number
  /** Sum of `failed` payments ("declined"). */
  failed: number
  /** Sum of `refunded` payments (confirmed full refunds). */
  refunded: number
}

export interface AdminPaymentsCounts {
  total: number
  pending: number
  paid: number
  failed: number
  expired: number
  refunded: number
  refundProcessing: number
  requiresManualReview: number
  totals: AdminPaymentsTotals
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
  isSellerSuspended: boolean
  sellerSuspendedAt: string | null
  sellerSuspensionReason: string | null
  createdAt: string
  updatedAt: string
}

/** Mirrors `AdminUserOrderDto` from `bechedaw-server/src/services/admin-user.ts`. */
export interface AdminUserOrderItem {
  id: string
  orderNumber: string
  listingTitle: string
  role: "buyer" | "seller"
  counterpartyName: string | null
  amount: number
  currency: string
  orderStatus: AdminOrderStatus
  paymentStatus: AdminPaymentStatus | null
  createdAt: string
}

export interface AdminUserOrdersResponse {
  items: AdminUserOrderItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
  }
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
  /** Safe metadata only; download via the admin-only document proxy. */
  verificationDocument?: {
    contentType: string
    sizeBytes: number
    uploadedAt: string
  } | null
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
  condition: Condition
  status: AdminListingStatus
  images: string[]
  location: string | null
  category: { id: string; name: string; slug: string } | null
  seller: { id: string; name: string; image: string | null } | null
  approvedAt: string | null
  approvedBy: string | null
  rejectionReason: string | null
  isFeatured: boolean
  removedAt: string | null
  removalReason: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminListingsCounts {
  total: number
  pending: number
  active: number
  rejected: number
  sold: number
  removed: number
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

/* -------------------------------------------------------------------------- */
/* Admin overview (platform statistics)                                        */
/* -------------------------------------------------------------------------- */

/** Mirrors `AdminOverviewPayload` from `bechedaw-server/src/services/admin-overview.ts`. */
export interface AdminOverviewData {
  generatedAt: string
  users: {
    total: number
    buyers: number
    sellers: number
    admins: number
    banned: number
  }
  listings: {
    total: number
    active: number
    pending: number
    sold: number
    rejected: number
    removed?: number
  }
  orders: {
    total: number
    pending: number
    confirmed: number
    shipped: number
    delivered: number
    cancelled: number
    refunded: number
  }
  payments: {
    total: number
    paid: number
    pending: number
    failed: number
    expired: number
    refunded: number
    refundProcessing: number
    requiresManualReview: number
  }
  sellerApplications: {
    total: number
    pending: number
    approved: number
    rejected: number
  }
  reviews: { total: number; averageRating: number }
  revenue: {
    grossOrderAmount: number
    grossPaidAmount: number
    refundedAmount: number
    netRetainedAmount: number
    settledPaymentAmount: number
    refundedPaymentAmount: number
    currency: string
  }
  monthly: Array<{
    month: string
    label: string
    listings: number
    orders: number
    applications: number
    revenue: number
  }>
  listingStatus: Array<{
    status: AdminListingStatus
    count: number
    percent: number
  }>
  orderStatus: Array<{
    status: AdminOrderStatus
    count: number
    percent: number
  }>
  topCategories: Array<{
    id: string
    name: string
    count: number
    percent: number
  }>
  recentActivity: Array<{
    id: string
    type: "listing" | "order" | "application" | "user"
    title: string
    subtitle: string
    createdAt: string
  }>
}

/* -------------------------------------------------------------------------- */
/* Admin category management                                                   */
/* -------------------------------------------------------------------------- */

/** Mirrors `AdminCategoryDto` from `bechedaw-server/src/services/admin-category.ts`. */
export interface AdminCategoryItem {
  id: string
  name: string
  slug: string
  description: string | null
  image: string | null
  isActive: boolean
  listingCount: number
  childCategoryCount: number
  createdAt: string
  updatedAt: string
}

export interface AdminCategoriesCounts {
  total: number
  deletable: number
  inUse: number
  active: number
  inactive: number
}

export interface AdminCategoriesResponse {
  items: AdminCategoryItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    counts: AdminCategoriesCounts
  }
}

export interface AdminCategoryInput {
  name: string
  description?: string
  slug?: string
  image?: string | null
  isActive?: boolean
}

/* -------------------------------------------------------------------------- */
/* Admin review moderation                                                     */
/* -------------------------------------------------------------------------- */

/** Mirrors `AdminReviewDto` from `bechedaw-server/src/services/admin-review.ts`. */
export interface AdminReviewItem {
  id: string
  rating: number
  comment: string
  createdAt: string
  reviewer: { id: string; name: string; email: string } | null
  seller: { id: string; name: string } | null
  listing: { id: string; title: string; image: string | null } | null
  order: { id: string; orderNumber: string; status: string } | null
}

export interface AdminReviewsCounts {
  total: number
  rating1: number
  rating2: number
  rating3: number
  rating4: number
  rating5: number
}

export interface AdminReviewsResponse {
  items: AdminReviewItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    counts: AdminReviewsCounts
  }
}

export interface AdminReviewRemovalResult {
  id: string
  orderId: string
  notified: { seller: boolean; reviewer: boolean }
}

/* -------------------------------------------------------------------------- */
/* Admin seller management                                                     */
/* -------------------------------------------------------------------------- */

/** Mirrors `AdminSellerDto` from `bechedaw-server/src/services/admin-seller.ts`. */
export interface AdminSellerItem {
  id: string
  name: string
  email: string
  image: string | null
  role: AdminUserRole
  sellerStatus: AdminSellerStatus
  isBanned: boolean
  isSellerSuspended: boolean
  sellerSuspendedAt: string | null
  sellerSuspensionReason: string | null
  createdAt: string
  listingCount: number
  application: {
    id: string
    status: SellerApplicationStatus
    businessName: string | null
    businessDescription: string | null
    phone: string | null
    city: string | null
    reason: string | null
    submittedAt: string | null
  } | null
}

export interface AdminSellersCounts {
  total: number
  approved: number
  pending: number
  rejected: number
  banned: number
  suspended: number
}

/** Mirrors `AdminSellerDetail` from `bechedaw-server/src/services/admin-seller.ts`. */
export interface AdminSellerDetailData {
  seller: AdminSellerItem
  listingsByStatus: Record<string, number>
  totalOrdersReceived: number
  lifetimePaidRevenue: number
  recentSales: Array<{
    orderId: string
    orderNumber: string
    listingTitle: string
    buyerName: string | null
    amount: number
    currency: string
    paidAt: string | null
  }>
  listings: {
    items: Array<{
      id: string
      title: string
      price: number
      status: AdminListingStatus
      isFeatured: boolean
      views: number
      image: string | null
      createdAt: string
    }>
    meta: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean }
  }
}

export interface AdminSellersResponse {
  items: AdminSellerItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    counts: AdminSellersCounts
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

/**
 * Loads the aggregated platform statistics rendered by the admin overview.
 * All figures are computed by the backend; this only transports them.
 */
export async function fetchAdminOverview(): Promise<AdminOverviewData> {
  const json = await requestJson<AdminOverviewData>("/api/admin/overview")
  return json.data
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                  */
/* -------------------------------------------------------------------------- */

export async function fetchAdminCategories(params: {
  search?: string
  sort?: "name_asc" | "name_desc" | "newest" | "oldest"
  page?: number
  limit?: number
}): Promise<AdminCategoriesResponse> {
  const qs = new URLSearchParams()
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (params.sort && params.sort !== "name_asc") qs.set("sort", params.sort)
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 12))

  const json = await requestJson<AdminCategoryItem[]>(`/api/admin/categories?${qs.toString()}`)
  const meta = (json.meta ?? {}) as Partial<AdminCategoriesResponse["meta"]>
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
        deletable: 0,
        inUse: 0,
        active: json.data.length,
        inactive: 0,
      },
    },
  }
}

export async function createAdminCategory(input: AdminCategoryInput): Promise<AdminCategoryItem> {
  const json = await requestJson<AdminCategoryItem>("/api/admin/categories", {
    method: "POST",
    body: JSON.stringify(input),
  })
  return json.data
}

export async function updateAdminCategory(
  id: string,
  input: Partial<AdminCategoryInput>,
): Promise<AdminCategoryItem> {
  const json = await requestJson<AdminCategoryItem>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(input) },
  )
  return json.data
}

export async function deleteAdminCategory(id: string): Promise<{ id: string }> {
  const json = await requestJson<{ id: string }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  )
  return json.data
}

/**
 * Uploads a category image to Cloudinary via the backend proxy.
 * Mirrors the existing listing image upload flow: the file is read as a
 * base64 data URL and POSTed as JSON to `POST /api/admin/uploads/categories`,
 * which forwards it to the admin-only backend Cloudinary upload. The backend
 * contract is a JSON body `{ image }` — multipart FormData is not accepted.
 */
export async function uploadCategoryImage(
  file: File,
): Promise<{ url: string; publicId: string }> {
  const buffer = await file.arrayBuffer()
  let binary = ""
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  const image = `data:${file.type || "application/octet-stream"};base64,${btoa(binary)}`

  const res = await fetch("/api/admin/uploads/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image }),
    cache: "no-store",
  })

  const parsed = (await res.json().catch(() => null)) as {
    success?: boolean
    message?: string
    data?: { secure_url?: string; public_id?: string }
  } | null

  if (!res.ok || !parsed?.success || !parsed.data?.secure_url) {
    const message = parsed?.message ?? `Upload failed with status ${res.status}`
    throw new Error(message)
  }

  return { url: parsed.data.secure_url, publicId: parsed.data.public_id ?? "" }
}

/* -------------------------------------------------------------------------- */
/* Reviews                                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchAdminReviews(params: {
  search?: string
  rating?: number | ""
  sort?: "newest" | "oldest" | "rating_desc" | "rating_asc"
  page?: number
  limit?: number
}): Promise<AdminReviewsResponse> {
  const qs = new URLSearchParams()
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (typeof params.rating === "number") qs.set("rating", String(params.rating))
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort)
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 12))

  const json = await requestJson<AdminReviewItem[]>(`/api/admin/reviews?${qs.toString()}`)
  const meta = (json.meta ?? {}) as Partial<AdminReviewsResponse["meta"]>
  return {
    items: json.data,
    meta: {
      page: meta.page ?? 1,
      limit: meta.limit ?? 12,
      total: meta.total ?? json.data.length,
      totalPages: meta.totalPages ?? 1,
      hasNext: Boolean(meta.hasNext),
      counts:
        meta.counts ??
        {
          total: json.data.length,
          rating1: 0,
          rating2: 0,
          rating3: 0,
          rating4: 0,
          rating5: 0,
        },
    },
  }
}

export async function deleteAdminReview(
  id: string,
  reason: string,
): Promise<AdminReviewRemovalResult> {
  const json = await requestJson<AdminReviewRemovalResult>(
    `/api/admin/reviews/${encodeURIComponent(id)}`,
    { method: "DELETE", body: JSON.stringify({ reason }) },
  )
  return json.data
}

/* -------------------------------------------------------------------------- */
/* Sellers                                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchAdminSellers(params: {
  search?: string
  sellerStatus?: AdminSellerStatus | ""
  isBanned?: "true" | "false" | ""
  sort?: "newest" | "oldest"
  page?: number
  limit?: number
}): Promise<AdminSellersResponse> {
  const qs = new URLSearchParams()
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (params.sellerStatus) qs.set("sellerStatus", params.sellerStatus)
  if (params.isBanned) qs.set("isBanned", params.isBanned)
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort)
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 12))

  const json = await requestJson<AdminSellerItem[]>(`/api/admin/sellers?${qs.toString()}`)
  const meta = (json.meta ?? {}) as Partial<AdminSellersResponse["meta"]>
  return {
    items: json.data,
    meta: {
      page: meta.page ?? 1,
      limit: meta.limit ?? 12,
      total: meta.total ?? json.data.length,
      totalPages: meta.totalPages ?? 1,
      hasNext: Boolean(meta.hasNext),
      counts:
        meta.counts ??
        {
          total: json.data.length,
          approved: 0,
          pending: 0,
          rejected: 0,
          banned: 0,
          suspended: 0,
        },
    },
  }
}

export async function fetchAdminSellerDetail(
  id: string,
  params: { page?: number; limit?: number } = {},
): Promise<AdminSellerDetailData> {
  const qs = new URLSearchParams()
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 10))

  const json = await requestJson<AdminSellerDetailData>(
    `/api/admin/sellers/${encodeURIComponent(id)}?${qs.toString()}`,
  )
  return json.data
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

export async function fetchAdminUserOrders(
  id: string,
  params: { page?: number; limit?: number } = {},
): Promise<AdminUserOrdersResponse> {
  const qs = new URLSearchParams()
  qs.set("page", String(params.page ?? 1))
  qs.set("limit", String(params.limit ?? 10))

  const json = await requestJson<AdminUserOrderItem[]>(
    `/api/admin/users/${encodeURIComponent(id)}/orders?${qs.toString()}`,
  )
  const meta = (json.meta ?? {}) as Partial<AdminUserOrdersResponse["meta"]>
  return {
    items: json.data,
    meta: {
      page: meta.page ?? 1,
      limit: meta.limit ?? 10,
      total: meta.total ?? json.data.length,
      totalPages: meta.totalPages ?? 1,
      hasNext: Boolean(meta.hasNext),
    },
  }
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
  sort?: AdminListingSort
  page?: number
  limit?: number
}): Promise<AdminListingsResponse> {
  const qs = new URLSearchParams()
  if (params.status) qs.set("status", params.status)
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (params.categoryId) qs.set("categoryId", params.categoryId)
  if (params.sellerId) qs.set("sellerId", params.sellerId)
  if (params.dateRange && params.dateRange !== "all") qs.set("dateRange", params.dateRange)
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort)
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
        removed: 0,
      },
    },
  }
}

export async function setListingFeatured(
  id: string,
  featured: boolean,
): Promise<AdminListingItem> {
  const json = await requestJson<AdminListingItem>(
    `/api/admin/listings/${encodeURIComponent(id)}/feature`,
    {
      method: "PATCH",
      body: JSON.stringify({ featured }),
    },
  )
  return json.data
}

export async function removeAdminListing(
  id: string,
  reason: string,
): Promise<AdminListingItem> {
  const json = await requestJson<AdminListingItem>(
    `/api/admin/listings/${encodeURIComponent(id)}/remove`,
    {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    },
  )
  return json.data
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
  paymentStatus?: AdminPaymentStatus | ""
  dateRange?: AdminDateRange
  sort?: AdminSortOrder
  page?: number
  limit?: number
}): Promise<AdminOrdersResponse> {
  const qs = new URLSearchParams()
  if (params.search?.trim()) qs.set("search", params.search.trim())
  if (params.status) qs.set("status", params.status)
  if (params.paymentStatus) qs.set("paymentStatus", params.paymentStatus)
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
        confirmed: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
        refunded: 0,
      },
    },
  }
}

export async function fetchAdminPayments(params: {
  search?: string
  status?: AdminPaymentStatus | ""
  provider?: AdminPaymentProvider | ""
  refundStatus?: AdminRefundStatus | ""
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
  if (params.refundStatus) qs.set("refundStatus", params.refundStatus)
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
        refundProcessing: 0,
        requiresManualReview: 0,
        totals: { all: 0, paid: 0, pending: 0, failed: 0, refunded: 0 },
      },
    },
  }
}

/**
 * Initiates an admin-only full refund for a stored payment. No amount,
 * PaymentIntent or status is sent from the client — the backend derives all
 * of it and only marks the payment/order refunded after Stripe confirms.
 */
export async function refundAdminPayment(
  paymentId: string,
): Promise<AdminPaymentRefundResponse> {
  const json = await requestJson<AdminPaymentRefundResponse>(
    `/api/admin/payments/${encodeURIComponent(paymentId)}/refund`,
    { method: "POST" },
  )
  return { ...json.data, message: json.message || json.data.message }
}

export async function fetchPublicCategories(): Promise<Array<{ id: string; name: string; slug: string }>> {
  const apiBase = (
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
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
        slug: cat.slug ?? "",
      }))
      .filter((cat) => cat.id && cat.name && cat.slug)
  } catch {
    return []
  }
}
