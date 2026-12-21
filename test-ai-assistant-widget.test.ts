/// <reference types="jsdom" />

import { describe, it, expect, mock, beforeEach, afterEach } from "bun:test"
import React from "react"
import { JSDOM } from "jsdom"

// ---------------------------------------------------------------------------
// jsdom environment setup (bun test runs in node by default, no document).
// A single module-level JSDOM instance owns the document. Other test files
// running in the same bun process can clobber `global.document`, so we
// re-apply our globals before every render.
// ---------------------------------------------------------------------------
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { url: "http://localhost" })

function setupJsdom(): void {
  global.document = dom.window.document
  globalThis.document = dom.window.document
  global.window = dom.window as unknown as Window & typeof globalThis
  globalThis.window = dom.window as unknown as Window & typeof globalThis
  global.HTMLElement = dom.window.HTMLElement
  globalThis.HTMLElement = dom.window.HTMLElement as unknown as typeof HTMLElement
  global.navigator = dom.window.navigator
  globalThis.navigator = dom.window.navigator

  // scrollIntoView is not available in jsdom
  if (!(globalThis.HTMLElement.prototype as { scrollIntoView?: () => void }).scrollIntoView) {
    ;(globalThis.HTMLElement.prototype as { scrollIntoView: () => void }).scrollIntoView =
      function () {}
  }
}

// Apply once for the imports below.
setupJsdom()

// ---------------------------------------------------------------------------
// Plain assertions that work with bun's expect (no jest-dom needed)
// ---------------------------------------------------------------------------
function inDocument(el: unknown): void {
  ;(expect(el as any) as unknown as { toBeDefined: () => void }).toBeDefined()
}
function notInDocument(el: unknown): void {
  ;(expect(el as any) as unknown as { toBeNull: () => void }).toBeNull()
}
function hasAttribute(el: unknown, name: string, value?: string): void {
  const elAny = el as { getAttribute?: (n: string) => string | null }
  expect(elAny.getAttribute?.(name)).toBe(value)
}

// ---------------------------------------------------------------------------
// Hand-rolled mock with reliable call tracking (Bun's mock().calls is
// unreliable once mockResolvedValue/mockImplementation are used).
// ---------------------------------------------------------------------------
let askCalls: unknown[] = []
let askImpl: (req: unknown) => unknown = async () => ({
  success: true,
  data: { answer: "", recommendedListings: [], disclaimer: "" },
})

const mockAskAssistant = async (req: unknown) => {
  askCalls.push(req)
  return askImpl(req)
}

mockAskAssistant.setResolved = (v: unknown) => {
  askImpl = async () => v
}
mockAskAssistant.setRejected = (v: unknown) => {
  askImpl = async () => {
    throw v
  }
}
// Returns the value directly so `await` unwraps promises correctly.
mockAskAssistant.setReturned = (v: unknown) => {
  askImpl = () => v
}
mockAskAssistant.setImplementation = (fn: (req: unknown) => unknown) => {
  askImpl = fn
}
mockAskAssistant.clearCalls = () => {
  askCalls = []
}

mock.module("@/lib/api/ai", () => ({
  askAssistant: mockAskAssistant,
}))

mock.module("next/link", () => ({
  default: (props: { children?: React.ReactNode; href?: string }) =>
    React.createElement("a", { href: props.href, "data-link": "true" }, props.children),
}))

// ---------------------------------------------------------------------------
// Import testing-library AFTER jsdom is configured (dynamic, not hoisted)
// ---------------------------------------------------------------------------
const testingLib = await import("@testing-library/react")
const { render, screen, fireEvent, waitFor } = testingLib

// ---------------------------------------------------------------------------
// Import widget AFTER mocks are registered
// ---------------------------------------------------------------------------
const { default: AiAssistantWidget } = await import("./src/components/ai-assistant/ai-assistant-widget")

