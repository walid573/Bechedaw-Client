"use client"

import * as React from "react"
import type { AppUser } from "@/lib/types"
import { authClient } from "@/lib/auth-client"
import {
  fetchMarketplaceProfile,
  refreshAuthenticatedProfile,
  resolveAuthenticatedUser,
  type MarketplaceProfile,
} from "@/lib/auth-profile"

export type AuthResult = { ok: true } | { ok: false; error: string }

interface AuthContextValue {
  user: AppUser | null
  hydrated: boolean
  login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>
  signup: (name: string, email: string, password: string) => Promise<AuthResult>
  logout: () => Promise<void>
  refreshProfile: () => Promise<MarketplaceProfile | null>
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined)

function authErrorMessage(error: { code?: string; message?: string } | null): string {
  switch (error?.code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Sign in instead."
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Email or password is incorrect."
    case "PASSWORD_TOO_SHORT":
      return "Password must be at least 8 characters."
    case "PASSWORD_TOO_LONG":
      return "Password is too long."
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    default:
      return error?.message?.trim() || "Something went wrong. Please try again."
  }
}

const NETWORK_ERROR = "We couldn't reach the auth service. Check your connection and try again."

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: session, isPending, refetch } = authClient.useSession()
  const sessionUser = session?.user
  const sessionUserId = sessionUser?.id ?? null

  const [profile, setProfile] = React.useState<MarketplaceProfile | null>(null)
  const [profileUserId, setProfileUserId] = React.useState<string | null>(null)
  const [profileLoadedFor, setProfileLoadedFor] = React.useState<string | null>(null)

  const refreshProfile = React.useCallback(async (): Promise<MarketplaceProfile | null> => {
    if (!sessionUserId) {
      setProfile(null)
      setProfileUserId(null)
      setProfileLoadedFor(null)
      return null
    }
    // Refresh the marketplace profile and the BetterAuth session together so
    // role/sellerStatus/avatar come from the authoritative marketplace record.
    const refreshed = await refreshAuthenticatedProfile({
      sessionUserId,
      refetchSession: refetch,
    })
    if (refreshed) {
      setProfile(refreshed)
      setProfileUserId(sessionUserId)
      setProfileLoadedFor(sessionUserId)
      return refreshed
    }
    // Never fall back to a stale BetterAuth session role on auth failure or error.
    setProfile(null)
    setProfileUserId(null)
    setProfileLoadedFor(sessionUserId)
    return null
  }, [sessionUserId, refetch])

  React.useEffect(() => {
    if (isPending || !sessionUserId) return
    let cancelled = false
    void fetchMarketplaceProfile().then((result) => {
      if (cancelled) return
      if (result.ok && result.profile) {
        setProfile(result.profile)
        setProfileUserId(sessionUserId)
      } else {
        setProfile(null)
        setProfileUserId(null)
      }
      setProfileLoadedFor(sessionUserId)
    })
    return () => {
      cancelled = true
    }
  }, [isPending, sessionUserId])

  const isProfileReady = !sessionUserId || profileLoadedFor === sessionUserId
  const activeProfile =
    sessionUserId && profileUserId === sessionUserId ? profile : null

  // Role, sellerStatus and avatar ALWAYS come from the authoritative
  // marketplace profile returned by GET /api/v1/me - never from BetterAuth.
  const user: AppUser | null = resolveAuthenticatedUser(sessionUser, activeProfile)

  async function login(
    email: string,
    password: string,
    rememberMe = true
  ): Promise<AuthResult> {
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      })
      if (error) return { ok: false, error: authErrorMessage(error) }
      setProfile(null)
      setProfileUserId(null)
      setProfileLoadedFor(null)
      await refetch()
      return { ok: true }
    } catch {
      return { ok: false, error: NETWORK_ERROR }
    }
  }

  async function signup(name: string, email: string, password: string): Promise<AuthResult> {
    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      })
      if (error) return { ok: false, error: authErrorMessage(error) }
      await refetch()
      setProfileLoadedFor(null)
      return { ok: true }
    } catch {
      return { ok: false, error: NETWORK_ERROR }
    }
  }

  async function logout(): Promise<void> {
    try {
      await authClient.signOut()
    } catch {
      // Keep the server session state authoritative; refetch below reconciles the UI.
    }
    setProfile(null)
    setProfileUserId(null)
    setProfileLoadedFor(null)
    try {
      await refetch()
    } catch {
      // Ignore refetch failures; the next session check will reconcile.
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        hydrated: !isPending && isProfileReady,
        login,
        signup,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}
