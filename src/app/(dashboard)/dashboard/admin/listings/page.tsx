import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminListingsManager } from "@/components/dashboard/admin-listings-manager"

export default function AdminListingsPage() {
  return (
    <AdminShell>
      <AdminListingsManager />
    </AdminShell>
  )
}
