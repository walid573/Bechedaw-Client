import { describe, it, expect } from "bun:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import {
  UserAvatar,
  getAvatarDisplayState,
  type UserAvatarProps,
} from "./src/components/user-avatar"
import { normalizeAvatarImage } from "./src/lib/avatar"

const CLOUD_URL =
  "https://res.cloudinary.com/test-cloud/image/upload/v1/bechedaw/avatars/avatar.png"
const LEGACY_URL =
  "http://localhost:5000/api/uploads/avatars/e61bda1c6a8fc3e355dec0a069820a66.jpg"

function render(props: UserAvatarProps): string {
  return renderToStaticMarkup(React.createElement(UserAvatar, props))
}

function expectInitials(html: string, initials: string) {
  expect(html).toContain('role="img"')
  expect(html).toContain(`>${initials}<`)
  expect(html.includes("<img")).toBe(false)
  expect(html.includes("/avatar-demo.svg")).toBe(false)
}

describe("UserAvatar display component", () => {
  it("renders a valid Cloudinary avatar as an image", () => {
    const html = render({ image: CLOUD_URL, name: "Rafi Ahmed", sizes: "40px" })
    expect(html).toContain("<img")
    expect(html).toContain(CLOUD_URL)
    expect(html).toContain('alt=""')
    expect(html.includes(">RA<")).toBe(false)
  })

  it("renders a valid legacy local avatar URL as an image", () => {
    const html = render({ image: LEGACY_URL, name: "Rafi Ahmed" })
    expect(html).toContain("<img")
    expect(html).toContain(LEGACY_URL)
    expect(html.includes(">RA<")).toBe(false)
  })

  it("renders initials for a null avatar", () => {
    expectInitials(render({ image: null, name: "Rafi Ahmed" }), "RA")
  })

  it("renders initials for an undefined avatar", () => {
    expectInitials(render({ name: "Rafi Ahmed" }), "RA")
  })

  it("renders initials for an empty avatar string", () => {
    expectInitials(render({ image: "   ", name: "Rafi Ahmed" }), "RA")
  })

  it("renders initials for known placeholder avatars instead of the placeholder file", () => {
    for (const placeholder of ["/avatar-demo.svg", "/avatar-demo.svg?v=1"]) {
      const html = render({ image: placeholder, name: "Rafi Ahmed" })
      expectInitials(html, "RA")
      expect(html.includes(placeholder)).toBe(false)
    }
  })

  it("renders initials for unsafe or transient avatar URLs", () => {
    for (const value of [
      "javascript:alert(1)",
      "blob:http://localhost:3000/abc",
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==",
    ]) {
      expectInitials(render({ image: value, name: "Rafi Ahmed" }), "RA")
    }
  })

  it("builds initials from different names and defaults to U", () => {
    expectInitials(render({ image: null, name: "Buyer" }), "BU")
    expectInitials(render({ image: null, name: "Bechedaw Admin" }), "BA")
    expectInitials(render({ image: null, name: "Admin Audit" }), "AA")
    expectInitials(render({ image: null }), "U")
  })

  it("uses the accessible fallback label from alt or the name", () => {
    const labelled = render({ image: null, name: "Rafi Ahmed" })
    expect(labelled).toContain('aria-label="Rafi Ahmed&#x27;s profile picture"')
    const custom = render({ image: null, name: "Rafi Ahmed", alt: "Seller avatar" })
    expect(custom).toContain('aria-label="Seller avatar"')
  })

  it("preserves caller sizing, border and responsive wrapper classes", () => {
    const html = render({
      image: null,
      name: "Rafi Ahmed",
      className: "size-24 border border-burgundy/10 bg-warm-ivory sm:size-28",
      fallbackClassName: "bg-warm-ivory text-2xl sm:text-3xl",
    })
    expect(html).toContain(
      "relative inline-flex shrink-0 overflow-hidden rounded-full size-24 border border-burgundy/10 bg-warm-ivory sm:size-28",
    )
    expect(html).toContain("text-2xl sm:text-3xl")
  })
})

describe("UserAvatar failed-image fallback state", () => {
  it("switches from image to initials when the current src has failed to load", () => {
    const initial = getAvatarDisplayState(normalizeAvatarImage(CLOUD_URL), "Rafi Ahmed")
    expect(initial).toEqual({ kind: "image", src: CLOUD_URL })

    // This is the state produced by the Image onError handler for the same src.
    const failed = getAvatarDisplayState(normalizeAvatarImage(CLOUD_URL), "Rafi Ahmed", CLOUD_URL)
    expect(failed).toEqual({ kind: "initials", initials: "RA" })
  })

  it("a different failed src does not suppress a new avatar URL", () => {
    const state = getAvatarDisplayState(normalizeAvatarImage(CLOUD_URL), "Rafi Ahmed", LEGACY_URL)
    expect(state).toEqual({ kind: "image", src: CLOUD_URL })
  })

  it("a failed placeholder still resolves to initials", () => {
    const state = getAvatarDisplayState(
      normalizeAvatarImage("/avatar-demo.svg"),
      "Rafi Ahmed",
    )
    expect(state).toEqual({ kind: "initials", initials: "RA" })
  })
})
