import { describe, it, expect, mock } from "bun:test"
import { SELLER_NAV_ITEMS } from "./src/components/dashboard/seller-shell"

describe("Seller sidebar navigation", () => {
  it("removes Profile and keeps the other navigation items in order", () => {
    expect(SELLER_NAV_ITEMS.map((item) => item.label)).toEqual([
      "Overview",
      "My Listings",
      "Create Listing",
      "Orders",
      "My Purchases",
      "Settings",
    ])
    expect(SELLER_NAV_ITEMS.some((item) => item.label === "Profile")).toBe(false)
    expect(SELLER_NAV_ITEMS.some((item) => item.href === "/dashboard/seller/profile")).toBe(false)
  })

  it("enables Settings at /dashboard/seller/settings with no Soon state", () => {
    const settings = SELLER_NAV_ITEMS.find((item) => item.label === "Settings")
    expect(settings !== undefined).toBe(true)
    expect(settings?.href).toBe("/dashboard/seller/settings")
    expect(settings?.ready).toBe(true)
    // Every seller nav item is ready, so no item can render the "Soon" badge.
    expect(SELLER_NAV_ITEMS.every((item) => item.ready === true)).toBe(true)
  })

  it("keeps the unchanged items on their existing routes", () => {
    const byLabel = Object.fromEntries(SELLER_NAV_ITEMS.map((item) => [item.label, item.href]))
    expect(byLabel["Overview"]).toBe("/dashboard/seller")
    expect(byLabel["My Listings"]).toBe("/dashboard/seller/listings")
    expect(byLabel["Create Listing"]).toBe("/listing/create")
    expect(byLabel["Orders"]).toBe("/dashboard/seller/orders")
    expect(byLabel["My Purchases"]).toBe("/dashboard/seller/purchases")
  })
})

describe("Seller Settings page", () => {
  type Profile = {
    id: string
    name: string
    email: string
    phone: string
    city: string
    bio: string
    location: string
    avatar: string
  }
  const profile: Profile = {
    id: "seller-1",
    name: "Rafi Ahmed",
    email: "seller@bechedaw.com",
    phone: "+880 1712-345678",
    city: "Dhaka",
    bio: "Curating quality pre-loved goods.",
    location: "Dhaka, BD",
    avatar: "/avatar-demo.svg",
  }

  let mockGetSellerProfile: ReturnType<typeof mock>
  mock.module("@/lib/data/seller-profile", () => ({
    getSellerProfile: (...args: unknown[]) => mockGetSellerProfile(...args),
  }))

  async function loadPage() {
    return import("./src/app/(dashboard)/dashboard/seller/settings/page")
  }

  it("exposes Seller Hub settings metadata", async () => {
    const pageModule = await loadPage()
    expect(pageModule.metadata.title).toBe("Profile Settings - Seller Hub - Bechedaw")
  })

  it("renders the shared seller profile/settings form inside the Seller shell", async () => {
    const { default: SellerSettingsPage } = await loadPage()
    mockGetSellerProfile = mock(async () => ({
      success: true,
      message: "Seller profile loaded",
      data: { profile },
    }))

    const element = (await SellerSettingsPage()) as {
      props: {
        profile: Profile
        children: { props: { profile: Profile }; type: { name?: string } }
      }
    }
    expect(element.props.profile).toEqual(profile)
    expect(element.props.children.props.profile).toEqual(profile)
    expect(typeof element.props.children.type).toBe("function")
  })

  it("renders the dashboard error state when the profile cannot be loaded", async () => {
    const { default: SellerSettingsPage } = await loadPage()
    mockGetSellerProfile = mock(async () => ({
      success: false,
      message: "Your session has expired. Please sign in again to continue.",
      error: { code: "UNAUTHENTICATED" },
    }))

    const element = (await SellerSettingsPage()) as {
      props: { message?: string }
    }
    expect(element.props.message).toBe(
      "Your session has expired. Please sign in again to continue.",
    )
  })
})
