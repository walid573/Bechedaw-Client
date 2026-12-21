/// <reference types="jsdom" />

import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test"
import * as React from "react"
import { JSDOM } from "jsdom"
import { act } from "react"
import type { Root } from "react-dom/client"
import type { MarketplaceProfile } from "./src/lib/auth-profile"

type Role = "user" | "seller" | "admin"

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

const previousGlobals = {
  document: global.document,
  window: global.window,
  HTMLElement: global.HTMLElement,
  HTMLAnchorElement: global.HTMLAnchorElement,
  navigator: global.navigator,
  fetch: globalThis.fetch,
  actEnv: (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean })
    .IS_REACT_ACT_ENVIRONMENT,
}

// ReactDOM feature detection must initialize after jsdom globals exist.
setupJsdom()
const { createRoot } = await import("react-dom/client")

function restorePreviousGlobals(): void {
  global.document = previousGlobals.document as typeof global.document
  globalThis.document = previousGlobals.document as typeof document
  global.window = previousGlobals.window as unknown as Window & typeof globalThis
  globalThis.window = previousGlobals.window as unknown as Window & typeof globalThis
  global.HTMLElement = previousGlobals.HTMLElement as unknown as typeof HTMLElement
  globalThis.HTMLElement = previousGlobals.HTMLElement as unknown as typeof HTMLElement
  global.HTMLAnchorElement = previousGlobals.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
  globalThis.HTMLAnchorElement =
    previousGlobals.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
  global.navigator = previousGlobals.navigator as typeof navigator
  globalThis.navigator = previousGlobals.navigator as typeof navigator
  globalThis.fetch = previousGlobals.fetch
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
    previousGlobals.actEnv as boolean | undefined
}

const sellerAuthUser = {
  id: "auth-seller",
  name: "Rafi Ahmed",
  email: "seller@bechedaw.com",
}
const buyerAuthUser = {
  id: "auth-buyer",
  name: "Tasnim Rahman",
  email: "buyer@bechedaw.com",
}
const adminAuthUser = {
  id: "auth-admin",
  name: "Bechedaw Admin",
  email: "admin@bechedaw.com",
}
const sellerProfile: MarketplaceProfile = {
  id: "profile-seller",
  name: "Rafi Ahmed",
  email: "seller@bechedaw.com",
  image: null,
  role: "seller",
  sellerStatus: "approved",
}
const buyerProfile: MarketplaceProfile = {
  id: "profile-buyer",
  name: "Tasnim Rahman",
  email: "buyer@bechedaw.com",
  image: null,
  role: "user",
  sellerStatus: "none",
}
const adminProfile: MarketplaceProfile = {
  id: "profile-admin",
  name: "Bechedaw Admin",
  email: "admin@bechedaw.com",
  image: null,
  role: "admin",
  sellerStatus: "none",
}

const authUserByRole: Record<Role, typeof buyerAuthUser> = {
  user: buyerAuthUser,
  seller: sellerAuthUser,
  admin: adminAuthUser,
}
const profileByRole: Record<Role, MarketplaceProfile> = {
  user: buyerProfile,
  seller: sellerProfile,
  admin: adminProfile,
}

interface MockSessionEnvelope {
  user: { id: string; name?: string; email?: string } | null
}
interface MockAuthError {
  code?: string
  message?: string
}

let sessionData: MockSessionEnvelope | null = null
let sessionIsPending = false
let sessionListeners = new Set<() => void>()

function notifySession(): void {
  for (const listener of [...sessionListeners]) listener()
}

let signOutImpl: () => Promise<{
  data?: unknown
  error?: MockAuthError | null
}> = async () => {
  sessionData = null
  return { data: null, error: null }
}
let signInImpl: (input: unknown) => Promise<{
  data?: unknown
  error?: MockAuthError | null
}> = async () => ({ data: {}, error: null })
let signUpImpl: (input: unknown) => Promise<{
  data?: unknown
  error?: MockAuthError | null
}> = async () => ({ data: {}, error: null })
let refetchImpl: () => Promise<void> = async () => {
  notifySession()
}
let refetchCalls = 0
let signInCalls: unknown[] = []

function useSessionMock() {
  const [, forceRender] = React.useState(0)
  React.useEffect(() => {
    const listener = () => forceRender((value) => value + 1)
    sessionListeners.add(listener)
    return () => {
      sessionListeners.delete(listener)
    }
  }, [])
  return {
    data: sessionData,
    isPending: sessionIsPending,
    refetch: async () => {
      refetchCalls += 1
      await refetchImpl()
    },
  }
}

