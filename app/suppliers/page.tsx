import { DashboardLayout } from "@/components/dashboard-layout"
import { SuppliersTable } from "@/components/suppliers-table"
import { PurchaseOrdersOverview } from "@/components/purchase-orders-overview"
import { AutoOrderSettings } from "@/components/auto-order-settings"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import Link from "next/link"
import { DatabaseSetup } from "@/components/database-setup"
import { checkDatabaseSetup } from "@/lib/database-utils"
import { headers } from "next/headers"

export default async function SuppliersPage() {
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
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${proto}://${host}`
  const res = await fetch(`${baseUrl}/api/suppliers`, { cache: "no-store" })
  const { suppliers = [] } = await res.json().catch(() => ({}))
  const purchaseOrders: any[] = []
  const autoOrders: any[] = []

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-balance">Supplier Management</h1>
            <p className="text-muted-foreground text-pretty">
              Manage suppliers, purchase orders, and automated reordering
            </p>
          </div>
          <Button asChild>
            <Link href="/suppliers/add">
              <Plus className="h-4 w-4 mr-2" />
              Add Supplier
            </Link>
          </Button>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Suppliers Table - Takes 2 columns */}
          <div className="xl:col-span-2">
            <SuppliersTable suppliers={suppliers || []} />
          </div>

          {/* Sidebar Content */}
          <div className="flex flex-col gap-6">
            <AutoOrderSettings autoOrders={autoOrders || []} />
          </div>
        </div>

        {/* Purchase Orders Overview */}
        <PurchaseOrdersOverview purchaseOrders={purchaseOrders || []} />
      </div>
    </DashboardLayout>
  )
}
