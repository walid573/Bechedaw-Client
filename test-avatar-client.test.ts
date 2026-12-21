import { describe, it, expect, mock, beforeEach, afterEach } from "bun:test"
import {
  AVATAR_MAX_BYTES,
  ObjectUrlManager,
  createActionLock,
  getAvatarInitials,
  normalizeAvatarImage,
  persistAdminAvatar,
  persistBuyerAvatar,
  persistSellerAvatar,
  readFileAsDataUrl,
  removeAvatar,
  saveAvatarFile,
  validateAvatarFile,
} from "./src/lib/avatar"
import {
  AVATAR_UPLOAD_PROXY_PATH,
  uploadAvatarImage,
} from "./src/lib/api/avatar"
import {
  fetchMarketplaceProfile,
  refreshAuthenticatedProfile,
  resolveAuthenticatedUser,
  type MarketplaceProfile,
} from "./src/lib/auth-profile"

const realFetch = globalThis.fetch
const REAL_OBJECT_URL = URL.createObjectURL

const CLOUD_URL =
  "https://res.cloudinary.com/test-cloud/image/upload/v1/bechedaw/avatars/avatar.png"
const DATA_URL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"

function makeFile(type: string, size: number, name = "avatar.bin"): File {
  const bytes = new Uint8Array(size)
  bytes[0] = 0x89
  return new File([bytes], name, { type })
}

type TypedMock<Args extends unknown[], T> = ((...args: Args) => T) & {
  mock: { calls: Args[] }
}

function typedMock<Args extends unknown[], T>(
  impl: (...args: Args) => T,
): TypedMock<Args, T> {
  return mock(impl as unknown as (...args: unknown[]) => unknown) as unknown as TypedMock<
    Args,
    T
  >
}

function uploadSuccess(url = CLOUD_URL) {
  return {
    status: 200,
    body: {
      success: true as const,
      message: "Avatar uploaded",
      data: { secure_url: url, public_id: "bechedaw/avatars/avatar" },
    },
  }
}

const buyerProfile = {
  id: "buyer-1",
  name: "Buyer One",
  email: "buyer@example.com",
  image: CLOUD_URL,
  phone: "",
  city: "Dhaka",
  bio: "",
  language: "en" as const,
  currency: "BDT" as const,
  role: "user" as const,
  sellerStatus: "none" as const,
  createdAt: null,
}

const sellerProfile = {
  id: "seller-1",
  name: "Rafi Ahmed",
  email: "seller@example.com",
  phone: "+880 1712-345678",
  city: "Dhaka",
  bio: "Bio",
  location: "Dhaka, BD",
  avatar: CLOUD_URL,
}

describe("avatar client validation and helpers", () => {
  it("accepts JPEG, PNG and WebP files up to 2 MB", () => {
    expect(validateAvatarFile({ type: "image/jpeg", size: 1024 })).toBeNull()
    expect(validateAvatarFile({ type: "image/png", size: 1024 })).toBeNull()
    expect(validateAvatarFile({ type: "image/webp", size: 1024 })).toBeNull()
    expect(validateAvatarFile({ type: "image/jpeg", size: AVATAR_MAX_BYTES })).toBeNull()
  })

  it("rejects invalid image types, empty files and files over 2 MB", () => {
    expect(validateAvatarFile({ type: "image/gif", size: 1024 })).toBe(
      "Profile picture must be a JPG, PNG or WebP image.",
    )
    expect(validateAvatarFile({ type: "image/svg+xml", size: 1024 })).toContain(
      "JPG, PNG or WebP",
    )
    expect(validateAvatarFile({ type: "image/png", size: 0 })).toContain("empty")
    expect(validateAvatarFile({ type: "image/png", size: AVATAR_MAX_BYTES + 1 })).toBe(
      "Profile picture must be 2 MB or smaller.",
    )
  })

  it("normalizes saved avatar values and never treats placeholders/blob/base64 as saved images", () => {
    expect(normalizeAvatarImage(CLOUD_URL)).toBe(CLOUD_URL)
    expect(normalizeAvatarImage("http://localhost:5000/api/uploads/avatars/a.jpg")).toBe(
      "http://localhost:5000/api/uploads/avatars/a.jpg",
    )
    expect(normalizeAvatarImage("/avatar-demo.svg")).toBeNull()
    expect(normalizeAvatarImage("/avatar-demo.svg?v=1")).toBeNull()
    expect(normalizeAvatarImage("blob:http://localhost:3000/abc")).toBeNull()
    expect(normalizeAvatarImage(DATA_URL)).toBeNull()
    expect(normalizeAvatarImage("javascript:alert(1)")).toBeNull()
    expect(normalizeAvatarImage(null)).toBeNull()
    expect(normalizeAvatarImage("   ")).toBeNull()
  })

  it("builds sensible initials fallback", () => {
    expect(getAvatarInitials("Rafi Ahmed")).toBe("RA")
    expect(getAvatarInitials("Buyer")).toBe("BU")
    expect(getAvatarInitials("  ")).toBe("U")
    expect(getAvatarInitials(null)).toBe("U")
  })

  it("reads a file to a base64 data URL", async () => {
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "a.png", {
      type: "image/png",
    })
    const dataUrl = await readFileAsDataUrl(file)
    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true)
  })
})