let currentPathname = "/dashboard"
let currentNext: string | null = null
let replaceCalls: string[] = []

const routerMock = {
  replace: (href: string) => {
    replaceCalls.push(href)
  },
  push: () => {},
  back: () => {},
  prefetch: () => {},
  refresh: () => {},
}

mock.module("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => currentPathname,
  useSearchParams: () => new URLSearchParams(currentNext ? { next: currentNext } : {}),
}))

mock.module("next/link", () => ({
  default: (props: { children?: React.ReactNode; href?: string; className?: string }) =>
    React.createElement(
      "a",
      { href: props.href, className: props.className },
      props.children,
    ),
}))

mock.module("@/lib/auth-client", () => ({
  authClient: {
    useSession: useSessionMock,
    signIn: {
      email: (input: unknown) => {
        signInCalls.push(input)
        return signInImpl(input)
      },
    },
    signUp: {
      email: (input: unknown) => signUpImpl(input),
    },
    signOut: () => signOutImpl(),
  },
}))

// Load the real AuthProvider through a unique specifier so a module mock
// registered by an earlier test file cannot replace it in the shared bun
// process, then point the alias at the real implementation for this file's
// component imports.
const realProviderSpecifier = "./src/components/auth-provider?real-provider=1"
const realProvider = (await import(realProviderSpecifier)) as typeof import(
  "./src/components/auth-provider"
)
mock.module("@/components/auth-provider", () => ({
  AuthProvider: realProvider.AuthProvider,
  useAuth: realProvider.useAuth,
}))
const { AuthProvider, useAuth } = realProvider

const { default: DashboardLayout } = await import("./src/app/(dashboard)/layout")
const { default: DashboardRedirect } = await import("./src/app/(dashboard)/dashboard/page")
const { default: SignInPage, resolvePostLoginDestination } = await import(
  "./src/app/(public)/signin/page"
)

type AuthContextValue = ReturnType<typeof useAuth>
let captured: AuthContextValue | null = null

function Consumer() {
  const ctx = useAuth()
  captured = ctx
  const label = ctx.user
    ? `${ctx.hydrated ? "ready" : "loading"}:${ctx.user.role}:${ctx.user.id}`
    : `${ctx.hydrated ? "ready" : "loading"}:none`
  return React.createElement("div", null, label)
}

let activeRoot: Root | null = null

