"use client"

import * as React from "react"
import { isValidEmail } from "@/lib/auth"
import { cn } from "@/lib/utils"

const inputClass =
  "w-full rounded-lg border border-charcoal/15 bg-warm-ivory/50 px-4 py-2.5 text-base text-charcoal outline-none transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-charcoal/40 focus:border-burgundy focus:bg-white focus:ring-2 focus:ring-burgundy/15 aria-[invalid=true]:border-burgundy"

const labelClass = "mb-1.5 block text-sm font-medium text-charcoal"

interface FormValues {
  name: string
  email: string
  subject: string
  message: string
}

type FormErrors = Partial<Record<keyof FormValues, string>>

const emptyValues: FormValues = { name: "", email: "", subject: "", message: "" }

export function ContactForm() {
  const [values, setValues] = React.useState<FormValues>(emptyValues)
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [mailtoHref, setMailtoHref] = React.useState<string | null>(null)

  function update(field: keyof FormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
    setMailtoHref(null)
  }

  function validate(): FormErrors {
    const next: FormErrors = {}
    if (values.name.trim().length < 2) next.name = "Enter your name."
    if (!values.email.trim()) next.email = "Enter your email address."
    else if (!isValidEmail(values.email)) next.email = "Enter a valid email address."
    if (values.message.trim().length < 10) next.message = "Tell us a little more (at least 10 characters)."
    return next
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      window.requestAnimationFrame(() => {
        const firstInvalid = document.querySelector<HTMLElement>("#contact-form [aria-invalid='true']")
        firstInvalid?.focus()
      })
      return
    }

    const subject = values.subject.trim() || `Message from ${values.name.trim()}`
    const body = `${values.message.trim()}\n\n— ${values.name.trim()} (${values.email.trim()})`
    const href = `mailto:support@bechedaw.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setMailtoHref(href)
    window.location.href = href
  }

  return (
    <form id="contact-form" noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={labelClass}>
            Your name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Tasnim Rahman"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            className={inputClass}
          />
          {errors.name && (
            <p id="contact-name-error" className="mt-1.5 text-[13px] font-medium text-burgundy">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-email" className={labelClass}>
            Email address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            className={inputClass}
          />
          {errors.email && (
            <p id="contact-email-error" className="mt-1.5 text-[13px] font-medium text-burgundy">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className={labelClass}>
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          placeholder="Question about a listing"
          value={values.subject}
          onChange={(event) => update("subject", event.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="contact-message" className={labelClass}>
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          placeholder="How can we help?"
          value={values.message}
          onChange={(event) => update("message", event.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          className={cn(inputClass, "resize-y leading-6")}
        />
        {errors.message && (
          <p id="contact-message-error" className="mt-1.5 text-[13px] font-medium text-burgundy">
            {errors.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] leading-5 text-charcoal/60">
          This opens your email app with the message ready to send.
        </p>
        <button
          type="submit"
          className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-burgundy px-7 text-sm font-semibold text-white transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
        >
          Send message
        </button>
      </div>

      {mailtoHref && (
        <p
          role="status"
          className="rounded-xl bg-warm-ivory px-4 py-3 text-sm leading-6 text-charcoal/70"
        >
          Your email app should open with the message ready. If it didn&apos;t,{" "}
          <a
            href={mailtoHref}
            className="rounded font-semibold text-burgundy underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
          >
            open the email draft
          </a>
          .
        </p>
      )}
    </form>
  )
}