describe("shared upload proxy client", () => {
  beforeEach(() => {
    ;(globalThis as unknown as { fetch: unknown }).fetch = realFetch
  })

  it("calls POST /api/uploads/avatar with only the image data URL", async () => {
    const mockFetch = mock(async () => ({
      status: 200,
      json: async () => uploadSuccess().body,
    }))
    ;(globalThis as unknown as { fetch: unknown }).fetch = mockFetch as unknown

    const res = await uploadAvatarImage(DATA_URL)

    expect(mockFetch.mock.calls.length).toBe(1)
    const [url, init] = mockFetch.mock.calls[0] as unknown as [
      string,
      RequestInit & { cache?: string },
    ]
    expect(url).toBe(AVATAR_UPLOAD_PROXY_PATH)
    expect(url).toBe("/api/uploads/avatar")
    expect(init.method).toBe("POST")
    expect(init.cache).toBe("no-store")
    expect(JSON.parse(String(init.body))).toEqual({ image: DATA_URL })
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    if (res.body.success) {
      expect(res.body.data.secure_url).toBe(CLOUD_URL)
    }
  })
})

describe("saveAvatarFile orchestration", () => {
  it("validates, uploads, then persists the returned HTTPS URL in order", async () => {
    const events: string[] = []
    const file = makeFile("image/png", 64)
    const uploadImage = typedMock(async (dataUrl: string) => {
      events.push(`upload:${dataUrl === DATA_URL}`)
      return uploadSuccess()
    })
    const persistImage = typedMock(async (image: string | null) => {
      events.push(`persist:${image}`)
      return { ok: true as const, image }
    })

    const result = await saveAvatarFile(file, {
      uploadImage,
      fileToDataUrl: async () => DATA_URL,
      persistImage,
      onStage: (stage) => events.push(`stage:${stage}`),
    })

    expect(result).toEqual({ ok: true, image: CLOUD_URL, secureUrl: CLOUD_URL })
    expect(events).toEqual([
      "stage:uploading",
      "upload:true",
      "stage:persisting",
      `persist:${CLOUD_URL}`,
    ])
  })

  it("does not upload or persist an invalid file type", async () => {
    const uploadImage = typedMock(async () => uploadSuccess())
    const persistImage = typedMock(async () => ({ ok: true as const, image: CLOUD_URL }))
    const result = await saveAvatarFile(makeFile("image/gif", 64), {
      uploadImage,
      fileToDataUrl: async () => DATA_URL,
      persistImage,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.stage).toBe("validation")
    expect(uploadImage.mock.calls.length).toBe(0)
    expect(persistImage.mock.calls.length).toBe(0)
  })

  it("does not persist anything when upload fails", async () => {
    const persistImage = typedMock(async () => ({ ok: true as const, image: CLOUD_URL }))
    const result = await saveAvatarFile(makeFile("image/png", 64), {
      uploadImage: async () => ({
        status: 502,
        body: {
          success: false as const,
          message: "Cloudinary upload failed",
          error: { code: "PROVIDER_ERROR" },
        },
      }),
      fileToDataUrl: async () => DATA_URL,
      persistImage,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.stage).toBe("upload")
      expect(result.message).toBe("Cloudinary upload failed")
    }
    expect(persistImage.mock.calls.length).toBe(0)
  })

  it("reports failure when upload succeeds but profile persistence fails (no saved avatar)", async () => {
    const persistImage = typedMock(async (_image: string | null) => ({
      ok: false as const,
      message: "We couldn't save your profile picture. Please try again.",
    }))
    const result = await saveAvatarFile(makeFile("image/png", 64), {
      uploadImage: async () => uploadSuccess(),
      fileToDataUrl: async () => DATA_URL,
      persistImage,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.stage).toBe("persist")
      expect(result.message).toContain("couldn't save")
      expect("image" in result).toBe(false)
    }
    expect(persistImage.mock.calls.length).toBe(1)
    // Only the Cloudinary HTTPS URL is persisted, never blob/base64 data.
    expect(persistImage.mock.calls[0]?.[0]).toBe(CLOUD_URL)
    expect(String(persistImage.mock.calls[0]?.[0]).startsWith("data:")).toBe(false)
    expect(String(persistImage.mock.calls[0]?.[0]).startsWith("blob:")).toBe(false)
  })

  it("refuses to persist a non-HTTPS/blob/base64 URL returned by upload", async () => {
    for (const badUrl of [
      "blob:http://localhost:3000/abc",
      DATA_URL,
      "http://res.cloudinary.com/test/avatar.png",
    ]) {
      const persistImage = typedMock(async (image: string | null) => ({
        ok: true as const,
        image,
      }))
      const result = await saveAvatarFile(makeFile("image/png", 64), {
        uploadImage: async () => uploadSuccess(badUrl),
        fileToDataUrl: async () => DATA_URL,
        persistImage,
      })
      expect(result.ok).toBe(false)
      expect(persistImage.mock.calls.length).toBe(0)
    }
  })

  it("prevents duplicate concurrent save actions with an action lock", async () => {
    const resolver: { resolve?: (value: string) => void } = {}
    const lock = createActionLock()
    let runs = 0
    const task = () => {
      runs += 1
      return new Promise<string>((resolve) => {
        resolver.resolve = resolve
      })
    }

    const first = lock.run(task)
    expect(lock.isLocked()).toBe(true)
    const duplicate = await lock.run(task)
    expect(duplicate).toBeUndefined()
    expect(runs).toBe(1)

    resolver.resolve?.("done")
    expect(await first).toBe("done")
    expect(lock.isLocked()).toBe(false)
    expect(await lock.run(async () => "again")).toBe("again")
    expect(runs).toBe(1)
  })
})

describe("remove avatar", () => {
  it("persists null without uploading anything", async () => {
    const persistImage = typedMock(async (_image: null) => ({ ok: true as const, image: null }))
    const result = await removeAvatar({ persistImage })
    expect(result).toEqual({ ok: true, image: null })
    expect(persistImage.mock.calls.length).toBe(1)
    expect(persistImage.mock.calls[0]?.[0]).toBeNull()
  })

  it("returns the error and leaves saved state unchanged when persistence fails", async () => {
    const persistImage = typedMock(async (_image: null) => ({
      ok: false as const,
      message: "Remove failed",
    }))
    const result = await removeAvatar({ persistImage })
    expect(result).toEqual({ ok: false, message: "Remove failed" })
  })
})

describe("role persistence adapters", () => {
  let mockFetch: any

  beforeEach(() => {
    mockFetch = mock()
    ;(globalThis as unknown as { fetch: unknown }).fetch = mockFetch as unknown
  })

  afterEach(() => {
    ;(globalThis as unknown as { fetch: unknown }).fetch = realFetch
  })

  it("buyer persists through existing PATCH /api/me with only { image }", async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        message: "Profile updated successfully",
        data: { user: buyerProfile },
      }),
    })
    const result = await persistBuyerAvatar(CLOUD_URL)
    expect(result).toEqual({ ok: true, image: CLOUD_URL })
    const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe("/api/me")
    expect(init.method).toBe("PATCH")
    expect(JSON.parse(String(init.body))).toEqual({ image: CLOUD_URL })
  })

  it("admin uses the same /api/me persistence adapter", async () => {
    const adminProfile = { ...buyerProfile, id: "admin-1", role: "admin" as const }
    mockFetch.mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        message: "Profile updated successfully",
        data: { user: adminProfile },
      }),
    })
    const result = await persistAdminAvatar(CLOUD_URL)
    expect(result).toEqual({ ok: true, image: CLOUD_URL })
    const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe("/api/me")
    expect(JSON.parse(String(init.body))).toEqual({ image: CLOUD_URL })
  })

  it("seller persists through existing PATCH /api/seller/profile with only { image }", async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        message: "Seller profile updated",
        data: { profile: sellerProfile },
      }),
    })
    const result = await persistSellerAvatar(CLOUD_URL)
    expect(result).toEqual({ ok: true, image: CLOUD_URL })
    const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe("/api/seller/profile")
    expect(init.method).toBe("PATCH")
    expect(JSON.parse(String(init.body))).toEqual({ image: CLOUD_URL })
  })

  it("buyer/admin clearing sends image: null and updates only after success", async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        message: "Profile updated successfully",
        data: { user: { ...buyerProfile, image: null } },
      }),
    })
    const buyer = await persistBuyerAvatar(null)
    const admin = await persistAdminAvatar(null)
    expect(buyer).toEqual({ ok: true, image: null })
    expect(admin).toEqual({ ok: true, image: null })
    for (const call of mockFetch.mock.calls) {
      const [, init] = call as unknown as [string, RequestInit]
      expect(JSON.parse(String(init.body))).toEqual({ image: null })
    }
  })

  it("seller clearing sends image: '' and normalizes placeholder to null", async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        message: "Seller profile updated",
        data: { profile: { ...sellerProfile, avatar: "/avatar-demo.svg" } },
      }),
    })
    const result = await persistSellerAvatar(null)
    expect(result).toEqual({ ok: true, image: null })
    const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe("/api/seller/profile")
    expect(JSON.parse(String(init.body))).toEqual({ image: "" })
  })

  it("profile persistence failure returns ok:false with backend message", async () => {
    for (const persist of [persistBuyerAvatar, persistAdminAvatar, persistSellerAvatar]) {
      mockFetch.mockResolvedValue({
        status: 500,
        json: async () => ({
          success: false,
          message: "Database write failed",
          error: { code: "INTERNAL_ERROR" },
        }),
      })
      const result = await persist(CLOUD_URL)
      expect(result).toEqual({ ok: false, message: "Database write failed" })
    }
  })

  it("never persists blob: or data: URLs through any adapter", async () => {
    const buyer = await persistBuyerAvatar("blob:http://localhost:3000/abc")
    const admin = await persistAdminAvatar(DATA_URL)
    const seller = await persistSellerAvatar("blob:http://localhost:3000/abc")
    expect(buyer.ok).toBe(false)
    expect(admin.ok).toBe(false)
    expect(seller.ok).toBe(false)
    expect(mockFetch.mock.calls.length).toBe(0)
  })
})

