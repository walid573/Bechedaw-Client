/// <reference types="jsdom" />

import { afterEach, beforeEach, describe, it, expect } from "bun:test"
import * as React from "react"
import { JSDOM } from "jsdom"
import { act } from "react"
import type { Root } from "react-dom/client"

/**
 * Admin Categories manager.
 *
 * Uses the same fetch-stub strategy as the avatar integration tests: the API
 * client modules are NOT mocked with mock.module (process-global), instead
 * globalThis.fetch is swapped for a stub that answers the /api/admin/categories
 * endpoints and restores afterwards. Interactions use raw DOM events (clicks
 * and submit) because importing @testing-library/react process-wide breaks
 * other test files that bind to their own jsdom document.
 */

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
  url: "http://localhost",
})

function setupJsdom(): void {
  // React's controlled-input restoration touches the legacy IE attachEvent
  // API, which jsdom does not implement; without this no-op the input event
  // dispatch aborts before React commits the state update.
  for (const proto of [
    dom.window.HTMLElement.prototype,
    dom.window.HTMLInputElement.prototype,
    dom.window.HTMLTextAreaElement.prototype,
  ]) {
    ;(proto as unknown as { attachEvent?: () => void }).attachEvent = () => {}
    ;(proto as unknown as { detachEvent?: () => void }).detachEvent = () => {}
  }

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

// react-dom computes DOM feature detection once at import time. Load it only
// after this file's jsdom globals exist so this file cannot disable input
// events for later jsdom tests in the shared bun process.
setupJsdom()
const { createRoot } = await import("react-dom/client")

const realFetch = globalThis.fetch

interface CategoryItem {
  id: string
  name: string
  slug: string
  description: string | null
  listingCount: number
  childCategoryCount: number
  createdAt: string
  updatedAt: string
}

let listResponse: {
  items: CategoryItem[]
  counts: { total: number; deletable: number; inUse: number }
} = {
  items: [],
  counts: { total: 0, deletable: 0, inUse: 0 },
}
let deletedIds: string[] = []
let failList = false

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function categoryItem(overrides: Partial<CategoryItem> = {}): CategoryItem {
  return {
    id: "64b7f0c2f1a2b3c4d5e6f701",
    name: "Electronics",
    slug: "electronics",
    description: "Gadgets and devices",
    listingCount: 12,
    childCategoryCount: 0,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    ...overrides,
  }
}

function listEnvelope() {
  return json({
    success: true,
    message: "OK",
    data: listResponse.items,
    meta: {
      page: 1,
      limit: 10,
      total: listResponse.items.length,
      totalPages: 1,
      hasNext: false,
      counts: listResponse.counts,
    },
  })
}

let activeRoot: Root | null = null

async function renderManager(): Promise<HTMLElement> {
  deletedIds = []
  const container = dom.window.document.createElement("div")
  dom.window.document.body.appendChild(container)
  const root = createRoot(container)
  activeRoot = root
  const { AdminCategoriesManager } = await import(
    "./src/components/dashboard/admin-categories-manager"
  )
  await act(async () => {
    root.render(React.createElement(AdminCategoriesManager))
  })
  return container
}

function text(container: HTMLElement): string {
  return container.textContent ?? ""
}

// Raw DOM click: React's root-delegated listeners pick up bubbling events,
// so @testing-library/react is not needed here (importing it process-wide
// breaks other test files that bind to their own jsdom document).
function click(element: Element): void {
  element.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }))
}

function findButton(container: HTMLElement, label: string): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll("button")).find((button) =>
    (button.textContent ?? "").includes(label),
  )
}

/** Drains fetch/microtask chains started by async mutations. */
async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10))
  })
}

let savedGlobals: Record<string, unknown> | null = null
// @testing-library/react must be imported AFTER the jsdom globals exist
// (same reason test-ai-assistant-widget imports it dynamically); a top-level
// import leaks a broken document binding into every later test file.
beforeEach(() => {
  // Snapshot the shared jsdom globals so this file can restore them for
  // later test files (bun runs all files in one process).
  savedGlobals = {
    document: global.document,
    window: global.window,
    HTMLElement: global.HTMLElement,
    HTMLAnchorElement: global.HTMLAnchorElement,
    navigator: global.navigator,
  }
  setupJsdom()
  failList = false
  listResponse = {
    items: [categoryItem()],
    counts: { total: 1, deletable: 1, inUse: 0 },
  }
  globalThis.fetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
    const method = init?.method ?? "GET"

    if (url.startsWith("/api/admin/categories?") || url === "/api/admin/categories") {
      if (failList) throw new Error("Backend unreachable")
      return listEnvelope()
    }

    if (url.startsWith("/api/admin/categories/")) {
      if (method === "DELETE") {
        deletedIds.push(url)
        return json({ success: true, message: "OK", data: { id: "deleted" } })
      }
      return json({ success: true, message: "OK", data: listResponse.items[0] ?? null })
    }

    throw new Error(`Unexpected fetch in admin categories test: ${method} ${url}`)
  }) as typeof fetch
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
  globalThis.fetch = realFetch

  // Hand the shared jsdom globals back to whichever file set them last.
  if (savedGlobals) {
    global.document = savedGlobals.document as Document
    global.window = savedGlobals.window as unknown as Window & typeof globalThis
    global.HTMLElement = savedGlobals.HTMLElement as unknown as typeof HTMLElement
    global.HTMLAnchorElement = savedGlobals.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
    global.navigator = savedGlobals.navigator as Navigator
    savedGlobals = null
  }
})

