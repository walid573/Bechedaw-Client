"use client"

import * as React from "react"
import type { AppUser } from "@/lib/types"
import {
  DEMO_PASSWORD,
  createUser,
  demoAccountFor,
  isAppUser,
  isValidEmail,
  nameFromEmail,
  passwordIsValid,
} from "@/lib/auth"

const STORAGE_KEY = "bechedaw:session"

export type AuthResult = { ok: true; user: AppUser } | { ok: false; error: string }

interface AuthContextValue {
  user: AppUser | null
  hydrated: boolean
  login: (email: string, password: string) => AuthResult
  signup: (name: string, email: string, password: string) => AuthResult
  logout: () => void
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined)

// A tiny external store over localStorage keeps the session in sync across tabs
// and lets useSyncExternalStore handle hydration without effects.
const listeners = new Set<() => void>()
let fallbackActive = false
let fallbackRaw: string | null = null
let cachedRaw: string | null | undefined
let cachedUser: AppUser | null = null

function readRaw(): string | null {
  if (fallbackActive) return fallbackRaw
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return fallbackRaw
  }
}

function parseUser(raw: string | null): AppUser | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isAppUser(parsed) ? parsed : null
  } catch {
    return null
  }
}

function getSessionSnapshot(): AppUser | null {
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedUser = parseUser(raw)
  }
  return cachedUser
}

function getServerSnapshot(): AppUser | null {
  return null
}

function getHydratedSnapshot(): boolean {
  return true
}

function getServerHydratedSnapshot(): boolean {
  return false
}

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange)
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onStoreChange()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(onStoreChange)
    window.removeEventListener("storage", onStorage)
  }
}

function writeSession(user: AppUser | null) {
  const raw = user ? JSON.stringify(user) : null
  try {
    if (user) window.localStorage.setItem(STORAGE_KEY, raw as string)
    else window.localStorage.removeItem(STORAGE_KEY)
    fallbackActive = false
    fallbackRaw = raw
  } catch {
    // Storage can fail in private mode; the in-memory session still works.
    fallbackActive = true
    fallbackRaw = raw
  }
  emit()
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const user = React.useSyncExternalStore(subscribe, getSessionSnapshot, getServerSnapshot)
  const hydrated = React.useSyncExternalStore(subscribe, getHydratedSnapshot, getServerHydratedSnapshot)

  function login(email: string, password: string): AuthResult {
    const normalized = email.trim().toLowerCase()
    if (!isValidEmail(normalized)) {
      return { ok: false, error: "Enter a valid email address." }
    }
    if (!password) {
      return { ok: false, error: "Enter your password." }
    }

    const demo = demoAccountFor(normalized)
    if (demo) {
      if (password !== DEMO_PASSWORD) {
        return { ok: false, error: `Incorrect password. Demo accounts use "${DEMO_PASSWORD}".` }
      }
      const next = createUser({ name: demo.name, email: demo.email, role: demo.role })
      writeSession(next)
      return { ok: true, user: next }
    }

    if (password.length < 8) {
      return { ok: false, error: "Password must be at least 8 characters." }
    }

    const next = createUser({ name: nameFromEmail(normalized), email: normalized, role: "user" })
    writeSession(next)
    return { ok: true, user: next }
  }

  function signup(name: string, email: string, password: string): AuthResult {
    const normalized = email.trim().toLowerCase()
    if (name.trim().length < 2) {
      return { ok: false, error: "Enter your full name." }
    }
    if (!isValidEmail(normalized)) {
      return { ok: false, error: "Enter a valid email address." }
    }
    if (demoAccountFor(normalized)) {
      return { ok: false, error: "An account with this email already exists. Sign in instead." }
    }
    if (!passwordIsValid(password)) {
      return { ok: false, error: "Password must be 8+ characters with 1 uppercase letter and 1 number." }
    }

    const next = createUser({ name, email: normalized, role: "user" })
    writeSession(next)
    return { ok: true, user: next }
  }

  function logout() {
    writeSession(null)
  }

  return (
    <AuthContext.Provider value={{ user, hydrated, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}
