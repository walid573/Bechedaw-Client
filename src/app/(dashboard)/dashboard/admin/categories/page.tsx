import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminCategoriesManager } from "@/components/dashboard/admin-categories-manager"

export default function AdminCategoriesPage() {
  return (
    <AdminShell>
      <AdminCategoriesManager />
    </AdminShell>
  )
}
