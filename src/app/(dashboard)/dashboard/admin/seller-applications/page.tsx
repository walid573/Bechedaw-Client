import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminSellerApplicationsManager } from "@/components/dashboard/admin-seller-applications-manager"

export default function AdminSellerApplicationsPage() {
  return (
    <AdminShell>
      <AdminSellerApplicationsManager />
    </AdminShell>
  )
}
