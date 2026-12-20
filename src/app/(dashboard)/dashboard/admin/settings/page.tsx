import { AdminShell } from "@/components/dashboard/admin-shell"
import { AdminProfileSettings } from "@/components/dashboard/admin-profile-settings"

export default function AdminSettingsPage() {
  return (
    <AdminShell>
      <AdminProfileSettings />
    </AdminShell>
  )
}
