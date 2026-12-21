import type { ApiResponse } from "@/lib/api/types"

export interface ConversationMessage {
  role: "user" | "assistant"
  text: string
}

export interface AssistantRequest {
  message: string
  conversation?: ConversationMessage[]
}

export interface RecommendedListing {
  id: string
  title: string
  price: number
  condition: string
}

export interface AssistantData {
  answer: string
  recommendedListings: RecommendedListing[]
  disclaimer: string
}

export type AssistantResponse = ApiResponse<AssistantData>

/**
 * Calls the Next.js proxy `POST /api/ai/assistant`, which forwards to the
 * Express backend. Returns the parsed envelope so the caller can distinguish
 * success from validation/rate-limit/provider errors without leaking backend
 * details.
 */
export async function askAssistant(
  request: AssistantRequest,
): Promise<AssistantResponse> {
  const res = await fetch("/api/ai/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    cache: "no-store",
  })

  let data: unknown
  try {
    data = await res.json()
  } catch {
    return {
      success: false,
      message: "Unexpected response from server.",
      error: { code: "UNEXPECTED_RESPONSE" },
    }
  }

  return data as AssistantResponse
}
