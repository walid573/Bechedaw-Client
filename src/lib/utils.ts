export { cn } from "cn"

/**
 * Accepts only safe image sources: root-relative paths (not protocol-relative)
 * or absolute HTTPS URLs (e.g. Cloudinary). Rejects javascript:, data:, blob:,
 * http:, and malformed values.
 */
export function isSafeImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false
  const trimmed = value.trim()
  if (trimmed.length === 0) return false
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//")
  try {
    return new URL(trimmed).protocol === "https:"
  } catch {
    return false
  }
}

/**
 * Avatar URLs may be stored as root-relative paths or http(s) URLs (Cloudinary
 * or the backend's own upload host). Rejects other schemes and malformed values.
 */
export function isSafeAvatarUrl(value: unknown): value is string {
  if (typeof value !== "string") return false
  const trimmed = value.trim()
  if (trimmed.length === 0) return false
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//")
  try {
    const protocol = new URL(trimmed).protocol
    return protocol === "https:" || protocol === "http:"
  } catch {
    return false
  }
}

/** Resolves a safe avatar URL, falling back to the bundled placeholder. */
export function resolveAvatarUrl(value: unknown): string {
  return isSafeAvatarUrl(value) ? value.trim() : "/avatar-demo.svg"
}
