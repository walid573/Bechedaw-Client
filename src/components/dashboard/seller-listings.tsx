"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CircleX,
  Clock3,
  Eye,
  MapPin,
  Package,
  Pencil,
  Plus,
  Search,
  SearchX,
  Trash2,
  X,
} from "lucide-react"
import type {
  SellerListing,
  SellerListingStatus,
} from "@/lib/api/seller"
import { deleteSellerListing } from "@/lib/api/seller"
import { formatConditionLabel } from "@/lib/conditions"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"
import { DASHBOARD_DATA_MIN_HEIGHT } from "@/components/dashboard/dashboard-layout"
import { StatusPill } from "@/components/dashboard/status-pill"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "@/components/ui/toast"

type StatusFilter = "all" | SellerListingStatus

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "sold", label: "Sold" },
  { value: "rejected", label: "Rejected" },
  { value: "removed", label: "Removed" },
]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const primaryActionClass = cn(
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-[background-color,scale] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 focus-visible:ring-offset-warm-ivory",
)

const listedDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatListedDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "" : listedDateFormatter.format(date)
}

function ListingCard({ listing }: { listing: SellerListing }) {
  const router = useRouter()
  const [deleting, setDeleting] = React.useState(false)
  // Controlled dialog state: the confirm flow no longer depends on the
  // uncontrolled Base UI trigger, so a failed trigger can never silently
  // swallow the click.
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const listedOn = formatListedDate(listing.createdAt)
  const canViewPublicly = listing.status === "active" && listing.publicId !== null

  return (
    <li className="group flex h-full flex-col overflow-hidden rounded-2xl border border-burgundy/10 bg-white transition-[border-color,box-shadow,translate] duration-200 ease-out hover:-translate-y-0.5 hover:border-burgundy/20 hover:shadow-[0_20px_40px_-28px_rgba(112,45,60,0.5)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-warm-ivory">
        <Image
          src={listing.image}
          alt={listing.imageAlt}
          fill
          sizes="(min-width: 1280px) 360px, (min-width: 640px) 50vw, 100vw"
          unoptimized={listing.image.toLowerCase().endsWith(".svg")}
          className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 rounded-full bg-white/95 p-1 shadow-[0_8px_20px_-10px_rgba(41,35,38,0.5)] backdrop-blur-sm">
          <StatusPill status={listing.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h2 className="text-[15px] font-semibold leading-snug tracking-tight text-charcoal">
          {listing.title}
        </h2>
        <p className="mt-1 text-xs font-medium text-charcoal/50">
          {listing.category}
          <span className="px-1 text-charcoal/25" aria-hidden="true">
            &middot;
          </span>
          {formatConditionLabel(listing.condition)}
        </p>

        <p className="mt-3 text-lg font-bold tracking-tight tabular-nums text-burgundy">
          {formatPrice(listing.price, listing.currency)}
        </p>

        <dl className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-charcoal/55">
          <div className="inline-flex items-center gap-1.5">
            <dt className="sr-only">Location</dt>
            <MapPin className="size-3.5 shrink-0 text-charcoal/35" aria-hidden="true" />
            <dd>{listing.location ?? "Location not set"}</dd>
          </div>
          {listedOn && (
            <div className="inline-flex items-center gap-1.5">
              <dt className="sr-only">Listed on</dt>
              <CalendarDays className="size-3.5 shrink-0 text-charcoal/35" aria-hidden="true" />
              <dd>Listed {listedOn}</dd>
            </div>
          )}
          {typeof listing.views === "number" && (
            <div className="inline-flex items-center gap-1.5">
              <dt className="sr-only">Views</dt>
              <Eye className="size-3.5 shrink-0 text-charcoal/35" aria-hidden="true" />
              <dd>{listing.views} view{listing.views === 1 ? "" : "s"}</dd>
            </div>
          )}
        </dl>

        <div className="mt-auto pt-4">
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-t border-burgundy/10 pt-3.5">
            {canViewPublicly ? (
              <Link
                href={`/listing/${listing.publicId}`}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-xl bg-burgundy px-3.5 text-xs font-semibold text-white shadow-[0_10px_20px_-14px_rgba(112,45,60,0.9)] transition-[background-color,scale] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98]",
                  focusRing,
                )}
              >
                View listing
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <p className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-charcoal/55">
                {listing.status === "pending" && (
                  <>
                    <Clock3 className="size-3.5 shrink-0 text-burgundy/60" aria-hidden="true" />
                    Awaiting admin approval
                  </>
                )}
                {listing.status === "sold" && (
                  <>
                    <BadgeCheck className="size-3.5 shrink-0 text-charcoal/40" aria-hidden="true" />
                    Sold — no longer public
                  </>
                )}
                {listing.status === "rejected" && (
                  <>
                    <CircleX className="size-3.5 shrink-0 text-burgundy/60" aria-hidden="true" />
                    {listing.rejectionReason ?? "Not approved — edit to resubmit"}
                  </>
                )}
                {listing.status === "removed" && (
                  <>
                    <CircleX className="size-3.5 shrink-0 text-charcoal/40" aria-hidden="true" />
                    Removed by an administrator
                  </>
                )}
              </p>
            )}

            {/* Sold listings are historical records and removed listings are final
                moderation outcomes — the backend rejects both, so neither is editable. */}
            {listing.status !== "sold" && listing.status !== "removed" && (
              <>
                <Link
                  href={`/dashboard/seller/listings/${listing.id}/edit`}
                  aria-label={`Edit ${listing.title}`}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-burgundy/20 bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors duration-150 hover:border-burgundy/40 hover:bg-warm-ivory hover:text-burgundy",
                    focusRing,
                  )}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Edit
                </Link>

                <AlertDialog
                  open={deleteOpen}
                  onOpenChange={setDeleteOpen}
                >
                  <AlertDialogTrigger
                    render={
                      <button
                        type="button"
                        aria-label={`Delete ${listing.title}`}
                        disabled={deleting}
                        onClick={() => setDeleteOpen(true)}
                        className={cn(
                          "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-burgundy/20 bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors duration-150 hover:border-burgundy/40 hover:bg-warm-ivory hover:text-burgundy disabled:cursor-not-allowed disabled:opacity-50",
                          focusRing,
                        )}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    }
                  />
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {listing.title} will be permanently removed. This action
                          cannot be undone. Listings with orders, payments, or
                          reviews cannot be deleted.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={async () => {
                            if (deleting) return // Prevent duplicate requests
                            setDeleting(true)
                            try {
                              const res = await deleteSellerListing(listing.id)
                              if (res.body.success) {
                                toast.add({
                                  title: "Listing deleted",
                                  description: `${listing.title} has been removed.`,
                                  type: "success",
                                })
                                // Re-run the server component so the Seller Hub
                                // list reflects the deletion.
                                router.refresh()
                              } else {
                                toast.add({
                                  title: "Deletion failed",
                                  description: res.body.message,
                                  type: "error",
                                })
                              }
                            } finally {
                              setDeleting(false)
                            }
                          }}
                          disabled={deleting}
                          className="bg-burgundy text-white hover:bg-burgundy/90 disabled:opacity-50"
                        >
                          {deleting ? "Deleting..." : "Delete Listing"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
              </>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

export function SellerListings({ listings }: { listings: SellerListing[] }) {
  const [status, setStatus] = React.useState<StatusFilter>("all")
  const [query, setQuery] = React.useState("")
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  const statusCounts = React.useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: listings.length,
      active: 0,
      pending: 0,
      sold: 0,
      rejected: 0,
      removed: 0,
    }
    for (const listing of listings) counts[listing.status] += 1
    return counts
  }, [listings])

  const visibleTabs = React.useMemo(
    () => STATUS_TABS.filter((tab) => tab.value === "all" || statusCounts[tab.value] > 0),
    [statusCounts],
  )

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return listings.filter((listing) => {
      if (status !== "all" && listing.status !== status) return false
      if (!q) return true
      return `${listing.title} ${listing.category} ${listing.location ?? ""}`
        .toLowerCase()
        .includes(q)
    })
  }, [listings, status, query])

  const hasActiveFilters = status !== "all" || query.trim().length > 0

  function clearFilters() {
    setStatus("all")
    setQuery("")
    searchInputRef.current?.focus()
  }

  return (
    <div className="space-y-6">
      {/* Page heading + primary action */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px] sm:leading-tight">
            My Listings
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-charcoal/60">
            Track approvals, check what&apos;s live and keep your storefront up to date.
          </p>
        </div>
        <Link href="/listing/create" className={cn(primaryActionClass, "self-start sm:self-auto")}>
          <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
          Create Listing
        </Link>
      </header>

      {/* Status filters + search */}
      <section
        aria-label="Filter listings"
        className="rounded-2xl border border-burgundy/10 bg-white p-3 sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter by status"
            className="flex flex-wrap gap-1.5"
          >
            {visibleTabs.map((tab) => {
              const active = status === tab.value
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(tab.value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-[background-color,color,box-shadow,scale] duration-150 ease-out active:scale-[0.98]",
                    focusRing,
                    active
                      ? "bg-burgundy text-white shadow-[0_10px_20px_-14px_rgba(112,45,60,0.95)]"
                      : "bg-warm-ivory/80 text-charcoal/65 hover:bg-warm-ivory hover:text-burgundy",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none",
                      active ? "bg-white/15 text-white" : "bg-charcoal/5 text-charcoal/55",
                    )}
                  >
                    {statusCounts[tab.value]}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="relative w-full lg:w-64 lg:shrink-0">
            <label htmlFor="listing-search" className="sr-only">
              Search your listings
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-charcoal/40"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="listing-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title, category…"
              autoComplete="off"
              className="h-10 w-full rounded-xl border border-burgundy/10 bg-warm-ivory/50 pl-9 pr-9 text-sm text-charcoal outline-none transition-colors duration-150 placeholder:text-charcoal/40 hover:border-burgundy/20 focus:border-burgundy/40 focus:bg-white focus:ring-2 focus:ring-burgundy/10 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("")
                  searchInputRef.current?.focus()
                }}
                aria-label="Clear search"
                className={cn(
                  "absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-charcoal/45 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Result meta */}
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="text-xs font-medium text-charcoal/55">
          Showing <span className="font-semibold text-charcoal">{filtered.length}</span> of{" "}
          {listings.length} {listings.length === 1 ? "listing" : "listings"}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className={cn(
              "-my-1 inline-flex h-8 items-center rounded-lg px-2 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-white",
              focusRing,
            )}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Listings grid / empty states — stable height keeps the grid from collapsing */}
      <div className={DASHBOARD_DATA_MIN_HEIGHT}>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-burgundy/20 bg-white px-6 py-14 text-center">
          <span
            className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy"
            aria-hidden="true"
          >
            {listings.length === 0 ? (
              <Package className="size-5" />
            ) : (
              <SearchX className="size-5" />
            )}
          </span>
          <h2 className="mt-4 text-base font-semibold tracking-tight text-charcoal">
            {listings.length === 0 ? "No listings yet" : "No listings match your filters"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-charcoal/55">
            {listings.length === 0
              ? "Create your first listing and it will appear here while it waits for approval."
              : `Try a different search or clear the filters to see all ${listings.length} listings.`}
          </p>
          {listings.length === 0 ? (
            <Link href="/listing/create" className={cn(primaryActionClass, "mt-5")}>
              <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
              Create Listing
            </Link>
          ) : (
            <button
              type="button"
              onClick={clearFilters}
              className={cn(
                "mt-5 inline-flex h-10 items-center justify-center rounded-xl border border-burgundy/15 bg-white px-4 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-warm-ivory",
                focusRing,
              )}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <ul
          aria-label="Your listings"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {filtered.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </ul>
      )}
      </div>
    </div>
  )
}
