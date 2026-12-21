"use client"

import * as React from "react"
import { AlertCircle, Check, Loader2, RefreshCw } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { AvatarUploader } from "@/components/dashboard/avatar-uploader"
import { BuyerShell } from "@/components/dashboard/buyer-shell"
import { DashboardFormSkeleton } from "@/components/dashboard/dashboard-layout"
import { toast } from "@/components/ui/toast"
import { persistBuyerAvatar } from "@/lib/avatar"
import {
  getBuyerProfile,
  updateBuyerProfile,
  type BuyerMarketplaceProfile,
} from "@/lib/api/buyer"

export default function BuyerSettingsPage() {
  const { refreshProfile } = useAuth()
  const [profile, setProfile] = React.useState<BuyerMarketplaceProfile | null>(null)
  const [name, setName] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [city, setCity] = React.useState("")
  const [bio, setBio] = React.useState("")
  const [language, setLanguage] = React.useState<"en" | "bn">("en")
  const [currency, setCurrency] = React.useState<"BDT" | "USD">("BDT")
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    const load = async () => {
      const res = await getBuyerProfile()
      if (cancelled) return

      if (!res.body.success || !res.body.data?.user) {
        setError(!res.body.success ? res.body.message : "Could not load profile.")
        setLoading(false)
        return
      }

      const u = res.body.data.user
      setProfile(u)
      setName(u.name)
      setPhone(u.phone)
      setCity(u.city)
      setBio(u.bio)
      setLanguage(u.language)
      setCurrency(u.currency)
      setError(null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadNonce])

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)

    try {
      const res = await updateBuyerProfile({
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        bio: bio.trim(),
        language,
        currency,
      })

      if (!res.body.success || !res.body.data?.user) {
        toast.add({
          title: "Couldn't save profile",
          description: !res.body.success
            ? res.body.message
            : "Failed to update your profile.",
          type: "error",
        })
        return
      }

      setProfile(res.body.data.user)
      await refreshProfile()
      toast.add({
        title: "Profile updated",
        description: "Your buyer profile settings have been saved.",
        type: "success",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <BuyerShell cityLabel={profile?.city || undefined}>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-charcoal">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-charcoal/60">
          Manage your name, contact phone, city, and marketplace preferences.
        </p>
      </div>

      {loading ? (
        <DashboardFormSkeleton />
      ) : error ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-burgundy/15 bg-white p-8 text-center shadow-xs"
        >
          <AlertCircle className="mx-auto size-8 text-burgundy" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-charcoal">
            Couldn&apos;t load profile settings
          </p>
          <p className="mt-1 text-xs text-charcoal/60">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setReloadNonce((n) => n + 1)
            }}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="mt-6 max-w-2xl rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="border-b border-charcoal/10 pb-6">
            <AvatarUploader
              name={name || profile?.name || "Buyer"}
              image={profile?.image ?? null}
              persistImage={persistBuyerAvatar}
              disabled={saving}
              onSaved={async (image) => {
                setProfile((current) => (current ? { ...current, image } : current))
                await refreshProfile()
              }}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="buyer-email"
                className="mb-1.5 block text-xs font-semibold text-charcoal"
              >
                Email Address
              </label>
              <input
                id="buyer-email"
                type="email"
                disabled
                value={profile?.email ?? ""}
                className="h-11 w-full rounded-xl border border-charcoal/10 bg-warm-ivory/60 px-3.5 text-sm text-charcoal/60"
              />
            </div>

            <div>
              <label
                htmlFor="buyer-name"
                className="mb-1.5 block text-xs font-semibold text-charcoal"
              >
                Full Name
              </label>
              <input
                id="buyer-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3.5 text-sm text-charcoal outline-none focus:border-burgundy"
              />
            </div>

            <div>
              <label
                htmlFor="buyer-phone"
                className="mb-1.5 block text-xs font-semibold text-charcoal"
              >
                Phone Number
              </label>
              <input
                id="buyer-phone"
                type="tel"
                maxLength={24}
                placeholder="+880 1712-345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3.5 text-sm text-charcoal outline-none focus:border-burgundy"
              />
            </div>

            <div>
              <label
                htmlFor="buyer-city"
                className="mb-1.5 block text-xs font-semibold text-charcoal"
              >
                City
              </label>
              <input
                id="buyer-city"
                type="text"
                maxLength={60}
                placeholder="Dhaka"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3.5 text-sm text-charcoal outline-none focus:border-burgundy"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="buyer-language"
                  className="mb-1.5 block text-xs font-semibold text-charcoal"
                >
                  Language
                </label>
                <select
                  id="buyer-language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as "en" | "bn")}
                  className="h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm text-charcoal outline-none focus:border-burgundy"
                >
                  <option value="en">English</option>
                  <option value="bn">Bangla</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="buyer-currency"
                  className="mb-1.5 block text-xs font-semibold text-charcoal"
                >
                  Currency
                </label>
                <select
                  id="buyer-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as "BDT" | "USD")}
                  className="h-11 w-full rounded-xl border border-charcoal/15 bg-white px-3 text-sm text-charcoal outline-none focus:border-burgundy"
                >
                  <option value="BDT">BDT (৳)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="buyer-bio"
                className="mb-1.5 block text-xs font-semibold text-charcoal"
              >
                Short Bio
              </label>
              <textarea
                id="buyer-bio"
                rows={3}
                maxLength={300}
                placeholder="Tell sellers a little about yourself..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-charcoal/15 bg-white p-3.5 text-sm text-charcoal outline-none focus:border-burgundy"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-charcoal/10 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white hover:bg-burgundy/90 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              Save Changes
            </button>
          </div>
        </form>
      )}
    </BuyerShell>
  )
}
