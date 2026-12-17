import Link from "next/link"
import { cn } from "@/lib/utils"

interface LogoProps {
  className?: string
  showWordmark?: boolean
  variant?: "default" | "dark"
}

export function Logo({ className, showWordmark = true, variant = "default" }: LogoProps) {
  const isDark = variant === "dark"
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2 shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2",
        className
      )}
      aria-label="Bechedaw Home"
    >
      {isDark ? (
        <span className="relative flex items-center justify-center rounded-full bg-white p-1 shrink-0">
          <svg
            width="32"
            height="32"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="9" fill="#702D3C" />
            <path
              d="M10 11.5C10 10.6716 10.6716 10 11.5 10H17C19.2091 10 21 11.7909 21 14C21 15.1256 20.5352 16.1426 19.7875 16.8693C20.8226 17.5679 21.5 18.7544 21.5 20.1C21.5 22.2539 19.7539 24 17.6 24H11.5C10.6716 24 10 23.3284 10 22.5V11.5Z"
              fill="#FFF4EF"
            />
            <circle cx="22.5" cy="9.5" r="3" fill="#E9A18C" />
          </svg>
        </span>
      ) : (
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="32" height="32" rx="9" fill="#702D3C" />
          <path
            d="M10 11.5C10 10.6716 10.6716 10 11.5 10H17C19.2091 10 21 11.7909 21 14C21 15.1256 20.5352 16.1426 19.7875 16.8693C20.8226 17.5679 21.5 18.7544 21.5 20.1C21.5 22.2539 19.7539 24 17.6 24H11.5C10.6716 24 10 23.3284 10 22.5V11.5Z"
            fill="#FFF4EF"
          />
          <circle cx="22.5" cy="9.5" r="3" fill="#E9A18C" />
        </svg>
      )}
      {showWordmark && (
        <span className="text-base font-semibold text-charcoal tracking-tight">
          Bechedaw
        </span>
      )}
    </Link>
  )
}