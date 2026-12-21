import { describe, it, expect } from "bun:test"
import nextConfig from "./next.config"

describe("Legacy /dashboard/seller/profile route", () => {
  it("redirects to /dashboard/seller/settings with a temporary HTTP redirect", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? []
    const legacy = redirects.find((entry) => entry.source === "/dashboard/seller/profile")
    expect(legacy).toEqual({
      source: "/dashboard/seller/profile",
      destination: "/dashboard/seller/settings",
      permanent: false,
    })
  })
})