describe("full buyer/seller/admin upload + persistence flows", () => {
  let mockFetch: any

  beforeEach(() => {
    mockFetch = mock()
    ;(globalThis as unknown as { fetch: unknown }).fetch = mockFetch as unknown
  })

  afterEach(() => {
    ;(globalThis as unknown as { fetch: unknown }).fetch = realFetch
  })

  function file() {
    return makeFile("image/png", 64)
  }

  it("buyer: uploads via /api/uploads/avatar then persists via /api/me", async () => {
    const calls: string[] = []
    mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? "GET"} ${url}`)
      if (url === "/api/uploads/avatar") {
        return { status: 200, json: async () => uploadSuccess().body }
      }
      if (url === "/api/me") {
        const body = JSON.parse(String(init?.body))
        return {
          status: 200,
          json: async () => ({
            success: true,
            message: "Profile updated successfully",
            data: { user: { ...buyerProfile, image: body.image } },
          }),
        }
      }
      throw new Error(`unexpected url ${url}`)
    })

    const result = await saveAvatarFile(file(), {
      fileToDataUrl: async () => DATA_URL,
      persistImage: persistBuyerAvatar,
    })
    expect(result).toEqual({ ok: true, image: CLOUD_URL, secureUrl: CLOUD_URL })
    expect(calls).toEqual(["POST /api/uploads/avatar", "PATCH /api/me"])
    const persistBody = JSON.parse(String((mockFetch.mock.calls[1] as unknown as [string, RequestInit])[1].body))
    expect(persistBody).toEqual({ image: CLOUD_URL })
  })

  it("admin: uploads via /api/uploads/avatar then persists via /api/me", async () => {
    const calls: string[] = []
    mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? "GET"} ${url}`)
      if (url === "/api/uploads/avatar") {
        return { status: 200, json: async () => uploadSuccess().body }
      }
      if (url === "/api/me") {
        const body = JSON.parse(String(init?.body))
        return {
          status: 200,
          json: async () => ({
            success: true,
            message: "Profile updated successfully",
            data: { user: { ...buyerProfile, id: "admin-1", role: "admin", image: body.image } },
          }),
        }
      }
      throw new Error(`unexpected url ${url}`)
    })

    const result = await saveAvatarFile(file(), {
      fileToDataUrl: async () => DATA_URL,
      persistImage: persistAdminAvatar,
    })
    expect(result).toEqual({ ok: true, image: CLOUD_URL, secureUrl: CLOUD_URL })
    expect(calls).toEqual(["POST /api/uploads/avatar", "PATCH /api/me"])
  })

  it("seller: uploads via /api/uploads/avatar then persists via /api/seller/profile", async () => {
    const calls: string[] = []
    mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? "GET"} ${url}`)
      if (url === "/api/uploads/avatar") {
        return { status: 200, json: async () => uploadSuccess().body }
      }
      if (url === "/api/seller/profile") {
        const body = JSON.parse(String(init?.body))
        return {
          status: 200,
          json: async () => ({
            success: true,
            message: "Seller profile updated",
            data: { profile: { ...sellerProfile, avatar: body.image || "/avatar-demo.svg" } },
          }),
        }
      }
      throw new Error(`unexpected url ${url}`)
    })

    const result = await saveAvatarFile(file(), {
      fileToDataUrl: async () => DATA_URL,
      persistImage: persistSellerAvatar,
    })
    expect(result).toEqual({ ok: true, image: CLOUD_URL, secureUrl: CLOUD_URL })
    expect(calls).toEqual(["POST /api/uploads/avatar", "PATCH /api/seller/profile"])
    const persistBody = JSON.parse(String((mockFetch.mock.calls[1] as unknown as [string, RequestInit])[1].body))
    expect(persistBody).toEqual({ image: CLOUD_URL })
  })

  it("remove flows persist null/empty and never call upload", async () => {
    const calls: string[] = []
    mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? "GET"} ${url}`)
      const body = JSON.parse(String(init?.body))
      if (url === "/api/me") {
        return {
          status: 200,
          json: async () => ({
            success: true,
            message: "Profile updated successfully",
            data: { user: { ...buyerProfile, image: body.image } },
          }),
        }
      }
      if (url === "/api/seller/profile") {
        return {
          status: 200,
          json: async () => ({
            success: true,
            message: "Seller profile updated",
            data: { profile: { ...sellerProfile, avatar: body.image ? body.image : "/avatar-demo.svg" } },
          }),
        }
      }
      throw new Error(`unexpected url ${url}`)
    })

    const buyer = await removeAvatar({ persistImage: persistBuyerAvatar })
    const admin = await removeAvatar({ persistImage: persistAdminAvatar })
    const seller = await removeAvatar({ persistImage: persistSellerAvatar })

    expect(buyer).toEqual({ ok: true, image: null })
    expect(admin).toEqual({ ok: true, image: null })
    expect(seller).toEqual({ ok: true, image: null })
    expect(calls).toEqual(["PATCH /api/me", "PATCH /api/me", "PATCH /api/seller/profile"])
    expect(calls.includes("POST /api/uploads/avatar")).toBe(false)
    const sellerBody = JSON.parse(String((mockFetch.mock.calls[2] as unknown as [string, RequestInit])[1].body))
    expect(sellerBody).toEqual({ image: "" })
  })
})

