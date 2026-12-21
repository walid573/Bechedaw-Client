import { describe, it, expect, mock } from "bun:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { readFileSync } from "node:fs"

const CLOUD_URL =
  "https://res.cloudinary.com/test-cloud/image/upload/v1/bechedaw/avatars/avatar.png"
const LEGACY_URL =
  "http://localhost:5000/api/uploads/avatars/e61bda1c6a8fc3e355dec0a069820a66.jpg"

let currentUser: Record<string, unknown> | null = null

// The shells/menu read the auth and navigation hooks; stub them so the real
// components can be rendered with server-side markup in the existing test style.
mock.module("@/components/auth-provider", () => ({
  useAuth: () => ({
    user: currentUser,
    hydrated: true,
    logout: async () => {},
    refreshProfile: async () => {},
  }),
}))
mock.module("next/navigation", () => ({
  usePathname: () => "/dashboard/buyer",
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
}))
mock.module("next/font/google", () => ({
  Inter: () => ({ variable: "font-inter" }),
  Plus_Jakarta_Sans: () => ({ variable: "font-jakarta" }),
}))

const { BuyerShell } = await import("./src/components/dashboard/buyer-shell")
const { AdminShell } = await import("./src/components/dashboard/admin-shell")
const { SellerShell } = await import("./src/components/dashboard/seller-shell")
const { AccountMenu } = await import("./src/components/nav-account-menu")
const { PublicSellerProfile } = await import("./src/components/public-seller-profile")
const { ListingDetailsClient } = await import("./src/components/listing-details-client")

function makeUser(image: string | null) {
  return {
    id: "buyer-1",
    name: "Tasnim Rahman",
    email: "buyer@bechedaw.com",
    image,
    role: "user",
  }
}

function makeAdmin(image: string | null) {
  return {
    id: "admin-1",
    name: "Bechedaw Admin",
    email: "admin@bechedaw.com",
    image,
    role: "admin",
  }
}

function makeSellerProfile(avatar: string | null) {
  return {
    id: "seller-1",
    name: "Rafi Ahmed",
    email: "seller@bechedaw.com",
    phone: "",
    city: "Dhaka",
    bio: "Bio",
    location: "Dhaka, BD",
    avatar,
  }
}

function render(element: React.ReactElement): string {
  return renderToStaticMarkup(element)
}

function expectNoPlaceholder(html: string) {
  expect(html.includes("/avatar-demo.svg")).toBe(false)
}

describe("UserAvatar integration in dashboard shells", () => {
  it("Buyer sidebar shows initials when the user has no avatar", () => {
    currentUser = makeUser(null)
    const html = render(
      React.createElement(BuyerShell, {} as never, null),
    )
    expect(html).toContain(">TR<")
    expect(html).toContain('role="img"')
    expect(html.includes("<img")).toBe(false)
    expectNoPlaceholder(html)
  })

  it("Buyer sidebar shows the saved Cloudinary avatar", () => {
    currentUser = makeUser(CLOUD_URL)
    const html = render(
      React.createElement(BuyerShell, {} as never, null),
    )
    expect(html).toContain(CLOUD_URL)
    expect(html.includes(">TR<")).toBe(false)
  })

  it("Admin sidebar shows initials when the user has no avatar", () => {
    currentUser = makeAdmin(null)
    const html = render(React.createElement(AdminShell, {} as never, null))
    expect(html).toContain(">BA<")
    expect(html).toContain('role="img"')
    expectNoPlaceholder(html)
  })

  it("Admin sidebar shows the saved Cloudinary avatar", () => {
    currentUser = makeAdmin(CLOUD_URL)
    const html = render(React.createElement(AdminShell, {} as never, null))
    expect(html).toContain(CLOUD_URL)
  })

  it("Seller sidebar shows initials for a null/placeholder avatar", () => {
    for (const avatar of [null, "/avatar-demo.svg", ""]) {
      const html = render(
        React.createElement(
          SellerShell,
          { profile: makeSellerProfile(avatar) } as never,
          null,
        ),
      )
      expect(html).toContain(">RA<")
      expectNoPlaceholder(html)
    }
  })

  it("Seller sidebar keeps legacy and Cloudinary avatar URLs", () => {
    for (const avatar of [LEGACY_URL, CLOUD_URL]) {
      const html = render(
        React.createElement(
          SellerShell,
          { profile: makeSellerProfile(avatar) } as never,
          null,
        ),
      )
      expect(html).toContain(avatar)
      expect(html.includes(">RA<")).toBe(false)
    }
  })
})

