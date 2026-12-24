import { redirect } from "next/navigation"

/** Spec route alias: the about page lives at /about. */
export default function AboutUsPage() {
  redirect("/about")
}
