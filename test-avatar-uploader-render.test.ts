import { describe, it, expect } from "bun:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { AvatarUploader } from "./src/components/dashboard/avatar-uploader"

const CLOUD_URL =
  "https://res.cloudinary.com/test-cloud/image/upload/v1/bechedaw/avatars/avatar.png"

async function persistImage() {
  return { ok: true as const, image: null }
}

describe("AvatarUploader shared component", () => {
  it("renders the initials fallback and upload action when no avatar exists", () => {
    const html = renderToStaticMarkup(
      React.createElement(AvatarUploader, {
        name: "Rafi Ahmed",
        image: "/avatar-demo.svg",
        persistImage,
      }),
    )
    expect(html).toContain(">RA<")
    expect(html).toContain('role="img"')
    expect(html).toContain("Upload picture")
    expect(html).toContain("JPG, PNG or WebP, up to 2 MB")
    expect(html.includes("<img")).toBe(false)
    expect(html.includes("Save Picture")).toBe(false)
  })

  it("renders the current saved avatar with change and remove actions", () => {
    const html = renderToStaticMarkup(
      React.createElement(AvatarUploader, {
        name: "Rafi Ahmed",
        image: CLOUD_URL,
        persistImage,
      }),
    )
    expect(html).toContain(CLOUD_URL)
    expect(html).toContain("Change picture")
    expect(html).toContain("Remove")
    expect(html.includes(">RA<")).toBe(false)
    expect(html.includes("Upload picture")).toBe(false)
  })

  it("renders legacy local avatar URLs safely", () => {
    const legacy = "http://localhost:5000/api/uploads/avatars/abc.jpg"
    const html = renderToStaticMarkup(
      React.createElement(AvatarUploader, {
        name: "Rafi Ahmed",
        image: legacy,
        persistImage,
      }),
    )
    expect(html).toContain(legacy)
    expect(html).toContain("Change picture")
  })

  it("disables avatar actions when the parent form is busy", () => {
    const html = renderToStaticMarkup(
      React.createElement(AvatarUploader, {
        name: "Rafi Ahmed",
        image: CLOUD_URL,
        persistImage,
        disabled: true,
      }),
    )
    expect(html).toContain('disabled=""')
    expect(html).toContain("Change picture")
  })
})