function renderWidget() {
  setupJsdom()
  return render(React.createElement(AiAssistantWidget))
}

function openWidget() {
  const launcher = screen.getByLabelText("Open Bechedaw Assistant")
  click(launcher)
}

function closeWidget() {
  const close = screen.getByLabelText("Close assistant")
  click(close)
}

function renderWidgetOpen() {
  renderWidget()
  openWidget()
}

function click(el: Element) {
  fireEvent.click(el)
}

function submit(el: Element) {
  fireEvent.submit(el)
}

function sendInputText(text: string) {
  const textarea = screen.getByLabelText("Ask the assistant") as HTMLTextAreaElement
  fireEvent.input(textarea, { target: { value: text } })
  submit(screen.getByRole("button", { name: /Send message/i }))
}

function resetMock() {
  mockAskAssistant.clearCalls()
}

describe("AI Assistant widget open / close", () => {
  beforeEach(() => {
    resetMock()
    renderWidget()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("shows the launcher button when closed", () => {
    inDocument(screen.getByLabelText("Open Bechedaw Assistant"))
    notInDocument(screen.queryByLabelText("Close assistant"))
  })

  it("opens the panel when the launcher is clicked", () => {
    openWidget()
    inDocument(screen.getByRole("heading", { name: /Bechedaw Assistant/i }))
    notInDocument(screen.queryByLabelText("Open Bechedaw Assistant"))
  })

  it("closes the panel when the close button is clicked", () => {
    openWidget()
    closeWidget()
    inDocument(screen.getByLabelText("Open Bechedaw Assistant"))
  })
})

describe("Welcome state", () => {
  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("shows the welcome heading", () => {
    inDocument(screen.getByText(/Hi! I'm your Bechedaw Assistant\./i))
  })

  it("shows supporting text", () => {
    inDocument(screen.getByText(/Tell me what you're looking for/i))
  })

  it("renders four suggested prompts", () => {
    inDocument(screen.getByText("Find a phone under ৳30,000."))
    inDocument(screen.getByText("Show me laptops for university."))
    inDocument(screen.getByText("Find affordable study furniture."))
    inDocument(screen.getByText("Find affordable headphones."))
  })
})

describe("Suggested prompt submission", () => {
  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("sends a suggested prompt through the API flow", async () => {
    mockAskAssistant.setResolved({
      success: true,
      data: {
        answer: "Here are some phones.",
        recommendedListings: [],
        disclaimer: "Suggestions are based on listings currently available on Bechedaw.",
      },
    })

    const prompt = screen.getByText("Find a phone under ৳30,000.")
    click(prompt)

    await waitFor(() => {
      expect(askCalls.length).toBe(1)
      expect(askCalls[0]).toEqual({
        message: "Find a phone under ৳30,000.",
        conversation: [],
      })
    })

    expect(
      screen.getAllByText("Find a phone under ৳30,000.").some((el) => el.tagName === "P"),
    ).toBe(true)
  })
})

describe("Successful API response", () => {
  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("renders assistant answer and recommendation cards", async () => {
    mockAskAssistant.setResolved({
      success: true,
      data: {
        answer: "I found some laptops for you.",
        recommendedListings: [
          { id: "64f1a2b3c4d5e6f7a8b9c0d1", title: "MacBook Air M2", price: 85000, condition: "like_new" },
          { id: "64f1a2b3c4d5e6f7a8b9c0d2", title: "Dell XPS 13", price: 72000, condition: "good" },
        ],
        disclaimer: "Suggestions are based on listings currently available on Bechedaw.",
      },
    })

    click(screen.getByText("Show me laptops for university."))

    await waitFor(() => {
      inDocument(screen.getByText("I found some laptops for you."))
    }, { timeout: 5000 })

    await waitFor(() => {
      inDocument(screen.getByText("MacBook Air M2"))
      inDocument(screen.getByText("৳85,000"))
      inDocument(screen.getByText("Like New"))
    }, { timeout: 5000 })

    await waitFor(() => {
      inDocument(screen.getByText("Dell XPS 13"))
      inDocument(screen.getByText("৳72,000"))
      inDocument(screen.getByText("Good"))
    }, { timeout: 5000 })
    expect(screen.queryByText("like_new")).toBeNull()
  })

  it("formats all condition enum values as friendly labels", async () => {
    mockAskAssistant.setResolved({
      success: true,
      data: {
        answer: "Here are four options.",
        recommendedListings: [
          { id: "64f1a2b3c4d5e6f7a8b9c101", title: "Item New", price: 1000, condition: "new" },
          { id: "64f1a2b3c4d5e6f7a8b9c102", title: "Item Like New", price: 2000, condition: "like_new" },
          { id: "64f1a2b3c4d5e6f7a8b9c103", title: "Item Good", price: 3000, condition: "good" },
          { id: "64f1a2b3c4d5e6f7a8b9c104", title: "Item Fair", price: 4000, condition: "fair" },
        ],
        disclaimer: "Suggestions are based on listings currently available on Bechedaw.",
      },
    })

    sendInputText("Show me all conditions.")

    await waitFor(() => {
      inDocument(screen.getByText("New"))
      inDocument(screen.getByText("Like New"))
      inDocument(screen.getByText("Good"))
      inDocument(screen.getByText("Fair"))
    })
    expect(screen.queryByText("new")).toBeNull()
    expect(screen.queryByText("like_new")).toBeNull()
    expect(screen.queryByText("good")).toBeNull()
    expect(screen.queryByText("fair")).toBeNull()
  })

  it("renders a View Product link with the correct listing href", async () => {
    mockAskAssistant.setResolved({
      success: true,
      data: {
        answer: "Here is a phone.",
        recommendedListings: [
          { id: "abc123def456ghi789jkl012", title: "iPhone 14", price: 95000, condition: "fair" },
        ],
        disclaimer: "",
      },
    })

    click(screen.getByText("Find affordable headphones."))

    await waitFor(() => {
      inDocument(screen.getByText("iPhone 14"))
    })

    const viewLink = screen.getByRole("link", { name: /View iPhone 14/i })
    hasAttribute(viewLink, "href", "/listing/abc123def456ghi789jkl012")
  })
})

describe("Markdown rendering", () => {
  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("renders paragraphs, bold, inline code, bullet lists, and line breaks", async () => {
    mockAskAssistant.setResolved({
      success: true,
      data: {
        answer:
          "Here are **top picks**:\n\n- First `item`\n- Second item\n\nLine one\nLine two",
        recommendedListings: [],
        disclaimer: "",
      },
    })

    sendInputText("Show me picks.")

    await waitFor(() => {
      inDocument(screen.getByText("top picks"))
    })

    const log = screen.getByRole("log")
    const strong = screen.getByText("top picks")
    expect(strong.tagName).toBe("STRONG")
    const code = screen.getByText("item")
    expect(code.tagName).toBe("CODE")
    expect(log.querySelectorAll("li").length).toBe(2)
    expect(log.querySelectorAll("br").length).toBe(1)
    const answerParagraphs = Array.from(log.querySelectorAll("p")).filter(
      (p) => p.textContent !== "Show me picks.",
    )
    expect(answerParagraphs.length).toBe(2)
    expect((log.textContent ?? "").includes("**")).toBe(false)
    expect((log.textContent ?? "").includes("`")).toBe(false)
  })

  it("renders raw HTML and malicious input as harmless text", async () => {
    const malicious =
      '<img src=x onerror="alert(1)"> <script>alert("xss")</script> <a href="javascript:alert(1)">click</a>\n\n[bad](javascript:alert(1)) **safe bold**'
    mockAskAssistant.setResolved({
      success: true,
      data: {
        answer: malicious,
        recommendedListings: [],
        disclaimer: "",
      },
    })

    sendInputText("Render unsafe markup.")

    await waitFor(() => {
      inDocument(screen.getByText("safe bold"))
    })

    const log = screen.getByRole("log")
    expect(log.querySelector("img")).toBeNull()
    expect(log.querySelector("script")).toBeNull()
    expect(log.querySelector("a")).toBeNull()
    expect(log.querySelector("[onerror]")).toBeNull()
    expect(log.textContent ?? "").toContain('<img src=x onerror="alert(1)">')
    expect(log.textContent ?? "").toContain('<script>alert("xss")</script>')
    expect(log.textContent ?? "").toContain("[bad](javascript:alert(1))")
    expect(screen.getByText("safe bold").tagName).toBe("STRONG")
  })

  it("keeps bold text containing inline code safe", async () => {
    mockAskAssistant.setResolved({
      success: true,
      data: {
        answer: "**Condition: `like_new`**",
        recommendedListings: [],
        disclaimer: "",
      },
    })

    sendInputText("Explain conditions.")

    await waitFor(() => {
      inDocument(screen.getByText("like_new"))
    })

    const log = screen.getByRole("log")
    expect(log.querySelector("strong code")?.textContent).toBe("like_new")
    expect((log.textContent ?? "").includes("**")).toBe(false)
    expect((log.textContent ?? "").includes("`")).toBe(false)
  })
})

describe("No-match response", () => {
  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("shows the answer with no product cards", async () => {
    mockAskAssistant.setResolved({
      success: true,
      data: {
        answer: "I couldn't find any active listings matching your request right now.",
        recommendedListings: [],
        disclaimer: "Suggestions are based on listings currently available on Bechedaw.",
      },
    })

    sendInputText("Find a luxury yacht in Bangladesh.")

    await waitFor(() => {
      inDocument(screen.getByText(/couldn't find any active listings/i))
    })

    notInDocument(screen.queryByText(/Recommended listings/i))
  })
})

describe("Loading state", () => {
  let resolveLoading: (value: unknown) => void
  let loadingPromise: Promise<unknown>

  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("shows 'Finding relevant listings…' while waiting", async () => {
    loadingPromise = new Promise((res) => {
      resolveLoading = res
    })
    mockAskAssistant.setReturned(loadingPromise)

    click(screen.getByText("Find a phone under ৳30,000."))

    await waitFor(() => {
      inDocument(screen.getByText(/Finding relevant listings/i))
    })

    resolveLoading({
      success: true,
      data: { answer: "Done.", recommendedListings: [], disclaimer: "" },
    })
    await loadingPromise
  })
})

describe("API error and retry", () => {
  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("shows a friendly error and a Try again button", async () => {
    mockAskAssistant.setRejected(new Error("Network down"))

    click(screen.getByText("Find a phone under ৳30,000."))

    await waitFor(() => {
      inDocument(screen.getByText(/Network down/i))
    })

    await waitFor(() => {
      inDocument(screen.getByRole("button", { name: /Try again/i }))
    })
  })

  it("allows retry after error", async () => {
    // First call rejects, second call resolves
    let callCount = 0
    mockAskAssistant.setImplementation(async () => {
      callCount++
      if (callCount === 1) {
        throw new Error("Network down")
      }
      return {
        success: true,
        data: { answer: "Recovered.", recommendedListings: [], disclaimer: "" },
      }
    })

    click(screen.getByText("Find a phone under ৳30,000."))

    await waitFor(() => {
      inDocument(screen.getByText(/Network down/i))
    })

    click(screen.getByRole("button", { name: /Try again/i }))

    await waitFor(() => {
      inDocument(screen.getByText("Recovered."))
    })
  })

  it("retries without duplicating the user message and clears the draft on success", async () => {
    let callCount = 0
    mockAskAssistant.setImplementation(async () => {
      callCount++
      if (callCount === 1) {
        throw new Error("Network down")
      }
      return {
        success: true,
        data: { answer: "Recovered.", recommendedListings: [], disclaimer: "" },
      }
    })

    sendInputText("Find a phone under ৳30,000.")

    await waitFor(() => {
      inDocument(screen.getByText(/Network down/i))
    })

    const textarea = screen.getByLabelText("Ask the assistant") as HTMLTextAreaElement
    expect(textarea.value).toBe("Find a phone under ৳30,000.")
    const log = screen.getByRole("log")
    const userBubbles = Array.from(log.querySelectorAll("p")).filter(
      (p) => p.textContent === "Find a phone under ৳30,000.",
    )
    expect(userBubbles.length).toBe(1)
    expect(askCalls.length).toBe(1)
    expect(askCalls[0]).toEqual({
      message: "Find a phone under ৳30,000.",
      conversation: [],
    })

    click(screen.getByRole("button", { name: /Try again/i }))

    await waitFor(() => {
      inDocument(screen.getByText("Recovered."))
    })

    expect(askCalls.length).toBe(2)
    // Retry reuses the original request; the failed user message is not
    // appended as conversation history or as a second bubble.
    expect(askCalls[1]).toEqual({
      message: "Find a phone under ৳30,000.",
      conversation: [],
    })
    const retryLog = screen.getByRole("log")
    expect(
      Array.from(retryLog.querySelectorAll("p")).filter(
        (p) => p.textContent === "Find a phone under ৳30,000.",
      ).length,
    ).toBe(1)
    expect(screen.getAllByText("Recovered.").length).toBe(1)
    expect(
      (screen.getByLabelText("Ask the assistant") as HTMLTextAreaElement).value,
    ).toBe("")
  })

  it("preserves the draft and original message when a retry also fails", async () => {
    mockAskAssistant.setRejected(new Error("Network down"))

    sendInputText("Find a phone under ৳30,000.")

    await waitFor(() => {
      inDocument(screen.getByText(/Network down/i))
    })

    click(screen.getByRole("button", { name: /Try again/i }))

    await waitFor(() => {
      expect(askCalls.length).toBe(2)
    })

    await waitFor(() => {
      const retryButton = screen.getByRole("button", { name: /Try again/i }) as HTMLButtonElement
      expect(retryButton.disabled).toBe(false)
    })

    const failedRetryLog = screen.getByRole("log")
    expect(
      Array.from(failedRetryLog.querySelectorAll("p")).filter(
        (p) => p.textContent === "Find a phone under ৳30,000.",
      ).length,
    ).toBe(1)
    expect(
      (screen.getByLabelText("Ask the assistant") as HTMLTextAreaElement).value,
    ).toBe("Find a phone under ৳30,000.")
  })
})

describe("HTTP 429 rate-limit response", () => {
  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("displays retry information when backend returns 429", async () => {
    mockAskAssistant.setResolved({
      success: false,
      message: "Too many requests.",
      error: { code: "RATE_LIMITED", details: { retryAfterSeconds: 60 } },
    })

    click(screen.getByText("Find a phone under ৳30,000."))

    await waitFor(() => {
      inDocument(screen.getByText(/Rate limited. Retry after 60s./i))
    })
  })
})

describe("Duplicate submission prevention", () => {
  let resolveLoading: (value: unknown) => void
  let loadingPromise: Promise<unknown>

  beforeEach(() => {
    resetMock()
    renderWidgetOpen()
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("does not call the API again while loading", async () => {
    loadingPromise = new Promise((res) => {
      resolveLoading = res
    })
    mockAskAssistant.setReturned(loadingPromise)

    click(screen.getByText("Find a phone under ৳30,000."))

    click(screen.getByText("Find a phone under ৳30,000."))

    expect(askCalls.length).toBe(1)

    resolveLoading({
      success: true,
      data: { answer: "Done.", recommendedListings: [], disclaimer: "" },
    })
    await loadingPromise
  })
})
