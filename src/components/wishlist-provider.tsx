"use client"

import * as React from "react"
import { useAuth } from "@/components/auth-provider"
import { toast } from "@/components/ui/toast"
import {
  addBuyerWishlist,
  getBuyerWishlist,
  removeBuyerWishlist,
  type WishlistItem,
} from "@/lib/api/buyer"

export type WishlistStatus = "idle" | "loading" | "ready" | "error"

export interface WishlistActionResult {
  ok: boolean
  saved?: boolean
  /** True when the same listing already has an in-flight add/remove request. */
  pending?: boolean
  message?: string
}

interface WishlistContextValue {
  items: WishlistItem[]
  savedIds: ReadonlySet<string>
  status: WishlistStatus
  error: string | null
  isSaved: (listingId: string) => boolean
  isPending: (listingId: string) => boolean
  toggle: (listingId: string) => Promise<WishlistActionResult>
  remove: (listingId: string) => Promise<WishlistActionResult>
  refresh: () => Promise<void>
}

const WishlistContext = React.createContext<WishlistContextValue | undefined>(undefined)

const LOAD_ERROR_MESSAGE = "We couldn't load your wishlist. Please try again."
const UPDATE_ERROR_MESSAGE = "We couldn't update your wishlist. Please try again."
const REFRESH_AFTER_SAVE_ERROR_MESSAGE =
  "Your wishlist was updated, but the saved list couldn't be refreshed. Please retry."

function idsFromItems(items: WishlistItem[]): Set<string> {
  return new Set(items.map((item) => item.id))
}

/**
 * Shared client-side wishlist state backed by the existing
 * `/api/wishlist` proxy (`GET/POST/DELETE` -> `/api/v1/users/me/wishlist`).
 *
 * - One fetch per signed-in marketplace user; cards, detail and the buyer
 *   wishlist page all read the same state.
 * - State is cleared immediately on logout/account switch and stale in-flight
 *   responses from another identity are ignored.
 * - A failed GET is represented as an error state, never as an empty wishlist.
 * - Only persisted API successes mutate saved state; failed mutations leave
 *   state untouched and surface an error toast.
 */