describe("object URL cleanup", () => {
  it("revokes the previous URL on replacement and on explicit cleanup; repeated revoke is safe", () => {
    let counter = 0
    const created: string[] = []
    const revoked: string[] = []
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = (() => {
      const url = `blob:test-${++counter}`
      created.push(url)
      return url
    }) as typeof URL.createObjectURL
    URL.revokeObjectURL = ((url: string) => {
      revoked.push(url)
    }) as typeof URL.revokeObjectURL

    try {
      const manager = new ObjectUrlManager()
      const first = manager.set(new Blob(["first"]))
      expect(first).toBe("blob:test-1")
      expect(manager.current).toBe("blob:test-1")

      // Replacing the preview revokes the previous object URL.
      const second = manager.set(new Blob(["second"]))
      expect(second).toBe("blob:test-2")
      expect(revoked).toEqual(["blob:test-1"])

      // Removal / unmount cleanup revokes the active URL.
      manager.revoke()
      expect(revoked).toEqual(["blob:test-1", "blob:test-2"])
      expect(manager.current).toBeNull()

      // Repeated cleanup must not revoke twice.
      manager.revoke()
      expect(revoked).toEqual(["blob:test-1", "blob:test-2"])
      expect(created).toEqual(["blob:test-1", "blob:test-2"])
    } finally {
      URL.createObjectURL = originalCreate ?? REAL_OBJECT_URL
      URL.revokeObjectURL = originalRevoke
    }
  })
})

