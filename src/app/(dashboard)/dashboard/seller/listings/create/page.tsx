import { redirect } from "next/navigation"

/** Spec route alias: the create-listing form lives at /listing/create. */
export default function SellerCreateListingPage() {
  redirect("/listing/create")
}
