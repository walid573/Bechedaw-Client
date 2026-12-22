"use client";

import * as React from "react";
import Link from "next/link";
import { Send, Loader2, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatConditionLabel } from "@/lib/conditions";

interface Message {
  role: "user" | "assistant";
  content: string;
  listings?: Array<{ id: string; title: string; price: number; condition: string }>;
}

export default function AIAssistantPage() {
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [showChat, setShowChat] = React.useState(true);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const sendingRef = React.useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (prompt?: string) => {
    const text = (prompt ?? input).trim();
    // Guard synchronously so rapid clicks/Enter presses cannot start a second
    // request before React commits the loading state.
    if (!text || loading || sendingRef.current) return;

    sendingRef.current = true;
    setLoading(true);
    const userMessage: Message = { role: "user", content: text };
    setMessages((prev) => [...prev, userMessage]);

    try {
      const response = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          conversation: messages.map((m) => ({ role: m.role, text: m.content })),
        }),
      });

      const data = await response.json();
      if (data.success) {
        // Clear the draft only after a successful response. Keep any newer
        // text the user typed while waiting.
        setInput((current) => (current.trim() === text ? "" : current));
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.data.answer,
            listings: data.data.recommendedListings,
          },
        ]);
      } else {
        throw new Error(data.message || "Failed to get response");
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I'm having trouble connecting right now. Please try again in a moment.",
        },
      ]);
    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  };

  const suggestedPrompts = [
    "I need a bicycle under 5000 for daily commute",
    "Looking for a used smartphone around 20000 BDT",
    "Show me home decor items in good condition",
    "Find me books under 500 BDT",
  ];

  return (
    <div className="w-full bg-warm-ivory min-h-screen py-12 px-4">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-bold text-charcoal mb-4 flex items-center gap-3">
          <Sparkles className="text-burgundy size-8" />
          Gemini Shopping Assistant
        </h1>
        <p className="text-charcoal/60 mb-8">
          Ask me anything about what you&apos;re looking for, and I&apos;ll find matching listings
          from our marketplace.
        </p>

        <div className="bg-white rounded-2xl border border-burgundy/10 shadow-sm overflow-hidden flex flex-col h-[600px]">
          {/* Chat header */}
          <div className="px-6 py-4 border-b border-burgundy/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-burgundy/10 flex items-center justify-center">
                <Sparkles className="text-burgundy size-5" />
              </div>
              <div>
                <h2 className="font-semibold text-charcoal">Bechedaw Assistant</h2>
                <p className="text-xs text-charcoal/50">Powered by Gemini</p>
              </div>
            </div>
            <button
              onClick={() => setShowChat(!showChat)}
              className="p-2 rounded-lg text-charcoal/50 hover:bg-burgundy/10 hover:text-burgundy transition-colors"
              aria-label={showChat ? "Close chat" : "Open chat"}
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6" role="log" aria-live="polite">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center text-charcoal/50">
                <Sparkles className="text-burgundy/30 size-16 mb-4" />
                <p className="text-lg font-medium text-charcoal/70">How can I help you?</p>
                <p className="mt-2 text-sm max-w-xs">Try one of these suggestions or ask your own question</p>
                <div className="mt-6 flex flex-wrap gap-2 justify-center max-w-md">
                  {suggestedPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => void handleSend(prompt)}
                      disabled={loading}
                      className="text-left px-4 py-2 rounded-lg border border-burgundy/20 bg-white text-sm text-charcoal/70 hover:bg-burgundy/5 hover:border-burgundy/30 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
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
                  message.role === "user" && "justify-end"
                )}
              >
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-3",
                    message.role === "user"
                      ? "bg-burgundy text-white rounded-tr-sm"
                      : "bg-white border border-burgundy/10 rounded-tl-sm shadow-sm"
                  )}
                >
                  <p className="text-sm leading-relaxed">{message.content}</p>
                  {message.listings && message.listings.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-medium opacity-70">Recommended listings:</p>
                      {message.listings.map((listing) => (
                        <Link
                          key={listing.id}
                          href={`/listing/${listing.id}`}
                          className="block p-2 rounded-lg bg-burgundy/5 border border-burgundy/10 hover:bg-burgundy/10 transition-colors"
                        >
                          <p className="font-medium text-sm">{listing.title}</p>
                          <p className="text-xs">৳{listing.price.toLocaleString()} · {formatConditionLabel(listing.condition)}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-3">
                <div className="max-w-[80%] bg-white border border-burgundy/10 rounded-2xl rounded-tl-sm p-4 px-4 py-3 shadow-sm">
                  <div className="flex gap-1">
                    <Loader2 className="text-burgundy size-4 animate-spin" />
                    <span className="text-sm text-charcoal/50 self-center">Thinking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-4 border-t border-burgundy/10"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me about bicycles, phones, books..."
                disabled={loading}
                className="flex-1 h-11 rounded-lg border border-burgundy/10 bg-white px-4 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/40 focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10 disabled:opacity-50"
                aria-label="Ask the assistant"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="h-11 px-6 bg-burgundy text-white text-sm font-semibold rounded-lg transition-colors hover:bg-burgundy/90 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Send message"
              >
                <Send className="size-5" />
              </button>
            </div>
            <p className="mt-2 text-center text-xs text-charcoal/50">
              Suggestions are based on currently active listings. AI responses may not always be accurate.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}