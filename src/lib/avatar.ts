import type { ApiResponse } from "@/lib/api/types"
import { isSafeAvatarUrl } from "@/lib/utils"
import {
  uploadAvatarImage,
  type AvatarUploadResponse,
} from "@/lib/api/avatar"
import { updateBuyerProfile } from "@/lib/api/buyer"
import { updateSellerProfile } from "@/lib/api/seller"

export const AVATAR_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024
export const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp"
export const AVATAR_PLACEHOLDER = "/avatar-demo.svg"

export type AvatarPersistOutcome =
  | { ok: true; image: string | null }
  | { ok: false; message: string }

export type AvatarSaveOutcome =
  | { ok: true; image: string | null; secureUrl?: string }
  | {
      ok: false
      message: string
      stage: "validation" | "read" | "upload" | "persist"
    }

export type AvatarUploadStage = "uploading" | "persisting"

/**
 * Normalizes a stored/profile avatar value for display and state:
 * placeholders, empty strings, unsafe schemes and blob/base64 URLs become null.
 */
export function normalizeAvatarImage(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  if (trimmed.length === 0) return null
  if (trimmed.startsWith(AVATAR_PLACEHOLDER)) return null
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) return null
  return isSafeAvatarUrl(trimmed) ? trimmed : null
}

/** Sensible initials fallback when no avatar image is available. */
export function getAvatarInitials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "U"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

/** Client-side pre-upload validation matching the backend limits. */
export function validateAvatarFile(file: Pick<File, "type" | "size">): string | null {
  if (!(AVATAR_ALLOWED_TYPES as readonly string[]).includes(file.type)) {
    return "Profile picture must be a JPG, PNG or WebP image."
  }
  if (file.size <= 0) {
    return "The selected image is empty. Please choose another file."
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return "Profile picture must be 2 MB or smaller."
  }
  return null
}

/**
 * Reads a browser File as a base64 data URL using FileReader. Falls back to
 * arrayBuffer + btoa for environments without FileReader (e.g. unit tests).
 */
export async function readFileAsDataUrl(file: File): Promise<string> {
  if (typeof FileReader !== "undefined") {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === "string") resolve(reader.result)
        else reject(new Error("Could not read image file"))
      }
      reader.onerror = () => reject(reader.error ?? new Error("Could not read image file"))
      reader.readAsDataURL(file)
    })
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ""
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return `data:${file.type};base64,${btoa(binary)}`
}

/**
 * Tracks a single temporary object URL: creating a new preview revokes the
 * previous one, and callers revoke on discard/removal/unmount.
 */
export class ObjectUrlManager {
  private currentUrl: string | null = null

  get current(): string | null {
    return this.currentUrl
  }

  set(blob: Blob): string {
    this.revoke()
    const url = URL.createObjectURL(blob)
    this.currentUrl = url
    return url
  }

  revoke(): void {
    if (!this.currentUrl) return
    URL.revokeObjectURL(this.currentUrl)
    this.currentUrl = null
  }
}

export interface ActionLock {
  isLocked(): boolean
  run<T>(task: () => Promise<T>): Promise<T | undefined>
}

/** Prevents duplicate concurrent avatar submissions (double-click guard). */
export function createActionLock(): ActionLock {
  let locked = false
  return {
    isLocked: () => locked,
    async run<T>(task: () => Promise<T>): Promise<T | undefined> {
      if (locked) return undefined
      locked = true
      try {
        return await task()
      } finally {
        locked = false
      }
    },
  }
}

function isPersistableImageUrl(url: string): boolean {
  return url.startsWith("https://") && !url.startsWith("blob:") && !url.startsWith("data:")
}

export interface SaveAvatarOptions {
  persistImage: (image: string | null) => Promise<AvatarPersistOutcome>
  uploadImage?: (dataUrl: string) => Promise<{ status: number; body: AvatarUploadResponse }>
  fileToDataUrl?: (file: File) => Promise<string>
  onStage?: (stage: AvatarUploadStage) => void
}

/**
 * Full avatar save sequence:
 * validate → read as data URL → upload to Cloudinary (via proxy) → persist the
 * returned HTTPS secure_url through the profile API. The caller updates the
 * displayed saved avatar only when this returns ok: true.
 */
