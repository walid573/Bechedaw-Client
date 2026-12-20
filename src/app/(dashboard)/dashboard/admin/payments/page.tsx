import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminPaymentsManager } from "@/components/dashboard/admin-payments-manager"

export default function AdminPaymentsPage() {
  return (
    <AdminShell>
      <AdminPaymentsManager />
    </AdminShell>
  )
}
