"use client"

import * as React from "react"
import Image from "next/image"
import {
  BadgeCheck,
  Camera,
  CircleX,
  LoaderCircle,
  Save,
  Trash,
} from "lucide-react"
import {
  AVATAR_ACCEPT,
  ObjectUrlManager,
  createActionLock,
  getAvatarInitials,
  normalizeAvatarImage,
  removeAvatar,
  saveAvatarFile,
  validateAvatarFile,
  type ActionLock,
  type AvatarPersistOutcome,
  type AvatarSaveOutcome,
} from "@/lib/avatar"
import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const secondaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-burgundy/15 bg-white px-3.5 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-50"

const dangerButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-charcoal/60 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy disabled:cursor-not-allowed disabled:opacity-50"

const primaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white shadow-[0_10px_20px_-12px_rgba(112,45,60,0.9)] transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-burgundy/40 disabled:shadow-none"

type BusyStage = "idle" | "uploading" | "persisting" | "removing"

const BUSY_LABELS: Record<Exclude<BusyStage, "idle">, string> = {
  uploading: "Uploading picture…",
  persisting: "Saving profile…",
  removing: "Removing picture…",
}

export interface AvatarUploaderProps {
  /** Display name used for alt text and initials fallback. */
  name: string
  /** Last persisted avatar URL from the profile (or placeholder/empty). */
  image: string | null | undefined
  /** Persists only the image URL (or null to clear) via the role's profile API. */
  persistImage: (image: string | null) => Promise<AvatarPersistOutcome>
  /** Called only after persistence succeeds (e.g. refresh session/server data). */
  onSaved?: (image: string | null) => void | Promise<void>
  /** Lets parent pages include a pending avatar selection in unsaved-changes guards. */
  onDirtyChange?: (dirty: boolean) => void
  /** Disable controls while another form action is in flight. */
  disabled?: boolean
  className?: string
}

/**
 * Shared avatar picker/preview/save/remove control used by Buyer, Seller and
 * Admin Settings. Selecting a file only creates a local preview (object URL);
 * it never uploads automatically. Save performs the full validate → upload →
 * persist sequence and only then updates the displayed saved avatar.
 */
