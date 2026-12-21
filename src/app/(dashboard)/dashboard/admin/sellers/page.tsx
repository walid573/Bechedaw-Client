import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminSellersManager } from "@/components/dashboard/admin-sellers-manager"

export default function AdminSellersPage() {
  return (
    <AdminShell>
      <AdminSellersManager />
    </AdminShell>
  )
}