export async function saveAvatarFile(
  file: File,
  options: SaveAvatarOptions,
): Promise<AvatarSaveOutcome> {
  const validationError = validateAvatarFile(file)
  if (validationError) {
    return { ok: false, message: validationError, stage: "validation" }
  }

  let dataUrl: string
  try {
    dataUrl = await (options.fileToDataUrl ?? readFileAsDataUrl)(file)
  } catch {
    return {
      ok: false,
      message: "We couldn't read that image. Please choose another file.",
      stage: "read",
    }
  }

  if (!/^data:image\/(jpeg|png|webp);base64,/.test(dataUrl)) {
    return {
      ok: false,
      message: "That file doesn't look like a valid image. Choose a JPG, PNG or WebP.",
      stage: "read",
    }
  }

  options.onStage?.("uploading")
  let upload: { status: number; body: AvatarUploadResponse }
  try {
    upload = await (options.uploadImage ?? uploadAvatarImage)(dataUrl)
  } catch {
    return {
      ok: false,
      message: "We couldn't reach the upload server. Check your connection and try again.",
      stage: "upload",
    }
  }

  const uploadData = upload.body.success ? upload.body.data : null
  const secureUrl = uploadData?.secure_url
  if (
    upload.status !== 200 ||
    !upload.body.success ||
    typeof secureUrl !== "string" ||
    !isPersistableImageUrl(secureUrl)
  ) {
    const message =
      !upload.body.success && upload.body.message
        ? upload.body.message
        : "We couldn't upload your profile picture. Please try again."
    return { ok: false, message, stage: "upload" }
  }

  options.onStage?.("persisting")
  let persisted: AvatarPersistOutcome
  try {
    persisted = await options.persistImage(secureUrl)
  } catch {
    return {
      ok: false,
      message: "We couldn't save your profile picture. Please try again.",
      stage: "persist",
    }
  }

  if (!persisted.ok) {
    return {
      ok: false,
      message: persisted.message || "We couldn't save your profile picture. Please try again.",
      stage: "persist",
    }
  }

  return { ok: true, image: persisted.image ?? secureUrl, secureUrl }
}

/** Removes the avatar by persisting `null` (never deleting Cloudinary assets). */
export async function removeAvatar(options: {
  persistImage: (image: null) => Promise<AvatarPersistOutcome>
}): Promise<AvatarPersistOutcome> {
  try {
    const persisted = await options.persistImage(null)
    if (!persisted.ok) return persisted
    return { ok: true, image: persisted.image ?? null }
  } catch {
    return {
      ok: false,
      message: "We couldn't remove your profile picture. Please try again.",
    }
  }
}

function avatarErrorMessage(
  body: ApiResponse<unknown>,
  fallback: string,
): string {
  return !body.success && body.message ? body.message : fallback
}

/**
 * Persists buyer/admin avatar changes through the existing `/api/me` proxy
 * (`PATCH /api/v1/me`). Sends only the image URL or null; never a user ID.
 */
export async function persistMarketplaceAvatar(
  image: string | null,
): Promise<AvatarPersistOutcome> {
  if (image !== null && !isPersistableImageUrl(image)) {
    return { ok: false, message: "Invalid profile picture URL." }
  }
  try {
    const res = await updateBuyerProfile({ image })
    if (!res.body.success || !res.body.data?.user) {
      return {
        ok: false,
        message: avatarErrorMessage(
          res.body,
          "We couldn't save your profile picture. Please try again.",
        ),
      }
    }
    return { ok: true, image: normalizeAvatarImage(res.body.data.user.image) }
  } catch {
    return {
      ok: false,
      message: "We couldn't reach the server. Check your connection and try again.",
    }
  }
}

export const persistBuyerAvatar = persistMarketplaceAvatar

/** Admin uses the same marketplace profile endpoint as buyers. */
export const persistAdminAvatar = persistMarketplaceAvatar

/**
 * Persists seller avatar changes through the existing `/api/seller/profile`
 * proxy (`PATCH /api/v1/sellers/me/profile`). Clearing maps `null` → `""`
 * because that endpoint accepts an empty string to reset the avatar.
 */
export async function persistSellerAvatar(
  image: string | null,
): Promise<AvatarPersistOutcome> {
  if (image !== null && !isPersistableImageUrl(image)) {
    return { ok: false, message: "Invalid profile picture URL." }
  }
  try {
    const res = await updateSellerProfile({ image: image ?? "" })
    if (!res.body.success || !res.body.data?.profile) {
      return {
        ok: false,
        message: avatarErrorMessage(
          res.body,
          "We couldn't save your profile picture. Please try again.",
        ),
      }
    }
    return { ok: true, image: normalizeAvatarImage(res.body.data.profile.avatar) }
  } catch {
    return {
      ok: false,
      message: "We couldn't reach the server. Check your connection and try again.",
    }
  }
}
