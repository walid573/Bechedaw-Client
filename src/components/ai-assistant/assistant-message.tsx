"use client"

import * as React from "react"
import { Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import type { RecommendedListing } from "@/lib/api/ai"
import { AssistantProductCard } from "@/components/ai-assistant/assistant-product-card"

export interface ChatMessage {
  role: "user" | "assistant"
  content: string
  listings?: RecommendedListing[]
}

interface AssistantMessageProps {
  message: ChatMessage
}

export function AssistantMessage({ message }: AssistantMessageProps) {
  const isUser = message.role === "user"
  const hasListings = (message.listings?.length ?? 0) > 0

  return (
    <div className={cn("flex gap-2", isUser && "justify-end")}>
      {!isUser && (
        <div className="mt-0.5 size-6 shrink-0">
          <div className="size-6 rounded-full bg-burgundy/10 flex items-center justify-center">
            <Sparkles className="text-burgundy size-3" aria-hidden="true" />
          </div>
        </div>
      )}

      <div
        className={cn(
          "max-w-[85%] break-words rounded-xl px-3 py-2.5 text-sm leading-relaxed shadow-sm",
          isUser
            ? "rounded-tr-sm bg-burgundy text-white"
            : "rounded-tl-sm border border-burgundy/10 bg-white text-charcoal",
        )}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>

        {hasListings && (
          <div className="mt-3 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-charcoal/50">
              Recommended listings
            </p>
            {message.listings!.map((listing) => (
              <AssistantProductCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>

      {isUser && (
        <div className="mt-0.5 size-6 shrink-0">
          <div className="size-6 rounded-full bg-burgundy flex items-center justify-center">
            <span className="text-[10px] font-medium text-white">B</span>
          </div>
        </div>
      )}
    </div>
  )
}
