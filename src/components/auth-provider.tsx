"use client"

import * as React from "react"
import type { AppUser, SellerStatus, UserRole } from "@/lib/types"
import { authClient } from "@/lib/auth-client"

export type AuthResult = { ok: true } | { ok: false; error: string }

interface AuthContextValue {
  user: AppUser | null
  hydrated: boolean
  login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>
  signup: (name: string, email: string, password: string) => Promise<AuthResult>
  logout: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined)

function normalizeRole(value: unknown): UserRole {
  return value === "seller" || value === "admin" ? value : "user"
}

function normalizeSellerStatus(value: unknown): SellerStatus | undefined {
  return value === "none" ||
    value === "pending" ||
    value === "approved" ||
    value === "rejected"
    ? value
    : undefined
}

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
  const sessionMeta = sessionUser as
    | { role?: unknown; sellerStatus?: unknown }
    | undefined
  const user: AppUser | null = sessionUser
    ? {
        id: sessionUser.id,
        name: sessionUser.name,
        email: sessionUser.email,
        image: sessionUser.image || "/avatar-demo.svg",
        role: normalizeRole(sessionMeta?.role),
        sellerStatus: normalizeSellerStatus(sessionMeta?.sellerStatus),
        emailVerified:
          typeof (sessionUser as { emailVerified?: unknown })?.emailVerified === "boolean"
            ? (sessionUser as { emailVerified: boolean }).emailVerified
            : undefined,
      }
    : null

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
    try {
      await refetch()
    } catch {
      // Ignore refetch failures; the next session check will reconcile.
    }
  }

  return (
    <AuthContext.Provider value={{ user, hydrated: !isPending, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}
