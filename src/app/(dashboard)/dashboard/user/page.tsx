import { redirect } from "next/navigation"

/** Spec route alias: the buyer dashboard lives at /dashboard/buyer. */
export default function UserDashboardPage() {
  redirect("/dashboard/buyer")
}