export function AvatarUploader({
  name,
  image,
  persistImage,
  onSaved,
  onDirtyChange,
  disabled = false,
  className,
}: AvatarUploaderProps) {
  const normalizedPropImage = React.useMemo(() => normalizeAvatarImage(image), [image])
  const [savedImage, setSavedImage] = React.useState<string | null>(normalizedPropImage)
  const previousPropRef = React.useRef<string | null>(normalizedPropImage)

  // Keep local saved state in sync when the parent/server profile updates.
  React.useEffect(() => {
    if (previousPropRef.current === normalizedPropImage) return
    previousPropRef.current = normalizedPropImage
    setSavedImage(normalizedPropImage)
  }, [normalizedPropImage])

  const [pendingFile, setPendingFile] = React.useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const [busyStage, setBusyStage] = React.useState<BusyStage>("idle")
  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState<string | null>(null)

  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const urlManagerRef = React.useRef<ObjectUrlManager | null>(null)
  const actionLockRef = React.useRef<ActionLock | null>(null)

  function getUrlManager(): ObjectUrlManager {
    if (!urlManagerRef.current) urlManagerRef.current = new ObjectUrlManager()
    return urlManagerRef.current
  }

  function getActionLock(): ActionLock {
    if (!actionLockRef.current) actionLockRef.current = createActionLock()
    return actionLockRef.current
  }

  // Revoke any temporary object URL when the component unmounts.
  React.useEffect(() => {
    return () => {
      urlManagerRef.current?.revoke()
      urlManagerRef.current = null
    }
  }, [])

  React.useEffect(() => {
    onDirtyChange?.(Boolean(pendingFile))
  }, [pendingFile, onDirtyChange])

  const busy = busyStage !== "idle"
  const controlsDisabled = disabled || busy
  const displaySrc = previewUrl ?? savedImage
  const initials = getAvatarInitials(name || "User")
  const altText = previewUrl
    ? `${name || "User"}'s new profile picture preview`
    : `${name || "User"}'s profile picture`

  function clearPendingSelection() {
    urlManagerRef.current?.revoke()
    setPendingFile(null)
    setPreviewUrl(null)
  }

  function openFilePicker() {
    if (controlsDisabled) return
    fileInputRef.current?.click()
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ""
    if (!file) return

    const validationError = validateAvatarFile(file)
    if (validationError) {
      setError(validationError)
      setSuccess(null)
      return
    }

    try {
      const preview = getUrlManager().set(file)
      setPendingFile(file)
      setPreviewUrl(preview)
      setError(null)
      setSuccess(null)
    } catch {
      setError("We couldn't preview that image. Please choose another file.")
      setSuccess(null)
    }
  }

  function handleDiscardPending() {
    if (busy) return
    clearPendingSelection()
    setError(null)
    setSuccess(null)
  }

  async function handleSave() {
    if (!pendingFile || disabled) return

    const lock = getActionLock()
    const result = await lock.run(async (): Promise<{ outcome: AvatarSaveOutcome }> => {
      setError(null)
      setSuccess(null)
      setBusyStage("uploading")

      let outcome: AvatarSaveOutcome
      try {
        outcome = await saveAvatarFile(pendingFile, {
          persistImage,
          onStage: (stage) =>
            setBusyStage(stage === "uploading" ? "uploading" : "persisting"),
        })
      } catch {
        outcome = {
          ok: false,
          message: "We couldn't save your profile picture. Please try again.",
          stage: "persist",
        }
      }

      if (!outcome.ok) {
        return { outcome }
      }

      // Persistence succeeded: only now update the saved/displayed avatar.
      setSavedImage(outcome.image)
      clearPendingSelection()
      try {
        await onSaved?.(outcome.image)
      } catch {
        // Profile persistence already succeeded; keep the saved avatar.
      }
      return { outcome }
    })

    // A concurrent duplicate click was ignored by the lock.
    if (!result) return

    setBusyStage("idle")
    if (!result.outcome.ok) {
      // Failed save: discard the preview and keep showing the previous avatar.
      clearPendingSelection()
      setError(result.outcome.message)
      return
    }
    setSuccess("Profile picture updated.")
  }

  async function handleRemove() {
    if (!savedImage || disabled) return

    const lock = getActionLock()
    const result = await lock.run(async (): Promise<AvatarPersistOutcome> => {
      setError(null)
      setSuccess(null)
      setBusyStage("removing")

      const outcome = await removeAvatar({ persistImage })
      if (!outcome.ok) {
        // Persistence failed: leave savedImage untouched so the previous avatar stays.
        return outcome
      }

      setSavedImage(outcome.image)
      try {
        await onSaved?.(outcome.image)
      } catch {
        // Profile persistence already succeeded; keep the removed state.
      }
      return outcome
    })

    if (!result) return

    setBusyStage("idle")
    if (!result.ok) {
      setError(result.message)
      return
    }
    setSuccess("Profile picture removed.")
  }

  return (
    <div
      className={cn("flex flex-col gap-4 sm:flex-row sm:items-center", className)}
      aria-busy={busy}
    >
      <div className="relative size-20 shrink-0 overflow-hidden rounded-full border border-burgundy/10 bg-warm-ivory">
        {displaySrc ? (
          previewUrl ? (
            // Local blob previews are not compatible with next/image optimization.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt={altText}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <Image
              src={displaySrc}
              alt={altText}
              fill
              sizes="80px"
              unoptimized
              className="object-cover"
            />
          )
        ) : (
          <span
            role="img"
            aria-label={altText}
            className="flex size-full items-center justify-center bg-peach/25 text-lg font-bold tracking-wide text-burgundy"
          >
            {initials}
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-charcoal/35">
            <LoaderCircle className="size-5 animate-spin text-white" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-charcoal">Profile Picture</p>
        <p className="mt-0.5 text-xs leading-5 text-charcoal/55">
          JPG, PNG or WebP, up to 2 MB. Square crop recommended.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept={AVATAR_ACCEPT}
          className="sr-only"
          aria-label="Choose profile picture"
          disabled={controlsDisabled}
          onChange={handleFileChange}
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {pendingFile ? (
            <>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={controlsDisabled}
                className={cn(primaryButtonClass, focusRing)}
              >
                {busyStage === "uploading" ? (
                  <>
                    <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                    Uploading…
                  </>
                ) : busyStage === "persisting" ? (
                  <>
                    <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="size-3.5" aria-hidden="true" />
                    Save Picture
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDiscardPending}
                disabled={controlsDisabled}
                className={cn(secondaryButtonClass, focusRing)}
              >
                Cancel
              </button>
            </>
          ) : savedImage ? (
            <>
              <button
                type="button"
                onClick={openFilePicker}
                disabled={controlsDisabled}
                className={cn(secondaryButtonClass, focusRing)}
              >
                <Camera className="size-3.5" aria-hidden="true" />
                Change picture
              </button>
              <button
                type="button"
                onClick={() => void handleRemove()}
                disabled={controlsDisabled}
                className={cn(dangerButtonClass, focusRing)}
              >
                {busyStage === "removing" ? (
                  <>
                    <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                    Removing…
                  </>
                ) : (
                  <>
                    <Trash className="size-3.5" aria-hidden="true" />
                    Remove
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={openFilePicker}
              disabled={controlsDisabled}
              className={cn(secondaryButtonClass, focusRing)}
            >
              <Camera className="size-3.5" aria-hidden="true" />
              Upload picture
            </button>
          )}
        </div>

        {busy && (
          <p
            role="status"
            aria-live="polite"
            className="mt-2 text-xs font-medium text-burgundy"
          >
            {BUSY_LABELS[busyStage as Exclude<BusyStage, "idle">]}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-2 flex items-start gap-1.5 text-xs font-medium leading-5 text-burgundy"
          >
            <CircleX className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        {success && !error && !busy && (
          <p
            role="status"
            aria-live="polite"
            className="mt-2 flex items-start gap-1.5 text-xs font-medium leading-5 text-charcoal"
          >
            <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-burgundy" aria-hidden="true" />
            <span>{success}</span>
          </p>
        )}
      </div>
    </div>
  )
}
