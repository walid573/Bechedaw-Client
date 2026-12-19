import type { Metadata } from "next"
import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminOverview } from "@/components/dashboard/admin-overview"

export const metadata: Metadata = {
  title: "Admin Overview — Bechedaw",
  description: "Monitor and manage your Bechedaw marketplace.",
}

export default function AdminDashboard() {
  return (
    <AdminShell>
      <AdminOverview />
    </AdminShell>
  )
}
