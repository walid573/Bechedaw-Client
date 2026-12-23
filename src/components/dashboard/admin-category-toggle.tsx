"use client"

import * as React from "react"
import { Eye, EyeOff, RefreshCw } from "lucide-react"
import { toast } from "@/components/ui/toast"
import { quickToggleCategory } from "@/lib/api/admin-category-quick-toggle"
import { cn } from "@/lib/utils"

interface AdminCategoryToggleProps {
  category: {
    id: string
    name: string
    isActive: boolean
  }
  onToggle: (categoryId: string, newActive: boolean) => void
  onError: (message: string) => void
  disabled?: boolean
}

export function AdminCategoryToggle({ category, onToggle, onError, disabled }: AdminCategoryToggleProps) {
  const [toggling, setToggling] = React.useState(false)

  const handleToggle = async () => {
    if (toggling || disabled) return
    setToggling(true)
    try {
      const targetActive = !category.isActive
      const result = await quickToggleCategory(category.id, targetActive)
      if (result.success) {
        onToggle(category.id, targetActive)
        toast.add({
          title: targetActive ? "Category activated" : "Category deactivated",
          description: `"${category.name}" is now ${targetActive ? "visible" : "hidden"} in the seller form and public browse.`,
          type: "success",
        })
      } else {
        throw new Error(result.message)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to toggle category."
      onError(message)
      toast.add({ title: "Toggle failed", description: message, type: "error" })
    } finally {
      setToggling(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={`${category.isActive ? "Deactivate" : "Activate"} ${category.name}`}
      disabled={disabled || toggling}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E8DCD7] bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory hover:text-burgundy",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2",
        toggling && "opacity-50 cursor-not-allowed"
      )}
    >
      {toggling ? (
        <div className="flex items-center gap-1.5">
          <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
          <span>Processing</span>
        </div>
      ) : (
        <>
          <Eye className="size-3.5" aria-hidden="true" />
          <span>{category.isActive ? "Deactivate" : "Activate"}</span>
        </>
      )}
    </button>
  )
}