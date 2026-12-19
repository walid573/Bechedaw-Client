import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminUsersManager } from "@/components/dashboard/admin-users-manager"

export default function AdminUsersPage() {
  return (
    <AdminShell>
      <AdminUsersManager />
    </AdminShell>
  )
}
