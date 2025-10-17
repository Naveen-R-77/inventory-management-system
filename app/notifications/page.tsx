import { DashboardLayout } from "@/components/dashboard-layout"
import { NotificationsTable } from "@/components/notifications-table"
import { EmailSettings } from "@/components/email-settings"
import { NotificationStats } from "@/components/notification-stats"
import { DatabaseSetup } from "@/components/database-setup"
import { checkDatabaseSetup } from "@/lib/database-utils"
import { headers } from "next/headers"

export default async function NotificationsPage() {
  const { isSetup } = await checkDatabaseSetup()

  if (!isSetup) {
    return (
      <DashboardLayout>
        <DatabaseSetup />
      </DashboardLayout>
    )
  }

  const h = headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  // Build base URL from current request to avoid mismatches with env during dev or preview deployments
  const baseUrl = `${proto}://${host}`
  const [notificationsRes, suppliersRes] = await Promise.all([
    fetch(`${baseUrl}/api/notifications`, { cache: "no-store" }),
    fetch(`${baseUrl}/api/suppliers`, { cache: "no-store" }),
  ])
  const [{ notifications = [] } = {}, { suppliers = [] } = {}] = await Promise.all([
    notificationsRes.json().catch(() => ({})),
    suppliersRes.json().catch(() => ({})),
  ])

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-balance">Notifications & Email System</h1>
            <p className="text-muted-foreground text-pretty">
              Manage notifications and automated email alerts to suppliers
            </p>
          </div>
        </div>

        {/* Stats Overview */}
        <NotificationStats notifications={notifications || []} />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Notifications Table - Takes 2 columns */}
          <div className="xl:col-span-2">
            <NotificationsTable notifications={notifications || []} />
          </div>

          {/* Email Settings Sidebar */}
          <div>
            <EmailSettings suppliers={suppliers || []} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
