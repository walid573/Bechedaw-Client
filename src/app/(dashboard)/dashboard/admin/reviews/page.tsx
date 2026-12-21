import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminReviewsManager } from "@/components/dashboard/admin-reviews-manager"

export default function AdminReviewsPage() {
  return (
    <AdminShell>
      <AdminReviewsManager />
    </AdminShell>
  )
}
