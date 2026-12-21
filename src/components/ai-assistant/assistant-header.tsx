"use client"

import * as React from "react"
import { Sparkles, X } from "lucide-react"

interface AssistantHeaderProps {
  onClose: () => void
}

export function AssistantHeader({ onClose }: AssistantHeaderProps) {
  return (
    <div className="px-4 py-3 border-b border-burgundy/10 flex items-center justify-between bg-white">
      <div className="flex items-center gap-3">
        <div className="size-8 rounded-full bg-burgundy/10 flex items-center justify-center shrink-0">
          <Sparkles className="text-burgundy size-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-charcoal leading-tight text-sm">
            Bechedaw Assistant
          </h3>
          <p className="text-[11px] text-charcoal/50 leading-tight truncate">
            Let&apos;s find something you&apos;ll love.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close Bechedaw Assistant"
        className="p-1.5 rounded-md text-charcoal/50 hover:bg-burgundy/5 hover:text-burgundy transition-colors"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
