import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminOrdersManager } from "@/components/dashboard/admin-orders-manager"

export default function AdminOrdersPage() {
  return (
    <AdminShell>
      <AdminOrdersManager />
    </AdminShell>
  )
}
