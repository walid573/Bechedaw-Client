import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ShieldAlert } from "lucide-react"
import { DashboardError } from "@/components/dashboard/dashboard-error"
import { SellerListingEdit } from "@/components/dashboard/seller-listing-edit"
import { SellerShell } from "@/components/dashboard/seller-shell"
import { getSellerListingForEdit } from "@/lib/data/seller-listing"
import { getSellerProfile } from "@/lib/data/seller-profile"

export const metadata: Metadata = {
  title: "Edit Listing - Seller Hub - Bechedaw",
  description: "Update the details, photos and price of one of your Bechedaw listings.",
}

export default async function EditSellerListingPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const [profileResponse, listingResult] = await Promise.all([
    getSellerProfile(),
    getSellerListingForEdit(id),
  ])

  if (!profileResponse.success) {
    return <DashboardError message={profileResponse.message} />
  }

  const { profile } = profileResponse.data

  // A missing listing and another seller's pending/rejected listing both come
  // back as 404 from the backend, which is the intended privacy behaviour.
  if (listingResult.status === 404) {
    notFound()
  }

  // Invalid ids are rejected before the request is even made.
  if (listingResult.status === 400 && !listingResult.body.success) {
    notFound()
  }

  if (!listingResult.body.success) {
    return <DashboardError message={listingResult.body.message} />
  }

  const listing = listingResult.body.data

  // Defence in depth: the owner check also runs on PATCH in Express, but never
  // render an editable form for a listing the signed-in seller does not own.
  if (listing.sellerId !== profile.id) {
    return (
      <SellerShell profile={profile}>
        <div className="mx-auto max-w-md rounded-2xl border border-burgundy/15 bg-white p-8 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy">
            <ShieldAlert className="size-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-lg font-semibold text-charcoal">
            You can&apos;t edit this listing
          </h1>
          <p className="mt-2 text-sm leading-6 text-charcoal/65">
            This listing belongs to another seller. Only the seller who created a
            listing can manage it.
          </p>
          <Link
            href="/dashboard/seller/listings"
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to My Listings
          </Link>
        </div>
      </SellerShell>
    )
  }

  return (
    <SellerShell profile={profile}>
      <SellerListingEdit listing={listing} />
    </SellerShell>
  )
}
