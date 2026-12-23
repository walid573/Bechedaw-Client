import type { Condition } from "./conditions"

export type UserRole = "user" | "seller" | "admin"

/** Matches `SELLER_STATUSES` in bechedaw-server/src/models/user.ts. */
export type SellerStatus = "none" | "pending" | "approved" | "rejected"

export interface AppUser {
  id: string
  name: string
  email: string
  image: string
  role: UserRole
  /** Optional until the auth session exposes it (see GET /users/me in the API docs). */
  sellerStatus?: SellerStatus
  emailVerified?: boolean
}

export interface Listing {
  id: string
  title: string
  category: string
  price: number
  currency: string
  /**
   * Backend condition enum value; render via `formatConditionLabel`.
   * Optional: absent when the API omits or returns an unrecognised condition,
   * so the UI can hide the label instead of misrepresenting the item.
   */
  condition?: Condition
  location: string
  image: string
  imageAlt: string
  /** Validated gallery images belonging to this listing only. */
  images?: string[]
  tags?: string[]
  /** Present for live DB listings loaded from the marketplace API. */
  description?: string
  /** ISO-8601 creation timestamp from the backend, when available. */
  createdAt?: string
  /** Real seller profile id for DB listings (absent on demo listings). */
  sellerId?: string
  sellerName?: string
  sellerImage?: string
  /** Backend category slug for browse links (absent on demo listings). */
  categorySlug?: string
  /** Admin-featured flag from the backend (homepage Featured section). */
  isFeatured?: boolean
  /**
   * True while another buyer's pending order reserves this listing.
   * Server-derived from actual pending orders — the listing stays `active`
   * but checkout is blocked until the order is cancelled/expired/confirmed.
   * Absent/false means normally available.
   */
  isReserved?: boolean
}

export interface Category {
  id: string
  name: string
  slug: string
  image: string
  imageAlt: string
  listingCount: number
}

export interface HowItWorksStep {
  number: string
  label: string
  title: string
  description: string
  icon: "userRound" | "packageSearch" | "shieldCheck" | "packageCheck"
}

export interface WhyFeature {
  number: string
  title: string
  description: string
  icon:
    | "shieldCheck"
    | "badgeCheck"
    | "creditCard"
    | "star"
    | "sparkles"
}

export interface FooterColumn {
  title: string
  links: { label: string; href: string }[]
}

export interface FooterSocial {
  label: string
  href: string
  icon: "facebook" | "instagram" | "twitter" | "linkedin"
}

export interface FooterPayment {
  label: string
  icon: "visa" | "mastercard" | "amex" | "paypal" | "googlePay" | "applePay"
}

export type NotificationType =
  | "listing_approved"
  | "listing_rejected"
  | "seller_application_approved"
  | "seller_application_rejected"
  | "new_order"
  | "payment_success"
  | "payment_received"
  | "order_confirmed"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled"
  | "order_expired"
  | "refund_completed"
  | "order_refunded"
  | "review_moderated"
  | "listing_removed"
  | "seller_suspended"
  | "seller_restored"

export interface Notification {
  id: string
  type: NotificationType
  title: string
  body: string
  isRead: boolean
  relatedId: string | null
  createdAt: string
}