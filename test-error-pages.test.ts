/// <reference types="jsdom" />

import { afterEach, beforeEach, describe, it, expect, mock } from "bun:test"
import * as React from "react"
import { JSDOM } from "jsdom"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"

/**
 * Custom 404 and Unauthorized pages.
 *
 * Both pages must explain what happened and offer a safe way back, without
 * touching protected data.
 */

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
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
    true
}

setupJsdom()

let backCalls = 0
let authState: {
  user: { role: "user" | "seller" | "admin" } | null
  hydrated: boolean
} = { user: null, hydrated: true }

mock.module("next/navigation", () => ({
  useRouter: () => ({
    back: () => {
      backCalls += 1
    },
    replace: () => {},
    push: () => {},
    prefetch: () => {},
  }),
  usePathname: () => "/dashboard/admin",
  useSearchParams: () => new URLSearchParams(),
}))

mock.module("@/components/auth-provider", () => ({
  useAuth: () => ({
    user: authState.user,
    hydrated: authState.hydrated,
    login: async () => ({ ok: true }),
    signup: async () => ({ ok: true }),
    logout: async () => {},
    refreshProfile: async () => null,
  }),
}))

let activeRoot: Root | null = null

async function render(Component: React.ComponentType): Promise<HTMLElement> {
  const container = dom.window.document.createElement("div")
  dom.window.document.body.appendChild(container)
  const root = createRoot(container)
  activeRoot = root
  await act(async () => {
    root.render(React.createElement(Component))
  })
  return container
}

function hrefs(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll("a")).map((link) =>
    link.getAttribute("href") ?? "",
  )
}

beforeEach(() => {
  setupJsdom()
  backCalls = 0
  authState = { user: null, hydrated: true }
})

afterEach(async () => {
  const root = activeRoot
  activeRoot = null
  if (root) {
    await act(async () => {
      root.unmount()
    })
  }
  dom.window.document.body.innerHTML = ""
})

describe("Custom 404 page", () => {
  it("explains the 404 and links home and to browse listings", async () => {
    const { default: NotFound } = await import("./src/app/not-found")
    const container = await render(NotFound)
    const content = container.textContent ?? ""

    expect(content).toContain("404")
    expect(content).toContain("We couldn't find that page")

    const links = hrefs(container)
    expect(links).toContain("/")
    expect(links).toContain("/browse")
    expect(content).toContain("Back to homepage")
    expect(content).toContain("Browse listings")
  })
})

describe("Unauthorized page", () => {
  it("explains the missing permission and offers safe navigation when signed in", async () => {
    authState = { user: { role: "seller" }, hydrated: true }
    const { default: UnauthorizedPage } = await import("./src/app/unauthorized/page")
    const container = await render(UnauthorizedPage)
    const content = container.textContent ?? ""

    expect(content).toContain("403")
    expect(content).toContain("You don't have access to this area")
    expect(content).toContain("signed in")

    const links = hrefs(container)
    // A signed-in seller is sent to their own dashboard, never to another role's.
    expect(links).toContain("/dashboard/seller")
    expect(links.includes("/dashboard/admin")).toBe(false)
    expect(links).toContain("/")
  })

  it("offers sign in instead of a dashboard link when signed out", async () => {
    authState = { user: null, hydrated: true }
    const { default: UnauthorizedPage } = await import("./src/app/unauthorized/page")
    const container = await render(UnauthorizedPage)

    const links = hrefs(container)
    expect(links).toContain("/signin")
    expect(links.some((href) => href.startsWith("/dashboard"))).toBe(false)
  })

  it("waits for the auth state before showing navigation", async () => {
    authState = { user: null, hydrated: false }
    const { default: UnauthorizedPage } = await import("./src/app/unauthorized/page")
    const container = await render(UnauthorizedPage)
    const content = container.textContent ?? ""

    expect(content).toContain("Checking your account")
    expect(hrefs(container).includes("/signin")).toBe(false)
  })
})
