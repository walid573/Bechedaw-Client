import { afterEach, describe, it, expect, mock } from "bun:test"
import { readFileSync } from "node:fs"
import * as React from "react"
import { JSDOM } from "jsdom"

const CLOUD_URL =
  "https://res.cloudinary.com/test-cloud/image/upload/v1/bechedaw/avatars/avatar.png"
const LEGACY_URL =
  "http://localhost:5000/api/uploads/avatars/e61bda1c6a8fc3e355dec0a069820a66.jpg"

// ---------------------------------------------------------------------------
// jsdom environment for interactive client rendering with the real React.
// These components load their data in effects, so they are mounted with
// createRoot + act instead of renderToStaticMarkup. API modules are mocked
// below; React itself is never mocked so other test files stay unaffected.
// ---------------------------------------------------------------------------
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
  url: "http://localhost",
})

function setupJsdom(): void {
  global.document = dom.window.document
  globalThis.document = dom.window.document
  global.window = dom.window as unknown as Window & typeof globalThis
  globalThis.window = dom.window as unknown as Window & typeof globalThis
  global.HTMLElement = dom.window.HTMLElement
  globalThis.HTMLElement = dom.window.HTMLElement as unknown as typeof HTMLElement
  global.HTMLAnchorElement = dom.window.HTMLAnchorElement
  globalThis.HTMLAnchorElement =
    dom.window.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
  global.navigator = dom.window.navigator
  globalThis.navigator = dom.window.navigator
  ;(
    globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
}

setupJsdom()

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

function adminProfile(name: string, image: string | null) {
  return {
    id: "admin-1",
    name,
    email: "admin@bechedaw.com",
    image,
    phone: "",
    city: "",
    bio: "",
    language: "en" as const,
    currency: "BDT" as const,
    role: "admin" as const,
    sellerStatus: "none" as const,
    createdAt: "2026-01-01T00:00:00.000Z",
  }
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

// ---------------------------------------------------------------------------
// Mutable data sources behind the mocked API modules.
// ---------------------------------------------------------------------------
let currentProfile = adminProfile("Bechedaw Admin", null)

function usersResponse(items: ReturnType<typeof makeUser>[]) {
  return {
    items,
    meta: {
      page: 1,
      limit: 10,
      total: items.length,
      totalPages: 1,
      hasNext: false,
      counts: {
        total: items.length,
        buyers: items.filter((item) => item.role === "user").length,
        sellers: items.filter((item) => item.role === "seller").length,
        admins: items.filter((item) => item.role === "admin").length,
      },
    },
  }
}

let usersForTest: ReturnType<typeof makeUser>[] = []
let fetchUsersImpl: () => Promise<ReturnType<typeof usersResponse>> = async () =>
  usersResponse(usersForTest)

function profileBody() {
  return {
    success: true,
    message: "OK",
    data: { user: currentProfile },
  }
}

const realFetch = globalThis.fetch

// The admin pages load their data through the shared fetch-based API clients.
// Stub fetch only while a component is mounting instead of mocking the API
// modules, because Bun's mock.module is process-global and would leak into
// unrelated tests (e.g. avatar persistence tests using the real buyer client).
const adminFetch = (async (input: RequestInfo | URL): Promise<Response> => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url

  if (url.startsWith("/api/me")) {
    return new Response(JSON.stringify(profileBody()), {
      status: 200,
      headers: { "content-type": "application/json" },
    })
  }

  if (url.startsWith("/api/admin/users")) {
    const response = await fetchUsersImpl()
    return new Response(
      JSON.stringify({
        success: true,
        message: "OK",
        data: response.items,
        meta: response.meta,
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    )
  }

  throw new Error(`Unexpected fetch in admin avatar test: ${url}`)
}) as typeof fetch

mock.module("@/components/auth-provider", () => ({
  useAuth: () => ({
    user: admin,
    hydrated: true,
    logout: async () => {},
    refreshProfile: async () => {},
  }),
}))
mock.module("@/components/ui/toast", () => ({ toast: { add() {} } }))
mock.module("next/link", () => ({
  default: ({
    children,
    href,
    className,
  }: {
    children?: React.ReactNode
    href?: string
    className?: string
  }) => React.createElement("a", { href, className }, children),
}))

const { createRoot } = await import("react-dom/client")
const { AdminProfileSettings } = await import(
  "./src/components/dashboard/admin-profile-settings"
)
const { AdminUsersManager } = await import(
  "./src/components/dashboard/admin-users-manager"
)

// ---------------------------------------------------------------------------
// Mounting helpers
// ---------------------------------------------------------------------------
let root: { render: (node: React.ReactNode) => void; unmount: () => void } | null =
  null
let container: HTMLDivElement | null = null

async function cleanupRoot(): Promise<void> {
  if (root) {
    const current = root
    await React.act(async () => {
      current.unmount()
    })
    root = null
  }
  container?.remove()
  container = null
}

async function mount(element: React.ReactElement): Promise<HTMLDivElement> {
  setupJsdom()
  await cleanupRoot()

  const view = document.createElement("div")
  document.body.appendChild(view)
  container = view
  root = createRoot(view)

  const previousFetch = globalThis.fetch
  globalThis.fetch = adminFetch
  try {
    await React.act(async () => {
      root!.render(element)
    })
    // Flush the load effects' resolved promises so their state commits land.
    await React.act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  } finally {
    globalThis.fetch = previousFetch
  }

  return view
}

async function mountAdminSettings(image: string | null, name = "Bechedaw Admin") {
  currentProfile = adminProfile(name, image)
  return mount(React.createElement(AdminProfileSettings))
}

async function mountUsersManager(users: ReturnType<typeof makeUser>[]) {
  usersForTest = users
  fetchUsersImpl = async () => usersResponse(users)
  return mount(React.createElement(AdminUsersManager))
}

afterEach(async () => {
  setupJsdom()
  await cleanupRoot()
  document.body.innerHTML = ""
})

function initialsLabels(view: HTMLElement): string[] {
  return Array.from(view.querySelectorAll('[role="img"]')).map((node) =>
    (node.textContent ?? "").trim(),
  )
}

function imageSources(view: HTMLElement): string[] {
  return Array.from(view.querySelectorAll("img")).map(
    (img) => img.getAttribute("src") ?? "",
  )
}

function expectNoPlaceholder(view: HTMLElement) {
  expect(view.innerHTML.includes("/avatar-demo.svg")).toBe(false)
}

describe("Admin Settings avatar migration", () => {
  it("displays the admin's initials when there is no avatar", async () => {
    const view = await mountAdminSettings(null)
    expect(initialsLabels(view)).toContain("BA")
    expect(view.querySelectorAll('span[role="img"]').length > 0).toBe(true)
    expect(view.querySelectorAll("img").length).toBe(0)
    expectNoPlaceholder(view)
  })

  it("displays the admin's initials for a placeholder or empty avatar", async () => {
    for (const image of ["/avatar-demo.svg", ""]) {
      const view = await mountAdminSettings(image)
      expect(initialsLabels(view)).toContain("BA")
      expect(view.querySelectorAll("img").length).toBe(0)
      expectNoPlaceholder(view)
    }
  })

  it("displays a valid Cloudinary avatar", async () => {
    const view = await mountAdminSettings(CLOUD_URL)
    expect(imageSources(view).some((src) => src.includes(CLOUD_URL))).toBe(true)
    expect(initialsLabels(view).includes("BA")).toBe(false)
    expectNoPlaceholder(view)
  })

  it("uses the actual admin name for initials", async () => {
    const view = await mountAdminSettings(null, "Admin Audit")
    expect(initialsLabels(view)).toContain("AA")
  })

  it("keeps profile editing controls available", async () => {
    const view = await mountAdminSettings(CLOUD_URL)
    const content = view.textContent ?? ""
    expect(content).toContain("Edit Profile")
    expect(content).toContain("Profile Picture")
    expect(content).toContain("Save")
    expect(content).toContain("Administrator")
  })
})

describe("Admin Users Manager avatar migration", () => {
  const users = [
    makeUser("Tasnim Rahman", null, "user"),
    makeUser("Rafi Ahmed", CLOUD_URL, "seller"),
    makeUser("Admin Audit", LEGACY_URL, "admin"),
  ]

  it("displays initials for users without avatars and images for valid avatars", async () => {
    const view = await mountUsersManager(users)
    expect(initialsLabels(view)).toContain("TR")
    expect(imageSources(view).some((src) => src.includes(CLOUD_URL))).toBe(true)
    expect(imageSources(view).some((src) => src.includes(LEGACY_URL))).toBe(true)
    expectNoPlaceholder(view)
  })

  it("treats a placeholder avatar as missing", async () => {
    const view = await mountUsersManager([
      makeUser("Tasnim Rahman", "/avatar-demo.svg", "user"),
    ])
    expect(initialsLabels(view)).toContain("TR")
    expect(view.querySelectorAll("img").length).toBe(0)
    expectNoPlaceholder(view)
  })

  it("keeps user-management controls and badges functional", async () => {
    const view = await mountUsersManager(users)
    const content = view.textContent ?? ""
    expect(content).toContain("View Details")
    expect(content).toContain("BUYER")
    expect(content).toContain("SELLER")
    expect(content).toContain("ADMIN")
    expect(content).toContain("Registration Date")
    expect(content).toContain("Account Status")
  })

  it("renders without crashing in the initial loading state", async () => {
    usersForTest = []
    fetchUsersImpl = () => new Promise(() => {})
    const view = await mount(React.createElement(AdminUsersManager))
    expect(view.childElementCount > 0).toBe(true)
    expect((view.textContent ?? "").includes("Tasnim Rahman")).toBe(false)
    expectNoPlaceholder(view)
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