async function flushAsync(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

async function render(element: React.ReactElement): Promise<{
  container: HTMLElement
  root: Root
}> {
  const container = dom.window.document.createElement("div")
  dom.window.document.body.appendChild(container)
  const root = createRoot(container)
  activeRoot = root
  await act(async () => {
    root.render(element)
  })
  return { container, root }
}

async function renderWithAuth(element: React.ReactElement): Promise<{
  container: HTMLElement
  root: Root
}> {
  const result = await render(React.createElement(AuthProvider, null, element))
  await flushAsync()
  return result
}

async function unmountRoot(root: Root): Promise<void> {
  await act(async () => {
    root.unmount()
  })
  if (activeRoot === root) activeRoot = null
}

function profileResponse(profile: MarketplaceProfile): Response {
  return new Response(
    JSON.stringify({
      success: true,
      message: "Marketplace profile loaded",
      data: { user: profile },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  )
}

function unauthenticatedResponse(): Response {
  return new Response(
    JSON.stringify({
      success: false,
      message: "Your session has expired.",
      error: { code: "UNAUTHENTICATED" },
    }),
    { status: 401, headers: { "content-type": "application/json" } },
  )
}

type FetchHandler = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

function defaultFetchHandler(): Promise<Response> {
  const authUserId = sessionData?.user?.id
  if (authUserId === sellerAuthUser.id) return Promise.resolve(profileResponse(sellerProfile))
  if (authUserId === buyerAuthUser.id) return Promise.resolve(profileResponse(buyerProfile))
  if (authUserId === adminAuthUser.id) return Promise.resolve(profileResponse(adminProfile))
  return Promise.resolve(unauthenticatedResponse())
}

let fetchHandler: FetchHandler = defaultFetchHandler

beforeEach(() => {
  setupJsdom()
  sessionData = null
  sessionIsPending = false
  sessionListeners = new Set()
  captured = null
  refetchCalls = 0
  signInCalls = []
  currentPathname = "/dashboard"
  currentNext = null
  replaceCalls = []
  signOutImpl = async () => {
    sessionData = null
    return { data: null, error: null }
  }
  signInImpl = async () => ({ data: {}, error: null })
  signUpImpl = async () => ({ data: {}, error: null })
  refetchImpl = async () => {
    notifySession()
  }
  fetchHandler = defaultFetchHandler
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    fetchHandler(input, init)) as typeof fetch
})

afterEach(async () => {
  const root = activeRoot
  activeRoot = null
  if (root) {
    await unmountRoot(root)
  }
  dom.window.document.body.innerHTML = ""
  restorePreviousGlobals()
})

// ---------------------------------------------------------------------------
// Dashboard route guard
// ---------------------------------------------------------------------------

describe("DashboardLayout route guard", () => {
  it("redirects unauthenticated users from /dashboard to /signin", async () => {
    currentPathname = "/dashboard"
    sessionData = null

    await renderWithAuth(
      React.createElement(DashboardLayout, null, React.createElement(DashboardRedirect)),
    )

    expect(replaceCalls).toEqual(["/signin"])
  })

  for (const [role, home] of [
    ["user", "/dashboard/buyer"],
    ["seller", "/dashboard/seller"],
    ["admin", "/dashboard/admin"],
  ] as Array<[Role, string]>) {
    it(`allows /dashboard to resolve the ${role} dashboard`, async () => {
      currentPathname = "/dashboard"
      sessionData = { user: authUserByRole[role] }

      await renderWithAuth(
        React.createElement(DashboardLayout, null, React.createElement(DashboardRedirect)),
      )

      expect(replaceCalls).toEqual([home])
    })
  }

  const crossRoleCases: Array<[Role, string]> = [
    ["user", "/dashboard/seller"],
    ["user", "/dashboard/admin"],
    ["seller", "/dashboard/buyer"],
    ["seller", "/dashboard/admin"],
    ["admin", "/dashboard/buyer"],
    ["admin", "/dashboard/seller"],
  ]

  for (const [role, pathname] of crossRoleCases) {
    it(`redirects ${role} from ${pathname} to /unauthorized`, async () => {
      currentPathname = pathname
      sessionData = { user: authUserByRole[role] }

      const { container } = await renderWithAuth(
        React.createElement(DashboardLayout, null, React.createElement("div", null, "protected")),
      )

      expect(replaceCalls).toEqual(["/unauthorized"])
      expect(container.textContent).not.toContain("protected")
    })
  }
})

// ---------------------------------------------------------------------------
// Sign-in routing
// ---------------------------------------------------------------------------

describe("SignIn post-login routing", () => {
  it("sends user, seller, and admin to their own default dashboard", async () => {
    currentPathname = "/signin"

    for (const role of ["user", "seller", "admin"] as Role[]) {
      replaceCalls = []
      sessionData = { user: authUserByRole[role] }
      const { root } = await renderWithAuth(React.createElement(SignInPage))
      expect(replaceCalls).toEqual([`/dashboard/${role === "user" ? "buyer" : role}`])
      await unmountRoot(root)
    }
  })

  const crossRoleNextCases: Array<[Role, string, string]> = [
    ["user", "/dashboard/seller", "/dashboard/buyer"],
    ["user", "/dashboard/admin/users", "/dashboard/buyer"],
    ["seller", "/dashboard/buyer/orders", "/dashboard/seller"],
    ["admin", "/dashboard/buyer", "/dashboard/admin"],
  ]

  for (const [role, next, expected] of crossRoleNextCases) {
    it(`rejects cross-role next=${next} for ${role}`, async () => {
      currentPathname = "/signin"
      currentNext = next
      sessionData = { user: authUserByRole[role] }

      await renderWithAuth(React.createElement(SignInPage))

      expect(replaceCalls).toEqual([expected])
    })
  }

  it("preserves legitimate checkout and listing destinations", async () => {
    currentPathname = "/signin"
    currentNext = "/checkout/64b7f0c2f1a2b3c4d5e6f701"
    sessionData = { user: buyerAuthUser }

    const first = await renderWithAuth(React.createElement(SignInPage))
    expect(replaceCalls).toEqual(["/checkout/64b7f0c2f1a2b3c4d5e6f701"])
    await unmountRoot(first.root)

    replaceCalls = []
    currentNext = "/listing/6b27f8c94f9554a9f1d570cc"
    sessionData = { user: sellerAuthUser }

    await renderWithAuth(React.createElement(SignInPage))
    expect(replaceCalls).toEqual(["/listing/6b27f8c94f9554a9f1d570cc"])
  })

  it("keeps a role's own dashboard sub-route", async () => {
    currentPathname = "/signin"
    currentNext = "/dashboard/buyer/orders?page=2"
    sessionData = { user: buyerAuthUser }

    await renderWithAuth(React.createElement(SignInPage))

    expect(replaceCalls).toEqual(["/dashboard/buyer/orders?page=2"])
  })

  it("preserves open-redirect protection", async () => {
    currentPathname = "/signin"
    sessionData = { user: buyerAuthUser }

    for (const unsafe of ["https://evil.example", "//evil.example/path"]) {
      replaceCalls = []
      currentNext = unsafe
      const { root } = await renderWithAuth(React.createElement(SignInPage))
      expect(replaceCalls).toEqual(["/dashboard/buyer"])
      await unmountRoot(root)
    }
  })

  it("rejects normalized cross-role dashboard traversal", () => {
    expect(
      resolvePostLoginDestination("/dashboard/buyer/../seller", "user"),
    ).toBe("/dashboard/buyer")
    expect(
      resolvePostLoginDestination("/dashboard?next=/dashboard/seller", "user"),
    ).toBe("/dashboard/buyer")
  })

  it("does not navigate in handleSubmit; only the hydrated role redirects", async () => {
    currentPathname = "/signin"
    sessionData = null
    let resolveBuyerProfile: ((response: Response) => void) | null = null

    fetchHandler = () => {
      if (sessionData?.user?.id === buyerAuthUser.id) {
        return new Promise<Response>((resolve) => {
          resolveBuyerProfile = resolve
        })
      }
      return Promise.resolve(unauthenticatedResponse())
    }
    signInImpl = async () => {
      sessionData = { user: buyerAuthUser }
      return { data: {}, error: null }
    }

    const { container } = await renderWithAuth(React.createElement(SignInPage))
    expect(replaceCalls).toEqual([])

    const demoButton = Array.from(container.querySelectorAll("button")).find((button) =>
      (button.textContent ?? "").includes("buyer@bechedaw.com"),
    )
    expect(demoButton).toBeDefined()

    await act(async () => {
      demoButton!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }))
    })

    const form = container.querySelector("form")
    expect(form).not.toBeNull()

    await act(async () => {
      form!.dispatchEvent(
        new dom.window.Event("submit", { bubbles: true, cancelable: true }),
      )
    })
    await flushAsync()

    expect(signInCalls.length).toBe(1)
    expect((signInCalls[0] as { email?: string }).email).toBe("buyer@bechedaw.com")
    expect(resolveBuyerProfile).not.toBeNull()
    // handleSubmit must not perform a competing redirect before the role hydrates.
    expect(replaceCalls).toEqual([])

    await act(async () => {
      resolveBuyerProfile!(profileResponse(buyerProfile))
      await Promise.resolve()
    })
    await flushAsync()

    expect(replaceCalls).toEqual(["/dashboard/buyer"])
  })
})

