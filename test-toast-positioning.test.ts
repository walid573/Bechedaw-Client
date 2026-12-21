import { describe, it, expect } from "bun:test"
import { readFileSync } from "node:fs"

const toastSource = readFileSync("src/components/ui/toast.tsx", "utf8")
const widgetSource = readFileSync(
  "src/components/ai-assistant/ai-assistant-widget.tsx",
  "utf8",
)

function sourceLine(source: string, marker: string): string {
  const line = source.split("\n").find((candidate) => candidate.includes(marker))
  expect(line).toBeDefined()
  return line ?? ""
}

describe("Toast positioning and stacking", () => {
  it("anchors the toast viewport top-right below the sticky header with safe-area spacing", () => {
    const viewportClass = sourceLine(
      toastSource,
      "pointer-events-none fixed top-",
    )

    expect(viewportClass).toContain(
      "top-[calc(4.75rem_+_env(safe-area-inset-top))]",
    )
    expect(viewportClass).toContain(
      "right-[max(1rem,env(safe-area-inset-right))]",
    )
    expect(viewportClass).toContain(
      "left-[max(1rem,env(safe-area-inset-left))]",
    )
    expect(viewportClass).toContain("sm:left-auto")
    expect(viewportClass).toContain("bottom-auto")
    expect(viewportClass.includes("bottom-4")).toBe(false)
    expect(viewportClass.includes("inset-x-4")).toBe(false)
  })

  it("places toasts above existing z-50 navigation and widget layers", () => {
    const viewportClass = sourceLine(
      toastSource,
      "pointer-events-none fixed top-",
    )
    expect(viewportClass).toContain("z-[60]")
  })

  it("uses top-anchored stack math, spacing, and enter/exit animations", () => {
    expect(toastSource).toContain("absolute top-0 right-0 left-auto")
    expect(toastSource).toContain("origin-top")
    expect(toastSource.includes("origin-bottom")).toBe(false)
    expect(toastSource.includes("absolute right-0 bottom-0")).toBe(false)

    expect(toastSource).toContain(
      "[--offset-y:calc(var(--toast-offset-y)+(var(--toast-index)*var(--gap))+var(--toast-swipe-movement-y))]",
    )
    expect(toastSource).toContain(
      "translateY(calc(var(--toast-swipe-movement-y)+(var(--toast-index)*var(--peek))+(var(--shrink)*var(--height))))",
    )
    expect(toastSource).toContain("[--gap:0.75rem]")
    expect(toastSource).toContain("[--peek:0.75rem]")
    expect(toastSource).toContain("after:bottom-full")
    expect(toastSource.includes("after:top-full")).toBe(false)
    expect(toastSource).toContain("data-starting-style:[transform:translateY(-150%)]")
    expect(toastSource).toContain(
      "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(-150%)]",
    )
    expect(toastSource).toContain('swipeDirection = ["up", "right"]')
  })

  it("keeps the AI Assistant launcher fixed at the bottom-right", () => {
    expect(widgetSource).toContain(
      "fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 max-md:bottom-[calc(12px+env(safe-area-inset-bottom))] max-md:right-3",
    )
  })
})