describe("AuthProvider / session refresh helpers", () => {
  let mockFetch: any

  beforeEach(() => {
    mockFetch = mock()
    ;(globalThis as unknown as { fetch: unknown }).fetch = mockFetch as unknown
  })

  afterEach(() => {
    ;(globalThis as unknown as { fetch: unknown }).fetch = realFetch
  })

  const profile: MarketplaceProfile = {
    id: "buyer-1",
    name: "Buyer One",
    email: "buyer@example.com",
    image: CLOUD_URL,
    role: "user",
    sellerStatus: "none",
  }

  it("fetches /api/me with no-store for the authoritative profile", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { user: profile } }),
    })
    const result = await fetchMarketplaceProfile()
    expect(result).toEqual({ ok: true, status: 200, profile })
    const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit & { cache?: string }]
    expect(url).toBe("/api/me")
    expect(init.method).toBe("GET")
    expect(init.cache).toBe("no-store")
  })

  it("refreshes marketplace profile and BetterAuth session together via refetchSession", async () => {
    const refetchSession = typedMock(async () => ({ data: { user: { image: CLOUD_URL } } }))
    const result = await refreshAuthenticatedProfile({
      sessionUserId: "auth-1",
      fetchProfile: async () => ({ ok: true, status: 200, profile }),
      refetchSession,
    })
    expect(result).toEqual(profile)
    expect(refetchSession.mock.calls.length).toBe(1)
  })

  it("does not fetch when no session user exists", async () => {
    const refetchSession = typedMock(async () => null)
    const fetchProfile = typedMock(async () => ({ ok: true, status: 200, profile }))
    const result = await refreshAuthenticatedProfile({
      sessionUserId: null,
      fetchProfile,
      refetchSession,
    })
    expect(result).toBeNull()
    expect(fetchProfile.mock.calls.length).toBe(0)
    expect(refetchSession.mock.calls.length).toBe(0)
  })

  it("still returns the marketplace profile if session refetch fails, and returns null on profile failure", async () => {
    const withProfile = await refreshAuthenticatedProfile({
      sessionUserId: "auth-1",
      fetchProfile: async () => ({ ok: true, status: 200, profile }),
      refetchSession: async () => {
        throw new Error("session refetch failed")
      },
    })
    expect(withProfile).toEqual(profile)

    const failedProfile = await refreshAuthenticatedProfile({
      sessionUserId: "auth-1",
      fetchProfile: async () => ({ ok: false, status: 500, profile: null }),
      refetchSession: async () => null,
    })
    expect(failedProfile).toBeNull()
  })

  it("resolves user avatar from marketplace profile and ignores stale session image", () => {
    const sessionUser = {
      id: "auth-1",
      name: "Session Name",
      email: "session@example.com",
      image: "https://res.cloudinary.com/test-cloud/image/upload/v1/bechedaw/avatars/stale.png",
      emailVerified: true,
    }

    const withNewAvatar = resolveAuthenticatedUser(sessionUser, { ...profile, image: CLOUD_URL })
    expect(withNewAvatar?.image).toBe(CLOUD_URL)
    expect(withNewAvatar?.role).toBe("user")

    const cleared = resolveAuthenticatedUser(sessionUser, { ...profile, image: null })
    expect(cleared?.image).toBe("/avatar-demo.svg")

    expect(resolveAuthenticatedUser(null, profile)).toBeNull()
    expect(resolveAuthenticatedUser(sessionUser, null)).toBeNull()
  })
})
