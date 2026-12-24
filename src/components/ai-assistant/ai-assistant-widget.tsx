"use client"

import * as React from "react"
import { Sparkles, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { askAssistant } from "@/lib/api/ai"
import type { ConversationMessage, RecommendedListing } from "@/lib/api/ai"
import { AssistantMarkdown } from "./assistant-markdown"
import { formatConditionLabel } from "@/lib/conditions"

const BURGUNDY = "#702D3C"
const BURGUNDY_LIGHT = "bg-burgundy/10"

/** Matches the server's Zod cap on `conversation` (see `assistantRequestSchema`). */
const MAX_CONVERSATION_MESSAGES = 10
const BURGUNDY_TEXT = "text-burgundy"
const CHARCOAL = "#292326"
const CHARCOAL_MUTED = "text-charcoal/50"
const WARM_IVORY = "#FFF4EF"
const WHITE = "#FFFFFF"
const BORDER = "border-burgundy/10"

interface Message {
  role: "user" | "assistant"
  content: string
  listings?: RecommendedListing[]
}

interface PendingRequest {
  message: string
  conversation: ConversationMessage[]
}

const SUGGESTED_PROMPTS = [
  "Find a phone under ৳30,000.",
  "Show me laptops for university.",
  "Find affordable study furniture.",
  "Find affordable headphones.",
]

export default function AiAssistantWidget() {
  const [isOpen, setIsOpen] = React.useState(false)
  const [messages, setMessages] = React.useState<Message[]>([])
  const [input, setInput] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [pendingRequest, setPendingRequest] = React.useState<PendingRequest | null>(null)
  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const sendingRef = React.useRef(false)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  React.useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Tracks narrow viewports so the panel adapts (input font size, placeholder
  // length) without touching the desktop layout.
  const [isCompact, setIsCompact] = React.useState(false)

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)")
    const update = () => setIsCompact(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  // iOS Safari keeps 100dvh at the full layout-viewport height when the
  // keyboard opens, so a bottom-fixed panel would end up behind it. Track the
  // visual viewport and lift the panel above the keyboard instead.
  const [keyboardHeight, setKeyboardHeight] = React.useState(0)

  React.useEffect(() => {
    const visualViewport = window.visualViewport
    if (!visualViewport) return
    const update = () => {
      const keyboard =
        window.innerHeight - visualViewport.height - visualViewport.offsetTop
      // Threshold ignores small changes from toolbar show/hide.
      setKeyboardHeight(keyboard > 150 ? Math.round(keyboard) : 0)
    }
    update()
    visualViewport.addEventListener("resize", update)
    visualViewport.addEventListener("scroll", update)
    return () => {
      visualViewport.removeEventListener("resize", update)
      visualViewport.removeEventListener("scroll", update)
    }
  }, [])

  const runRequest = async (request: PendingRequest) => {
    if (sendingRef.current) return

    // Close the double-submit gap before React commits the loading state.
    sendingRef.current = true
    setLoading(true)
    setError(null)

    try {
      const response = await askAssistant(request)
      if (response.success) {
        // The draft was already cleared on submit. Never touch the input here,
        // so a newer draft the user typed while waiting is preserved.
        setPendingRequest((current) => (current === request ? null : current))
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: response.data.answer,
            listings: response.data.recommendedListings,
          },
        ])
      } else {
        throw new Error(
          response.error?.details?.retryAfterSeconds
            ? `Rate limited. Retry after ${response.error.details.retryAfterSeconds}s.`
            : response.message || "Failed to get response.",
        )
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong."
      setError(message)
      // The submitted text is still in the chat history and retryable via
      // "Try again"; also hand it back to the input so it can be edited and
      // resent. Only restore into an empty input, so a newer draft the user
      // typed while waiting is never clobbered.
      setInput((current) =>
        current.trim().length === 0 ? request.message : current,
      )
    } finally {
      sendingRef.current = false
      setLoading(false)
    }
  }

  const handleSend = async (prompt?: string) => {
    const text = (prompt ?? input).trim()
    if (!text || loading || sendingRef.current) return

    const request: PendingRequest = {
      message: text,
      conversation: messages
        .slice(-MAX_CONVERSATION_MESSAGES)
        .map((m) => ({
          role: m.role,
          text: m.content,
        })),
    }

    // Append the user's message once, then clear the input immediately — the
    // submitted text must not linger while the assistant is generating.
    // Retries reuse this pending request instead of adding a duplicate bubble.
    setMessages((prev) => [...prev, { role: "user", content: text }])
    // Only clear when the text came from the input: suggestion buttons send
    // their own prompt and must not erase an unrelated draft.
    if (prompt === undefined) setInput("")
    setPendingRequest(request)
    await runRequest(request)
  }

  const handleRetry = () => {
    if (sendingRef.current || !pendingRequest) return
    void runRequest(pendingRequest)
  }

  const toggleOpen = () => setIsOpen((prev) => !prev)

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 max-md:bottom-[calc(12px+env(safe-area-inset-bottom))] max-md:right-3"
      style={
        keyboardHeight > 0 && isCompact
          ? { bottom: `calc(12px + env(safe-area-inset-bottom) + ${keyboardHeight}px)` }
          : undefined
      }
    >
      {/* Closed state launcher */}
      {!isOpen && (
        <button
          onClick={toggleOpen}
          aria-label="Open Bechedaw Assistant"
          className={cn(
            "relative group flex items-center gap-2 rounded-full bg-burgundy text-white px-4 py-2.5 text-sm font-medium shadow-lg transition-all hover:scale-105",
          )}
        >
          <span className="relative z-10">Bechedaw Assistant</span>
          <div className="absolute -inset-0.5 rounded-full bg-burgundy opacity-30 group-hover:opacity-50 transition-opacity" />
          <Sparkles className="size-4 relative z-10" />
        </button>
      )}

      {/* Open state panel */}
      {isOpen && (
        <div className="flex flex-col">
          <div
            className={cn(
              "flex h-[560px] max-h-[calc(100dvh-100px)] w-[390px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-2xl border border-burgundy/20 bg-white shadow-xl animate-slide-up",
              "max-md:h-[min(560px,calc(100dvh-100px))] max-md:w-[calc(100vw-24px)] max-md:max-w-none",
            )}
            style={
              keyboardHeight > 0
                ? { maxHeight: `calc(100dvh - ${keyboardHeight + 24}px)` }
                : undefined
            }
          >
            {/* Header */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-burgundy/10 bg-white px-4">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-full bg-burgundy/10 flex items-center justify-center">
                  <Sparkles className="text-burgundy size-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-charcoal leading-tight">Bechedaw Assistant</h3>
                  <p className="text-[11px] text-charcoal/50 leading-tight">
                    Let&apos;s find something you&apos;ll love.
                  </p>
                </div>
              </div>
              <button
                onClick={toggleOpen}
                aria-label="Close assistant"
                className="p-1.5 rounded-md text-charcoal/50 hover:bg-burgundy/5 hover:text-burgundy transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4"
              role="log"
              aria-live="polite"
            >
              {messages.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="size-16 rounded-full bg-burgundy/5 flex items-center justify-center mb-3">
                    <Sparkles className="text-burgundy size-6" />
                  </div>
                  <p className="font-medium text-charcoal mb-1">Hi! I&apos;m your Bechedaw Assistant.</p>
                  <p className="text-xs text-charcoal/50 max-w-xs leading-relaxed mb-4">
                    Tell me what you&apos;re looking for, and I&apos;ll help you discover products from our marketplace.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center w-full">
                    {SUGGESTED_PROMPTS.map((prompt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(prompt)}
                        className="text-left max-w-full px-3 py-2 rounded-lg border border-burgundy/20 bg-white text-sm text-charcoal/70 hover:bg-burgundy/5 hover:border-burgundy/30 transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    "flex gap-3",
                    message.role === "user" && "justify-end",
                  )}
                >
                  {message.role === "assistant" && (
                    <div className="size-6 flex-shrink-0 mt-0.5">
                      <div className="size-6 rounded-full bg-burgundy/10 flex items-center justify-center">
                        <Sparkles className="text-burgundy size-3" />
                      </div>
                    </div>
                  )}
                  <div
                    className={cn(
                      "rounded-xl px-3 py-2.5 text-sm leading-relaxed max-w-[85%] min-w-0 break-words shadow-sm",
                      message.role === "user"
                        ? "bg-burgundy text-white rounded-tr-sm"
                        : "bg-white border border-burgundy/10 rounded-tl-sm text-charcoal",
                    )}
                  >
                    {message.role === "assistant" ? (
                      <AssistantMarkdown content={message.content} />
                    ) : (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    )}
                    {message.listings && message.listings.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-[10px] font-semibold text-charcoal/50 uppercase tracking-wider">
                          Recommended listings
                        </p>
                        {message.listings.map((listing) => (
                          <a
                            key={listing.id}
                            href={`/listing/${listing.id}`}
                            aria-label={`View ${listing.title}`}
                            className="flex items-center gap-2 rounded-lg border border-burgundy/10 bg-white px-2.5 py-2 text-left hover:bg-burgundy/5 transition-colors group"
                          >
                            <div className="shrink-0 rounded-lg border border-charcoal/10 bg-warm-ivory overflow-hidden">
                              <div className="aspect-square bg-charcoal/5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs font-medium text-charcoal truncate">{listing.title}</h4>
                              <p className="text-[10px] font-bold text-burgundy">
                                ৳{listing.price.toLocaleString()}
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-medium text-charcoal/60 bg-charcoal/5 px-1.5 py-0.5 rounded">
                              {formatConditionLabel(listing.condition)}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  {message.role === "user" && (
                    <div className="size-6 flex-shrink-0 mt-0.5">
                      <div className="size-6 rounded-full bg-burgundy flex items-center justify-center">
                        <span className="text-[10px] text-white font-medium">B</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex gap-2 items-start">
                  <div className="size-6 flex-shrink-0 mt-0.5">
                    <div className="size-6 rounded-full bg-burgundy/10 flex items-center justify-center">
                      <Sparkles className="text-burgundy size-3" />
                    </div>
                  </div>
                  <div className="bg-white border border-burgundy/10 rounded-xl rounded-tl-sm px-3 py-2.5 shadow-sm">
                    <div className="flex items-center gap-1.5 text-sm text-charcoal/50">
                      <span className="flex gap-1">
                        <span className="h-2 w-2 rounded-full bg-charcoal/30 animate-bounce" style={{ animationDelay: "-0.32s" }} />
                        <span className="h-2 w-2 rounded-full bg-charcoal/30 animate-bounce" style={{ animationDelay: "-0.16s" }} />
                        <span className="h-2 w-2 rounded-full bg-charcoal/30 animate-bounce" />
                      </span>
                      <span className="font-medium">Finding relevant listings…</span>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="flex gap-2 items-start">
                  <div className="size-6 flex-shrink-0 mt-0.5">
                    <div className="size-6 rounded-full bg-burgundy/10 flex items-center justify-center">
                      <Sparkles className="text-burgundy size-3" />
                    </div>
                  </div>
                  <div className="bg-white border border-burgundy/10 rounded-xl rounded-tl-sm px-3 py-2.5 shadow-sm">
                    <p className="text-sm text-charcoal/60">{error}</p>
                    <button
                      disabled={loading || !pendingRequest}
                      onClick={handleRetry}
                      className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-burgundy underline-offset-4 hover:decoration-burgundy transition-colors"
                    >
                      Try again
                    </button>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input area — anchored at the bottom, never shrinks */}
            <form
              onSubmit={(e) => { e.preventDefault(); void handleSend() }}
              className="min-h-[76px] shrink-0 border-t border-burgundy/10 bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]"
            >
              <div className="relative flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault()
                      void handleSend()
                    }
                  }}
                  placeholder={
                    isCompact
                      ? "Ask anything…"
                      : "Ask about phones, desks, headphones…"
                  }
                  rows={1}
                  maxLength={1000}
                  className={cn(
                    "min-h-[44px] max-h-[120px] min-w-0 flex-1 resize-none rounded-lg border border-burgundy/10 bg-white px-3 py-2.5 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/40 focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10",
                    // iOS Safari auto-zooms the page when focusing inputs
                    // smaller than 16px, which pushed the fixed panel past the
                    // right edge of the visual viewport on phones.
                    "max-md:text-base",
                  )}
                  aria-label="Ask the assistant"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className={cn(
                    "relative shrink-0 rounded-lg bg-burgundy px-3.5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-50",
                  )}
                  aria-label="Send message"
                >
                  <span className="relative z-10">Send</span>
                  <div className="pointer-events-none absolute -inset-0.5 rounded-lg bg-burgundy opacity-30 transition-opacity" />
                </button>
              </div>
              <p className="mt-1.5 text-center text-[10px] leading-relaxed text-charcoal/40">
                Powered by Gemini · Active Bechedaw listings only
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
