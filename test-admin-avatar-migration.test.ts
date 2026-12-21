import { describe, it, expect, mock } from "bun:test"
import { readFileSync } from "node:fs"
import { renderToStaticMarkup } from "react-dom/server"
import * as RealReact from "react"

const CLOUD_URL =
  "https://res.cloudinary.com/test-cloud/image/upload/v1/bechedaw/avatars/avatar.png"
const LEGACY_URL =
  "http://localhost:5000/api/uploads/avatars/e61bda1c6a8fc3e355dec0a069820a66.jpg"

const admin = {
  id: "admin-1",
  name: "Bechedaw Admin",
  email: "admin@bechedaw.com",
  image: null as string | null,
  phone: "",
  city: "",
  bio: "",
  language: "en" as const,
  currency: "BDT" as const,
  role: "admin" as const,
  sellerStatus: "none" as const,
  createdAt: null,
}

function makeUser(name: string, image: string | null, role: "user" | "seller" | "admin") {
  return {
    id: `user-${name.replace(/\s+/g, "-").toLowerCase()}`,
    name,
    email: `${role}@example.com`,
    image,
    phone: "",
    city: "Dhaka",
    role,
    sellerStatus: "none" as const,
    isBanned: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }
}

// These two components load their data in effects, which never run under
// renderToStaticMarkup. Supply the loaded state through a deterministic hook
// shim so the real components render their post-load avatar markup.
let overrides: Record<number, unknown> = {}
let useStateCalls = 0

function shimUseState<T>(initial: T): [T, (value: T) => void] {
  const index = useStateCalls++
  const value = index in overrides ? (overrides[index] as T) : initial
  return [value, () => {}]
}

const reactDefault = (RealReact as unknown as { default: typeof RealReact }).default

const mockedReact = {
  ...RealReact,
  default: { ...reactDefault, useState: shimUseState },
  useState: shimUseState,
}
mock.module("react", () => mockedReact)

mock.module("@/components/auth-provider", () => ({
  useAuth: () => ({ user: admin, hydrated: true, logout: async () => {}, refreshProfile: async () => {} }),
}))
mock.module("@/components/ui/toast", () => ({ toast: { add() {} } }))

const { AdminProfileSettings } = await import(
  "./src/components/dashboard/admin-profile-settings"
)
const { AdminUsersManager } = await import(
  "./src/components/dashboard/admin-users-manager"
)

function renderWithState(element: React.ReactElement, state: Record<number, unknown>) {
  overrides = state
  useStateCalls = 0
  try {
    return renderToStaticMarkup(element)
  } finally {
    overrides = {}
    useStateCalls = 0
  }
}

// AdminProfileSettings hook order: 0 = profile, 7 = loading.
function adminSettingsState(image: string | null, name = "Bechedaw Admin") {
  return {
    0: { ...admin, name, image },
    7: false,
  }
}

// AdminUsersManager hook order: 0 = users, 10 = loading.
function usersManagerState(users: ReturnType<typeof makeUser>[]) {
  return {
    0: users,
    10: false,
  }
}

function expectNoPlaceholder(html: string) {
  expect(html.includes("/avatar-demo.svg")).toBe(false)
}

describe("Admin Settings avatar migration", () => {
  it("displays the admin's initials when there is no avatar", () => {
    const html = renderWithState(
      RealReact.createElement(AdminProfileSettings),
      adminSettingsState(null),
    )
    expect(html).toContain(">BA<")
    expect(html).toContain('role="img"')
    expect(html.includes("<img")).toBe(false)
    expectNoPlaceholder(html)
  })

  it("displays the admin's initials for a placeholder or empty avatar", () => {
    for (const image of ["/avatar-demo.svg", ""]) {
      const html = renderWithState(
        RealReact.createElement(AdminProfileSettings),
        adminSettingsState(image),
      )
      expect(html).toContain(">BA<")
      expectNoPlaceholder(html)
    }
  })

  it("displays a valid Cloudinary avatar", () => {
    const html = renderWithState(
      RealReact.createElement(AdminProfileSettings),
      adminSettingsState(CLOUD_URL),
    )
    expect(html).toContain(CLOUD_URL)
    expect(html.includes(">BA<")).toBe(false)
    expectNoPlaceholder(html)
  })

  it("uses the actual admin name for initials", () => {
    const html = renderWithState(
      RealReact.createElement(AdminProfileSettings),
      adminSettingsState(null, "Admin Audit"),
    )
    expect(html).toContain(">AA<")
  })

  it("keeps profile editing controls available", () => {
    const html = renderWithState(
      RealReact.createElement(AdminProfileSettings),
      adminSettingsState(CLOUD_URL),
    )
    expect(html).toContain("Edit Profile")
    expect(html).toContain("Profile Picture")
    expect(html).toContain("Save")
    expect(html).toContain("Administrator")
  })
})

describe("Admin Users Manager avatar migration", () => {
  const users = [
    makeUser("Tasnim Rahman", null, "user"),
    makeUser("Rafi Ahmed", CLOUD_URL, "seller"),
    makeUser("Admin Audit", LEGACY_URL, "admin"),
  ]

  it("displays initials for users without avatars and images for valid avatars", () => {
    const html = renderWithState(
      RealReact.createElement(AdminUsersManager),
      usersManagerState(users),
    )
    expect(html).toContain(">TR<")
    expect(html).toContain(CLOUD_URL)
    expect(html).toContain(LEGACY_URL)
    expectNoPlaceholder(html)
  })

  it("treats a placeholder avatar as missing", () => {
    const html = renderWithState(
      RealReact.createElement(AdminUsersManager),
      usersManagerState([makeUser("Tasnim Rahman", "/avatar-demo.svg", "user")]),
    )
    expect(html).toContain(">TR<")
    expectNoPlaceholder(html)
  })

  it("keeps user-management controls and badges functional", () => {
    const html = renderWithState(
      RealReact.createElement(AdminUsersManager),
      usersManagerState(users),
    )
    expect(html).toContain("View Details")
    expect(html).toContain("BUYER")
    expect(html).toContain("SELLER")
    expect(html).toContain("ADMIN")
    expect(html).toContain("Registration Date")
    expect(html).toContain("Account Status")
  })

  it("renders without crashing in the initial loading state", () => {
    const html = renderWithState(RealReact.createElement(AdminUsersManager), {})
    expect(html.length > 0).toBe(true)
    expectNoPlaceholder(html)
  })
})

describe("both migrated files use the shared avatar component", () => {
  it("no longer imports next/image or duplicates initials/placeholder handling", () => {
    for (const file of [
      "src/components/dashboard/admin-profile-settings.tsx",
      "src/components/dashboard/admin-users-manager.tsx",
    ]) {
      const source = readFileSync(file, "utf8")
      expect(source).toContain("UserAvatar")
      expect(source.includes("next/image")).toBe(false)
      expect(source.includes("/avatar-demo.svg")).toBe(false)
      expect(source.includes("getInitials")).toBe(false)
    }
  })
})
