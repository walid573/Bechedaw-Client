/**
 * Mirrors `bechedaw-server/src/shared/http/envelope.ts` so client code can
 * receive backend responses with a single, typed shape.
 *
 * Success: { success: true, message, data, meta? }
 * Failure: { success: false, message, error: { code, details? } }
 */
export interface ApiSuccess<T> {
  success: true
  message: string
  data: T
  meta?: Record<string, unknown>
}

export interface ApiError {
  success: false
  message: string
  error: {
    code: string
    details?: Record<string, unknown>
  }
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError
