"use client"

import * as React from "react"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

const steps = [
  "Application Form",
  "Submitted",
  "Pending Review",
  "Approved",
  "Rejected",
] as const

const cities = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
] as const

const initialValues = {
  fullName: "",
  email: "",
  phone: "",
  city: "",
  introduction: "",
  motivation: "",
}

type Field = keyof typeof initialValues
type FieldErrors = Partial<Record<Field, string>>
type Status = "form" | "submitted"

const fieldOrder: Field[] = [
  "fullName",
  "email",
  "phone",
  "city",
  "introduction",
  "motivation",
]

function validate(values: typeof initialValues): FieldErrors {
  const errors: FieldErrors = {}
  const fullName = values.fullName.trim()
  const email = values.email.trim()
  const phoneDigits = values.phone.replace(/\D/g, "")

  if (!fullName) errors.fullName = "Please enter your full name."

  if (!email) errors.email = "Please enter your email address."
  else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Enter a valid email address."

  if (!phoneDigits) errors.phone = "Please enter your phone number."
  else if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = "Enter a valid phone number."
  }

  if (!values.city) errors.city = "Please select your city."

  if (values.introduction.trim().length < 10) {
    errors.introduction = "Tell us a little about what you plan to sell (at least 10 characters)."
  }

  if (values.motivation.trim().length < 10) {
    errors.motivation = "Share a little more about why you want to sell (at least 10 characters)."
  }

  return errors
}

function fieldClass(invalid: boolean) {
  return cn(
    "block w-full rounded border bg-white px-4 text-sm text-charcoal outline-none transition-colors placeholder:text-charcoal/40 focus:border-burgundy focus:ring-2 focus:ring-burgundy/10",
    invalid ? "border-burgundy" : "border-charcoal/15 hover:border-charcoal/25"
  )
}

export function SellerApplicationForm() {
  const [values, setValues] = React.useState(initialValues)
  const [errors, setErrors] = React.useState<FieldErrors>({})
  const [status, setStatus] = React.useState<Status>("form")
  const successHeadingRef = React.useRef<HTMLHeadingElement>(null)

  React.useEffect(() => {
    if (status === "submitted") successHeadingRef.current?.focus()
  }, [status])

  const activeStep = status === "submitted" ? 1 : 0
  const firstName = values.fullName.trim().split(/\s+/)[0]

  function setField(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }))
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)

    const firstInvalid = fieldOrder.find((field) => nextErrors[field])
    if (firstInvalid) {
      document.getElementById(`seller-${firstInvalid}`)?.focus()
      return
    }

    setStatus("submitted")
  }

  function editApplication() {
    setStatus("form")
    requestAnimationFrame(() => document.getElementById("seller-fullName")?.focus())
  }

  return (
    <div>
      {/* Application progress */}
      <ol aria-label="Application progress" className="flex flex-wrap gap-3">
        {steps.map((step, index) => {
          const isActive = index === activeStep
          const isCompleted = index < activeStep
          return (
            <li
              key={step}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs leading-4",
                isActive && "bg-burgundy font-semibold text-white",
                isCompleted && "bg-white font-medium text-burgundy",
                !isActive && !isCompleted && "bg-white font-medium text-charcoal/70"
              )}
            >
              {isCompleted && <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />}
              {step}
            </li>
          )
        })}
      </ol>

      {/* Form card */}
      <section
        aria-labelledby="seller-form-heading"
        className="mt-6 rounded-2xl bg-white p-6 shadow-[0_10px_32px_-16px_rgba(112,45,60,0.25)] sm:p-7"
      >
        {status === "form" ? (
          <>
            <h2
              id="seller-form-heading"
              className="text-base font-bold leading-6 tracking-tight text-charcoal"
            >
              Seller Application Details
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-charcoal/55">
              Tell us a bit about yourself and what you plan to list on Bechedaw.
            </p>

            <form
              noValidate
              onSubmit={handleSubmit}
              className="mt-4 border-t border-charcoal/10 pt-5"
            >
              <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2 sm:gap-y-3">
                <FormField label="Full Name" htmlFor="seller-fullName" error={errors.fullName}>
                  <input
                    id="seller-fullName"
                    name="fullName"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Tasnim Rahman"
                    value={values.fullName}
                    onChange={(event) => setField("fullName", event.target.value)}
                    aria-invalid={errors.fullName ? true : undefined}
                    aria-describedby={errors.fullName ? "seller-fullName-error" : undefined}
                    className={cn(fieldClass(Boolean(errors.fullName)), "h-11")}
                  />
                </FormField>

                <FormField label="Email Address" htmlFor="seller-email" error={errors.email}>
                  <input
                    id="seller-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="tasnim.rahman@gmail.com"
                    value={values.email}
                    onChange={(event) => setField("email", event.target.value)}
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? "seller-email-error" : undefined}
                    className={cn(fieldClass(Boolean(errors.email)), "h-11")}
                  />
                </FormField>

                <FormField label="Phone Number" htmlFor="seller-phone" error={errors.phone}>
                  <input
                    id="seller-phone"
                    name="phone"
                    type="tel"
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+880 1712-345678"
                    value={values.phone}
                    onChange={(event) => setField("phone", event.target.value)}
                    aria-invalid={errors.phone ? true : undefined}
                    aria-describedby={errors.phone ? "seller-phone-error" : undefined}
                    className={cn(fieldClass(Boolean(errors.phone)), "h-11")}
                  />
                </FormField>

                <FormField label="City / Location" htmlFor="seller-city" error={errors.city}>
                  <div className="relative">
                    <select
                      id="seller-city"
                      name="city"
                      required
                      value={values.city}
                      onChange={(event) => setField("city", event.target.value)}
                      aria-invalid={errors.city ? true : undefined}
                      aria-describedby={errors.city ? "seller-city-error" : undefined}
                      className={cn(fieldClass(Boolean(errors.city)), "h-11 appearance-none pr-10")}
                    >
                      <option value="" disabled>
                        Select your city
                      </option>
                      {cities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-charcoal/50"
                      aria-hidden="true"
                    />
                  </div>
                </FormField>

                <FormField
                  label="Short Introduction"
                  htmlFor="seller-introduction"
                  error={errors.introduction}
                  className="sm:col-span-2"
                >
                  <textarea
                    id="seller-introduction"
                    name="introduction"
                    required
                    rows={3}
                    placeholder="Tell us a bit about yourself and the types of pre-loved products you plan to sell..."
                    value={values.introduction}
                    onChange={(event) => setField("introduction", event.target.value)}
                    aria-invalid={errors.introduction ? true : undefined}
                    aria-describedby={
                      errors.introduction ? "seller-introduction-error" : undefined
                    }
                    className={cn(
                      fieldClass(Boolean(errors.introduction)),
                      "min-h-24 resize-y py-3 leading-6"
                    )}
                  />
                </FormField>

                <FormField
                  label="Why do you want to become a seller?"
                  htmlFor="seller-motivation"
                  error={errors.motivation}
                  className="sm:col-span-2"
                >
                  <textarea
                    id="seller-motivation"
                    name="motivation"
                    required
                    rows={3}
                    placeholder="Share what motivates you to join the Bechedaw seller community..."
                    value={values.motivation}
                    onChange={(event) => setField("motivation", event.target.value)}
                    aria-invalid={errors.motivation ? true : undefined}
                    aria-describedby={errors.motivation ? "seller-motivation-error" : undefined}
                    className={cn(
                      fieldClass(Boolean(errors.motivation)),
                      "min-h-24 resize-y py-3 leading-6"
                    )}
                  />
                </FormField>
              </div>

              <button
                type="submit"
                className="mt-5 inline-flex h-12 w-full items-center justify-center rounded bg-burgundy px-6 text-[15px] font-semibold text-white transition-colors hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 sm:w-auto"
              >
                Submit Application
              </button>
            </form>
          </>
        ) : (
          <div>
            <span className="flex size-11 items-center justify-center rounded-full bg-burgundy/10 text-burgundy">
              <Check className="size-5" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <h2
              id="seller-form-heading"
              ref={successHeadingRef}
              tabIndex={-1}
              className="mt-4 text-xl font-bold tracking-tight text-charcoal outline-none"
            >
              Application submitted
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-charcoal/65">
              Thanks, {firstName}. Your application is now pending review. We&apos;ll email you at{" "}
              <span className="font-medium text-charcoal">{values.email.trim()}</span> within
              24&ndash;48 hours.
            </p>
            <button
              type="button"
              onClick={editApplication}
              className="mt-6 inline-flex h-11 items-center justify-center rounded border border-burgundy/25 px-5 text-sm font-semibold text-burgundy transition-colors hover:border-burgundy/50 hover:bg-burgundy/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              Edit application
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

function FormField({
  label,
  htmlFor,
  error,
  className,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[13px] font-semibold leading-4 text-charcoal"
      >
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-xs font-medium leading-4 text-burgundy">
          {error}
        </p>
      )}
    </div>
  )
}