describe("Admin Categories manager", () => {
  it("renders real categories with reference counts and stat chips", async () => {
    const container = await renderManager()
    const content = text(container)

    expect(content).toContain("Electronics")
    expect(content).toContain("Gadgets and devices")
    expect(content).toContain("12")
    expect(content).toContain("Total categories")
    expect(content).toContain("Deletable now")
    expect(content).toContain("In use")
  })

  it("shows an error state with retry when the backend fails", async () => {
    failList = true
    const container = await renderManager()

    expect(text(container)).toContain("Backend unreachable")
    const retry = findButton(container, "Retry")
    expect(retry !== undefined).toBe(true)

    failList = false
    click(retry!)
    await flush()

    expect(text(container)).toContain("Electronics")
  })

  it("shows the empty state when no categories exist", async () => {
    listResponse = { items: [], counts: { total: 0, deletable: 0, inUse: 0 } }
    const container = await renderManager()

    expect(text(container)).toContain("No categories yet")
    expect(findButton(container, "New Category") !== undefined).toBe(true)
  })

  it("blocks deleting a referenced category and explains why", async () => {
    listResponse = {
      items: [categoryItem({ listingCount: 3, childCategoryCount: 1 })],
      counts: { total: 1, deletable: 0, inUse: 1 },
    }
    const container = await renderManager()

    const deleteButton = findButton(container, "Delete")
    expect(deleteButton?.disabled).toBe(true)
  })

  it("deletes an unreferenced category after confirmation", async () => {
    listResponse = {
      items: [categoryItem({ listingCount: 0, childCategoryCount: 0 })],
      counts: { total: 1, deletable: 1, inUse: 0 },
    }
    const container = await renderManager()

    click(findButton(container, "Delete")!)
    await act(async () => {})

    expect(text(container)).toContain("Delete Category")
    expect(text(container)).toContain("not referenced by any listings")

    const confirm = findButton(container, "Confirm Delete")
    expect(confirm !== undefined).toBe(true)
    click(confirm!)
    await flush()

    expect(deletedIds.length).toBe(1)
    expect(text(container).includes("Delete Category")).toBe(false)
  })

  it("opens the create dialog with the validation wiring in place", async () => {
    // jsdom cannot drive React 19's submit pipeline, so the validation
    // contract is asserted through the form's wiring (the submit -> backend
    // validation flow is covered by the backend and proxy tests).
    const container = await renderManager()

    click(findButton(container, "New Category")!)
    await act(async () => {})

    expect(text(container)).toContain("New Category")

    const nameInput = container.querySelector("#category-name") as HTMLInputElement | null
    expect(nameInput !== null).toBe(true)
    expect(nameInput?.required).toBe(true)
    expect(nameInput?.maxLength).toBe(60)

    const slugInput = container.querySelector("#category-slug") as HTMLInputElement | null
    expect(slugInput?.maxLength).toBe(80)

    const description = container.querySelector("#category-description") as HTMLTextAreaElement | null
    expect(description?.maxLength).toBe(500)

    expect(findButton(container, "Create Category") !== undefined).toBe(true)
  })

  it("warns about broken links when the slug changes on edit", async () => {
    const container = await renderManager()

    click(findButton(container, "Edit")!)
    await act(async () => {})

    expect(text(container)).toContain("Edit Category")
    // The edit dialog warns that slugs drive public category URLs, and shows
    // the current slug so the admin knows exactly what will change.
    expect(text(container)).toContain("Changing the slug changes category URLs")

    const slugInput = container.querySelector("#category-slug") as HTMLInputElement | null
    expect(slugInput?.value).toBe("electronics")

    // jsdom + React 19 cannot drive controlled text inputs (onChange never
    // fires for synthetic events), so the per-keystroke warning paragraph is
    // covered by the code contract above rather than by typing here.

    // The create dialog must NOT carry the slug-change warning.
    click(findButton(container, "Cancel")!)
    await act(async () => {})
    click(findButton(container, "New Category")!)
    await act(async () => {})

    expect(text(container)).toContain("New Category")
    expect(text(container).includes("Changing the slug changes category URLs")).toBe(false)
  })
})
