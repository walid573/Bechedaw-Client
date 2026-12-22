"use client"

import * as React from "react"
import type { AppUser } from "@/lib/types"
import type { SignupIntent } from "@/lib/auth"
import { authClient } from "@/lib/auth-client"
import {
  fetchMarketplaceProfile,
  refreshAuthenticatedProfile,
  resolveAuthenticatedUser,
  type MarketplaceProfile,
} from "@/lib/auth-profile"

export type AuthResult = { ok: true } | { ok: false; error: string }
export type { SignupIntent }

export interface GoogleSignInOptions {
  callbackURL: string
  newUserCallbackURL?: string
  errorCallbackURL?: string
}

interface AuthContextValue {
  user: AppUser | null
  hydrated: boolean
  login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>
  signInWithGoogle: (options: GoogleSignInOptions) => Promise<AuthResult>
  /**
   * `intent` is an onboarding destination hint ("buy" | "sell"). It is never
   * sent to BetterAuth as a role: the server always creates `role: "user"` and
   * `sellerStatus: "none"` for both intents.
   */
  signup: (
    name: string,
    email: string,
    password: string,
    intent?: SignupIntent,
  ) => Promise<AuthResult>
  logout: () => Promise<AuthResult>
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
      return "Password must be 128 characters or fewer."
    case "PASSWORD_POLICY_VIOLATION":
      return (
        error.message?.trim() ||
        "Password must be at least 8 characters and include at least one uppercase and one lowercase letter."
      )
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    case "PROVIDER_NOT_FOUND":
      return "Google sign-in isn't configured on the server yet. Please use email and password."
    case "OAUTH_LINK_ERROR":
    case "ACCOUNT_NOT_LINKED":
      return "An account with this email already exists. Sign in with your email and password, or use a different Google account."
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
  const profileRequestIdRef = React.useRef(0)

  const clearProfileState = React.useCallback(() => {
    // Invalidate any in-flight profile request from the previous account.
    profileRequestIdRef.current += 1
    setProfile(null)
    setProfileUserId(null)
    setProfileLoadedFor(null)
  }, [])

  const refreshProfile = React.useCallback(async (): Promise<MarketplaceProfile | null> => {
    if (!sessionUserId) {
      clearProfileState()
      return null
    }
    const targetUserId = sessionUserId
    const requestId = ++profileRequestIdRef.current
    // Refresh the marketplace profile and the BetterAuth session together so
    // role/sellerStatus/avatar come from the authoritative marketplace record.
    const refreshed = await refreshAuthenticatedProfile({
      sessionUserId: targetUserId,
      refetchSession: refetch,
    })
    if (requestId !== profileRequestIdRef.current) return null
    if (refreshed) {
      setProfile(refreshed)
      setProfileUserId(targetUserId)
      setProfileLoadedFor(targetUserId)
      return refreshed
    }
    // Never fall back to a stale BetterAuth session role on auth failure or error.
    setProfile(null)
    setProfileUserId(null)
    setProfileLoadedFor(targetUserId)
    return null
  }, [sessionUserId, refetch, clearProfileState])

  React.useEffect(() => {
    if (!sessionUserId) {
      clearProfileState()
      return
    }
    if (isPending) return
    const requestId = ++profileRequestIdRef.current
    let cancelled = false
    void fetchMarketplaceProfile().then((result) => {
      if (cancelled || requestId !== profileRequestIdRef.current) return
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
  }, [isPending, sessionUserId, clearProfileState])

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
    // Clear the previous account's profile before starting a new auth flow; the
    // request-id bump also ignores any late response from the old account.
    clearProfileState()
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      })
      if (error) return { ok: false, error: authErrorMessage(error) }
      await refetch()
      return { ok: true }
    } catch {
      return { ok: false, error: NETWORK_ERROR }
    }
  }

  async function signInWithGoogle(
    options: GoogleSignInOptions,
  ): Promise<AuthResult> {
    // Clear the previous account's profile before starting OAuth. On success
    // BetterAuth's client redirects the browser to Google and later back to
    // `callbackURL`; the next session check hydrates the new profile.
    clearProfileState()
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: options.callbackURL,
        ...(options.newUserCallbackURL
          ? { newUserCallbackURL: options.newUserCallbackURL }
          : {}),
        ...(options.errorCallbackURL
          ? { errorCallbackURL: options.errorCallbackURL }
          : {}),
      })
      if (error) return { ok: false, error: authErrorMessage(error) }
      return { ok: true }
    } catch {
      return { ok: false, error: NETWORK_ERROR }
    }
  }

  async function signup(
    name: string,
    email: string,
    password: string,
    intent: SignupIntent = "buy",
  ): Promise<AuthResult> {
    // The onboarding intent only decides where the client navigates after
    // signup. It is deliberately never sent to BetterAuth; the server creates
    // a normal marketplace buyer (`role: "user"`, `sellerStatus: "none"`)
    // regardless of intent and ignores any client role attempt.
    void intent
    clearProfileState()
    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      })
      if (error) return { ok: false, error: authErrorMessage(error) }
      await refetch()
      return { ok: true }
    } catch {
      return { ok: false, error: NETWORK_ERROR }
    }
  }

  async function logout(): Promise<AuthResult> {
    try {
      const { error } = await authClient.signOut()
      if (error) {
        return { ok: false, error: authErrorMessage(error) }
      }
    } catch {
      return { ok: false, error: NETWORK_ERROR }
    }
    clearProfileState()
    try {
      await refetch()
    } catch {
      // Sign-out already invalidated the server session; the next session check
      // will reconcile any client-side refetch failure.
    }
    return { ok: true }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        hydrated: !isPending && isProfileReady,
        login,
        signInWithGoogle,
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