export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useAuth()
  const userId = hydrated && user ? user.id : null

  const [items, setItems] = React.useState<WishlistItem[]>([])
  const [savedIds, setSavedIdsState] = React.useState<ReadonlySet<string>>(new Set())
  const [pendingIds, setPendingIdsState] = React.useState<ReadonlySet<string>>(new Set())
  const [status, setStatus] = React.useState<WishlistStatus>("idle")
  const [error, setError] = React.useState<string | null>(null)

  // Refs mirror the latest values so rapid clicks are guarded synchronously
  // (before React re-renders) and async results can be checked against the
  // active account identity.
  const savedIdsRef = React.useRef<Set<string>>(new Set())
  const pendingIdsRef = React.useRef<Set<string>>(new Set())
  const activeUserIdRef = React.useRef<string | null>(null)
  const requestSeqRef = React.useRef(0)
  // Bumped on every identity transition (login/logout/account switch) so a
  // request started under a previous session can never mutate the next one.
  const identityEpochRef = React.useRef(0)

  const replaceSavedIds = React.useCallback((next: Set<string>) => {
    savedIdsRef.current = next
    setSavedIdsState(next)
  }, [])

  const setPending = React.useCallback((listingId: string, pending: boolean) => {
    const next = new Set(pendingIdsRef.current)
    if (pending) next.add(listingId)
    else next.delete(listingId)
    pendingIdsRef.current = next
    setPendingIdsState(next)
  }, [])

  const applyItems = React.useCallback(
    (nextItems: WishlistItem[]) => {
      setItems(nextItems)
      replaceSavedIds(idsFromItems(nextItems))
    },
    [replaceSavedIds],
  )

  // Load the wishlist once per authenticated marketplace user. On logout or
  // account switch the previous state is cleared immediately and any in-flight
  // request from the old identity is ignored via the request sequence.
  React.useEffect(() => {
    const nextUserId = userId
    if (activeUserIdRef.current === nextUserId) return
    activeUserIdRef.current = nextUserId
    identityEpochRef.current += 1
    const requestId = ++requestSeqRef.current

    pendingIdsRef.current = new Set()
    setPendingIdsState(new Set())
    setItems([])
    replaceSavedIds(new Set())
    setError(null)

    if (!nextUserId) {
      setStatus("idle")
      return
    }

    setStatus("loading")
    void (async () => {
      const res = await getBuyerWishlist()
      if (requestSeqRef.current !== requestId) return
      if (res.body.success && Array.isArray(res.body.data)) {
        applyItems(res.body.data)
        setError(null)
        setStatus("ready")
      } else {
        // Never treat an API failure as an empty wishlist.
        setError(!res.body.success ? res.body.message : LOAD_ERROR_MESSAGE)
        setStatus("error")
      }
    })()
  }, [userId, applyItems, replaceSavedIds])

  const refresh = React.useCallback(async () => {
    if (!activeUserIdRef.current) return
    const requestId = ++requestSeqRef.current
    setError(null)
    setStatus("loading")
    const res = await getBuyerWishlist()
    if (requestSeqRef.current !== requestId) return
    if (res.body.success && Array.isArray(res.body.data)) {
      applyItems(res.body.data)
      setError(null)
      setStatus("ready")
    } else {
      setError(!res.body.success ? res.body.message : LOAD_ERROR_MESSAGE)
      setStatus("error")
    }
  }, [applyItems])

  const addListing = React.useCallback(
    async (listingId: string): Promise<WishlistActionResult> => {
      const requestUserId = activeUserIdRef.current
      if (!requestUserId) {
        return { ok: false, saved: false, message: "Please sign in to save listings." }
      }
      if (pendingIdsRef.current.has(listingId)) {
        return { ok: false, pending: true }
      }

      const requestEpoch = identityEpochRef.current
      const isStale = () =>
        activeUserIdRef.current !== requestUserId ||
        identityEpochRef.current !== requestEpoch

      setPending(listingId, true)
      try {
        const res = await addBuyerWishlist(listingId)
        if (isStale()) {
          // Account changed while the request was in flight; ignore the result.
          return { ok: false, saved: false }
        }

        // 409 means the listing is already persisted in this user's wishlist.
        if (res.body.success || res.status === 409) {
          const nextSaved = new Set(savedIdsRef.current)
          nextSaved.add(listingId)
          replaceSavedIds(nextSaved)

          if (res.body.success) {
            toast.add({ title: "Saved to wishlist", type: "success" })
          } else {
            toast.add({ title: "Already in your wishlist", type: "info" })
          }

          // Refresh from the API so the buyer wishlist page has the complete
          // item DTO and server-authoritative state.
          const listRes = await getBuyerWishlist()
          if (isStale()) {
            return { ok: true, saved: true }
          }
          if (listRes.body.success && Array.isArray(listRes.body.data)) {
            applyItems(listRes.body.data)
            setError(null)
            setStatus("ready")
          } else {
            // Keep the saved ID already confirmed above, but do not pretend the
            // full list loaded successfully.
            setError(REFRESH_AFTER_SAVE_ERROR_MESSAGE)
            setStatus("error")
          }
          return { ok: true, saved: true }
        }

        const message = !res.body.success ? res.body.message : UPDATE_ERROR_MESSAGE
        toast.add({
          title: "Couldn't save listing",
          description: message,
          type: "error",
        })
        return { ok: false, saved: false, message }
      } finally {
        // Only clear the pending flag if this request still belongs to the
        // active identity (a new session may have its own request in flight).
        if (identityEpochRef.current === requestEpoch) {
          setPending(listingId, false)
        }
      }
    },
    [applyItems, replaceSavedIds, setPending],
  )

  const removeListing = React.useCallback(
    async (listingId: string): Promise<WishlistActionResult> => {
      const requestUserId = activeUserIdRef.current
      if (!requestUserId) {
        return { ok: false, saved: false, message: "Please sign in to manage your wishlist." }
      }
      if (pendingIdsRef.current.has(listingId)) {
        return { ok: false, pending: true }
      }

      const requestEpoch = identityEpochRef.current
      const isStale = () =>
        activeUserIdRef.current !== requestUserId ||
        identityEpochRef.current !== requestEpoch

      setPending(listingId, true)
      try {
        const res = await removeBuyerWishlist(listingId)
        if (isStale()) {
          return { ok: false, saved: false }
        }

        if (!res.body.success) {
          const message = !res.body.success ? res.body.message : UPDATE_ERROR_MESSAGE
          toast.add({
            title: "Couldn't remove item",
            description: message,
            type: "error",
          })
          // State is unchanged: the listing is still saved on the server.
          return { ok: false, saved: savedIdsRef.current.has(listingId), message }
        }

        const nextSaved = new Set(savedIdsRef.current)
        nextSaved.delete(listingId)
        replaceSavedIds(nextSaved)
        setItems((prev) => prev.filter((item) => item.id !== listingId))
        toast.add({ title: "Removed from wishlist", type: "success" })
        return { ok: true, saved: false }
      } finally {
        if (identityEpochRef.current === requestEpoch) {
          setPending(listingId, false)
        }
      }
    },
    [replaceSavedIds, setPending],
  )

  const toggle = React.useCallback(
    async (listingId: string): Promise<WishlistActionResult> => {
      if (!activeUserIdRef.current) {
        return { ok: false, saved: false, message: "Please sign in to save listings." }
      }
      if (pendingIdsRef.current.has(listingId)) {
        return { ok: false, pending: true }
      }
      if (savedIdsRef.current.has(listingId)) {
        return removeListing(listingId)
      }
      return addListing(listingId)
    },
    [addListing, removeListing],
  )

  const isSaved = React.useCallback(
    (listingId: string) => savedIds.has(listingId),
    [savedIds],
  )

  const isPending = React.useCallback(
    (listingId: string) => pendingIds.has(listingId),
    [pendingIds],
  )

  const value = React.useMemo<WishlistContextValue>(
    () => ({
      items,
      savedIds,
      status,
      error,
      isSaved,
      isPending,
      toggle,
      remove: removeListing,
      refresh,
    }),
    [items, savedIds, status, error, isSaved, isPending, toggle, removeListing, refresh],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist(): WishlistContextValue {
  const context = React.useContext(WishlistContext)
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider")
  }
  return context
}
