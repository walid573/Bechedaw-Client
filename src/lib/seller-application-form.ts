import type {
  SellerApplicationData,
  SellerApplicationOwn,
} from "@/lib/api/seller-application"

export const SELLER_APPLICATION_CITIES = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
] as const

export const EMPTY_SELLER_APPLICATION_FORM: SellerApplicationData = {
  businessName: "",
  businessDescription: "",
  phone: "",
  city: "",
  introduction: "",
  motivation: "",
}

export type SellerApplicationFormErrors = Partial<
  Record<keyof SellerApplicationData, string>
>

/**
 * Shared field validation for the seller application form, reused by the
 * dashboard onboarding component and the public `/apply-seller` entry point.
 * Mirrors the backend strict Zod schema in routes/seller-application.ts.
 */
export function validateSellerApplicationForm(
  values: SellerApplicationData,
): SellerApplicationFormErrors {
  const errors: SellerApplicationFormErrors = {}
  const businessName = values.businessName.trim()
  const businessDescription = values.businessDescription.trim()
  const phone = values.phone.trim()
  const phoneDigits = phone.replace(/\D/g, "")
  const city = values.city.trim()
  const introduction = values.introduction.trim()
  const motivation = values.motivation.trim()

  if (businessName.length < 2 || businessName.length > 100) {
    errors.businessName = "Business name must be between 2 and 100 characters."
  }
  if (businessDescription.length < 20 || businessDescription.length > 1000) {
    errors.businessDescription =
      "Business description must be between 20 and 1000 characters."
  }
  if (!phone || !/^\+?[0-9\s\-()]+$/.test(phone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = "Enter a valid phone number (10–15 digits)."
  } else if (phone.length > 24) {
    errors.phone = "Phone number must be 24 characters or fewer."
  }
  if (city.length < 2 || city.length > 60) {
    errors.city = "Please select or enter your city (2–60 characters)."
  }
  if (introduction.length < 10 || introduction.length > 1000) {
    errors.introduction = "Introduction must be between 10 and 1000 characters."
  }
  if (motivation.length < 10 || motivation.length > 1000) {
    errors.motivation = "Motivation must be between 10 and 1000 characters."
  }

  return errors
}

export function sellerApplicationDataFromApplication(
  application: SellerApplicationOwn,
): SellerApplicationData {
  return {
    businessName: application.data.businessName ?? "",
    businessDescription: application.data.businessDescription ?? "",
    phone: application.data.phone ?? "",
    city: application.data.city ?? "",
    introduction: application.data.introduction ?? "",
    motivation: application.data.motivation ?? "",
  }
}

export function trimSellerApplicationData(
  values: SellerApplicationData,
): SellerApplicationData {
  return {
    businessName: values.businessName.trim(),
    businessDescription: values.businessDescription.trim(),
    phone: values.phone.trim(),
    city: values.city.trim(),
    introduction: values.introduction.trim(),
    motivation: values.motivation.trim(),
  }
}

export function formatSellerApplicationDate(iso: string | null): string {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}