describe("UserAvatar integration in the public account menu", () => {
  it("account trigger and menu show initials when there is no avatar", () => {
    currentUser = makeUser(null)
    const html = render(React.createElement(AccountMenu, { user: currentUser as never }))
    expect(html).toContain(">TR<")
    expect(html.includes("<img")).toBe(false)
    expectNoPlaceholder(html)
  })

  it("account trigger and menu show the saved avatar", () => {
    currentUser = makeUser(CLOUD_URL)
    const html = render(React.createElement(AccountMenu, { user: currentUser as never }))
    expect(html).toContain(CLOUD_URL)
    expect(html.includes(">TR<")).toBe(false)
  })
})

describe("UserAvatar integration on public seller surfaces", () => {
  const seller = {
    id: "seller-1",
    name: "Rafi Ahmed",
    avatar: null as string | null,
    city: "Dhaka",
    location: "Dhaka, BD",
    bio: "Bio",
    memberSince: "2026-01-01T00:00:00.000Z",
    sellerStatus: "approved",
    activeListings: 1,
    joinedAt: "2026-01-01T00:00:00.000Z",
  }
  const profileProps = {
    initialListings: [],
    initialMeta: { page: 1, limit: 12, total: 0, totalPages: 1 },
    initialSort: "newest",
    initialPage: 1,
  }

  it("public seller header shows initials when the avatar is missing", () => {
    const html = render(
      React.createElement(PublicSellerProfile, {
        seller: { ...seller, avatar: null },
        ...profileProps,
      } as never),
    )
    expect(html).toContain(">RA<")
    expectNoPlaceholder(html)
  })

  it("public seller header keeps a valid Cloudinary avatar", () => {
    const html = render(
      React.createElement(PublicSellerProfile, {
        seller: { ...seller, avatar: CLOUD_URL },
        ...profileProps,
      } as never),
    )
    expect(html).toContain(CLOUD_URL)
    expect(html.includes(">RA<")).toBe(false)
  })

  const listing = {
    id: "6b27f8c94f9554a9f1d570cc",
    title: "Test Listing",
    category: "Books",
    price: 100,
    currency: "BDT",
    condition: "Good",
    location: "Dhaka",
    image: "/listing-books.jpg",
    imageAlt: "Test Listing",
    images: [],
    sellerId: "seller-1",
    sellerName: "Rafi Ahmed",
  }

  it("product detail seller card shows initials when the avatar is missing", () => {
    currentUser = null
    const html = render(
      React.createElement(ListingDetailsClient, {
        listing,
        seller: { ...seller, avatar: null },
      } as never),
    )
    expect(html).toContain(">RA<")
    expectNoPlaceholder(html)
  })

  it("product detail seller card keeps a legacy avatar URL", () => {
    currentUser = null
    const html = render(
      React.createElement(ListingDetailsClient, {
        listing,
        seller: { ...seller, avatar: LEGACY_URL },
      } as never),
    )
    expect(html).toContain(LEGACY_URL)
    expect(html.includes(">RA<")).toBe(false)
  })
})

describe("all eight avatar surfaces use the shared component", () => {
  const files = [
    "src/components/nav-account-menu.tsx",
    "src/components/navbar.tsx",
    "src/components/dashboard/buyer-shell.tsx",
    "src/components/dashboard/seller-shell.tsx",
    "src/components/dashboard/admin-shell.tsx",
    "src/components/public-seller-profile.tsx",
    "src/components/listing-details-client.tsx",
  ]

  it("imports UserAvatar and never renders the placeholder or resolveAvatarUrl", () => {
    for (const file of files) {
      const source = readFileSync(file, "utf8")
      expect(source).toContain("UserAvatar")
      expect(source.includes("resolveAvatarUrl")).toBe(false)
      expect(source.includes("/avatar-demo.svg")).toBe(false)
    }
    // The component itself is the single place that implements the fallback.
    const component = readFileSync("src/components/user-avatar.tsx", "utf8")
    expect(component).toContain("normalizeAvatarImage")
    expect(component).toContain("getAvatarInitials")
    expect(component).toContain("onError")
  })
})