// ---------------------------------------------------------------------------
// AuthProvider account switching
// ---------------------------------------------------------------------------

describe("AuthProvider account switching", () => {
  it("clears the seller profile on logout and loads the buyer profile on login", async () => {
    sessionData = { user: sellerAuthUser }
    let signOutCalls = 0
    signOutImpl = async () => {
      signOutCalls += 1
      sessionData = null
      return { data: null, error: null }
    }

    const { container } = await renderWithAuth(React.createElement(Consumer))

    expect(captured?.hydrated).toBe(true)
    expect(captured?.user?.role).toBe("seller")
    expect(captured?.user?.id).toBe(sellerProfile.id)
    expect(container.textContent).toContain(`ready:seller:${sellerProfile.id}`)

    let result: unknown
    await act(async () => {
      result = await captured!.logout()
    })
    await flushAsync()

    expect(signOutCalls).toBe(1)
    expect(result).toEqual({ ok: true })
    expect(captured?.user).toBeNull()
    expect(captured?.hydrated).toBe(true)
    expect(container.textContent).toBe("ready:none")

    signInImpl = async () => {
      sessionData = { user: buyerAuthUser }
      return { data: {}, error: null }
    }

    await act(async () => {
      result = await captured!.login("buyer@bechedaw.com", "bechedaw123")
    })
    await flushAsync()

    expect(result).toEqual({ ok: true })
    expect(captured?.hydrated).toBe(true)
    expect(captured?.user?.role).toBe("user")
    expect(captured?.user?.id).toBe(buyerProfile.id)
    expect(captured?.user?.email).toBe(buyerProfile.email)
    expect(container.textContent).toContain(`ready:user:${buyerProfile.id}`)
  })

  it("ignores a late seller profile response after switching to a buyer", async () => {
    sessionData = { user: sellerAuthUser }
    let resolveSellerProfile: ((response: Response) => void) | null = null

    fetchHandler = () => {
      const authUserId = sessionData?.user?.id
      if (authUserId === sellerAuthUser.id) {
        return new Promise<Response>((resolve) => {
          resolveSellerProfile = resolve
        })
      }
      if (authUserId === buyerAuthUser.id) {
        return Promise.resolve(profileResponse(buyerProfile))
      }
      return Promise.resolve(unauthenticatedResponse())
    }

    const { container } = await renderWithAuth(React.createElement(Consumer))
    expect(resolveSellerProfile).not.toBeNull()
    expect(captured?.user).toBeNull()
    expect(captured?.hydrated).toBe(false)

    await act(async () => {
      expect(await captured!.logout()).toEqual({ ok: true })
    })
    await flushAsync()

    signInImpl = async () => {
      sessionData = { user: buyerAuthUser }
      return { data: {}, error: null }
    }
    await act(async () => {
      expect(await captured!.login("buyer@bechedaw.com", "bechedaw123")).toEqual({
        ok: true,
      })
    })
    await flushAsync()

    expect(captured?.user?.role).toBe("user")
    expect(captured?.user?.id).toBe(buyerProfile.id)

    // The old seller /api/me request resolves after the buyer is active.
    await act(async () => {
      resolveSellerProfile!(profileResponse(sellerProfile))
      await Promise.resolve()
    })
    await flushAsync()

    expect(captured?.hydrated).toBe(true)
    expect(captured?.user?.role).toBe("user")
    expect(captured?.user?.id).toBe(buyerProfile.id)
    expect(container.textContent).toContain(`ready:user:${buyerProfile.id}`)
  })

  it("returns an explicit failure when BetterAuth signOut returns an error", async () => {
    sessionData = { user: sellerAuthUser }
    await renderWithAuth(React.createElement(Consumer))
    expect(captured?.user?.role).toBe("seller")
    const refetchBefore = refetchCalls

    signOutImpl = async () => ({
      data: null,
      error: { code: "INTERNAL_ERROR", message: "Sign out failed" },
    })

    let result: unknown
    await act(async () => {
      result = await captured!.logout()
    })
    await flushAsync()

    expect(result).toEqual({ ok: false, error: "Sign out failed" })
    expect(captured?.user?.role).toBe("seller")
    expect(captured?.hydrated).toBe(true)
    expect(refetchCalls).toBe(refetchBefore)
  })

  it("returns an explicit network error when signOut throws", async () => {
    sessionData = { user: sellerAuthUser }
    await renderWithAuth(React.createElement(Consumer))
    expect(captured?.user?.role).toBe("seller")

    signOutImpl = async () => {
      throw new Error("offline")
    }

    let result: unknown
    await act(async () => {
      result = await captured!.logout()
    })
    await flushAsync()

    expect(result).toEqual({
      ok: false,
      error: "We couldn't reach the auth service. Check your connection and try again.",
    })
    expect(captured?.user?.role).toBe("seller")
  })

  it("clears the previous seller profile before signup and loads the new user profile", async () => {
    sessionData = { user: sellerAuthUser }
    await renderWithAuth(React.createElement(Consumer))
    expect(captured?.user?.role).toBe("seller")

    let resolveSignUp: (() => void) | null = null
    signUpImpl = async () => {
      await new Promise<void>((resolve) => {
        resolveSignUp = resolve
      })
      sessionData = { user: buyerAuthUser }
      return { data: {}, error: null }
    }

    let signupPromise: ReturnType<AuthContextValue["signup"]> | null = null
    await act(async () => {
      signupPromise = captured!.signup("New User", "new@example.com", "password123")
      await Promise.resolve()
    })
    await flushAsync()

    // Old seller profile must be cleared while the new signup is in flight.
    expect(captured?.user).toBeNull()
    expect(captured?.hydrated).toBe(false)

    let result: unknown
    await act(async () => {
      resolveSignUp!()
      result = await signupPromise!
    })
    await flushAsync()

    expect(result).toEqual({ ok: true })
    expect(captured?.hydrated).toBe(true)
    expect(captured?.user?.role).toBe("user")
    expect(captured?.user?.id).toBe(buyerProfile.id)
    expect(captured?.user?.id).not.toBe(sellerProfile.id)
  })
})
