"use client"

import * as React from "react"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

/**
 * Shared Active/Inactive pill toggle for admin categories (Burgundy/Peach).
 * `AdminCategoryToggle` is the controlled switch; `AdminCategoryQuickToggle`
 * wraps it with the row-level API call, duplicate-submit protection and
 * success/error feedback.
 */

export interface AdminCategoryToggleProps {
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
  /** Accessible name, e.g. `Toggle active state for <category name>`. */
  label: string
}

export function AdminCategoryToggle({
  checked,
  onChange,
  disabled = false,
  label,
}: AdminCategoryToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-12 shrink-0 items-center rounded-full border-2 transition-colors duration-150",
        checked
          ? "border-peach/60 bg-peach/40"
          : "border-[#E8DCD7] bg-warm-ivory",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-4 rounded-full shadow-sm transition-transform duration-150",
          checked ? "translate-x-6 bg-burgundy" : "translate-x-1 bg-[#B9AFA9]",
        )}
      />
    </button>
  )
}

export interface AdminCategoryQuickToggleProps {
  category: {
    id: string
    name: string
    isActive: boolean
  }
  /** Called with the backend-confirmed isActive value after a successful save. */
  onSuccess: (newActive: boolean) => void
  /** Called with the error message after a failed save; the row is reloaded. */
  onError: (message: string) => void
}

export function AdminCategoryQuickToggle({
  category,
  onSuccess,
  onError,
}: AdminCategoryQuickToggleProps) {
  const [busy, setBusy] = React.useState(false)

  async function toggle() {
    if (busy) return // Prevent duplicate requests while saving
    const target = !category.isActive
    setBusy(true)
    try {
      const res = await fetch(
        `/api/admin/categories/${encodeURIComponent(category.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: target }),
          cache: "no-store",
        },
      )
      const body = (await res.json().catch(() => null)) as {
        success?: boolean
        message?: string
        data?: { isActive?: boolean }
      } | null

      if (!res.ok || !body?.success || typeof body.data?.isActive !== "boolean") {
        // Surface the actual backend error (e.g. validation, session expired).
        throw new Error(
          body?.message ?? `Failed to update the category (status ${res.status}).`,
        )
      }

      // Use the backend-confirmed value, never the optimistic target.
      const confirmed = body.data.isActive
      toast.add({
        title: confirmed ? "Category activated" : "Category deactivated",
        description: `"${category.name}" is now ${confirmed ? "visible" : "hidden"} in the seller form and public browse.`,
        type: "success",
      })
      onSuccess(confirmed)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to toggle the category."
      toast.add({ title: "Toggle failed", description: message, type: "error" })
      onError(message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminCategoryToggle
      checked={category.isActive}
      onChange={() => void toggle()}
      disabled={busy}
      label={`Toggle active state for ${category.name}`}
    />
  )
}
