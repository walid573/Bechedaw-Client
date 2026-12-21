"use client"

import * as React from "react"
import Image from "next/image"
import { getAvatarInitials, normalizeAvatarImage } from "@/lib/avatar"
import { cn } from "@/lib/utils"

export interface UserAvatarProps {
  /** Stored avatar URL. Placeholders, empty, blob/data and unsafe values are ignored. */
  image?: string | null
  /** Display name used for initials and the accessible fallback label. */
  name?: string | null
  /** Classes for the circular wrapper: size, border, background, responsive sizes. */
  className?: string
  /** Classes for the initials fallback (background, text size/colour). */
  fallbackClassName?: string
  /** Classes for the image itself; defaults to object-cover. */
  imageClassName?: string
  /** next/image sizes hint for the fill layout. */
  sizes?: string
  /** Alt text for the image; also used as the initials fallback label when set. */
  alt?: string
}

/**
 * Pure display-state helper shared by the component and its tests. A valid,
 * not-yet-failed avatar renders as an image; everything else renders initials.
 */
export function getAvatarDisplayState(
  src: string | null,
  name?: string | null,
  failedSrc: string | null = null,
): { kind: "image"; src: string } | { kind: "initials"; initials: string } {
  if (src !== null && src !== failedSrc) return { kind: "image", src }
  return { kind: "initials", initials: getAvatarInitials(name) }
}

/**
 * Display-only avatar shared by the navbar, dashboard shells and public seller
 * surfaces. Editing/uploading stays in AvatarUploader. Missing, placeholder or
 * broken images fall back to the user's initials instead of a placeholder file.
 */
export function UserAvatar({
  image,
  name,
  className,
  fallbackClassName,
  imageClassName,
  sizes = "96px",
  alt = "",
}: UserAvatarProps) {
  const src = React.useMemo(() => normalizeAvatarImage(image), [image])
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)

  // A new avatar URL gets a fresh load attempt even if a previous one failed.
  // Adjusting state during render (rather than in an effect) avoids a stale frame.
  if (failedSrc !== null && failedSrc !== src) {
    setFailedSrc(null)
  }

  const state = getAvatarDisplayState(src, name, failedSrc)
  const fallbackLabel = alt.trim() || `${name || "User"}'s profile picture`

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-full",
        className,
      )}
    >
      {state.kind === "image" ? (
        <Image
          src={state.src}
          alt={alt}
          fill
          sizes={sizes}
          unoptimized
          onError={() => setFailedSrc(state.src)}
          className={cn("object-cover", imageClassName)}
        />
      ) : (
        <span
          role="img"
          aria-label={fallbackLabel}
          className={cn(
            "flex size-full items-center justify-center bg-peach/25 text-sm font-bold tracking-wide text-burgundy",
            fallbackClassName,
          )}
        >
          {state.initials}
        </span>
      )}
    </span>
  )
}
