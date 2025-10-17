import { DashboardLayout } from "@/components/dashboard-layout"
import { PurchaseOrdersTable } from "@/components/purchase-orders-table"
import { PurchaseOrderStats } from "@/components/purchase-order-stats"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import Link from "next/link"
import { DatabaseSetup } from "@/components/database-setup"
import { checkDatabaseSetup } from "@/lib/database-utils"
import { headers } from "next/headers"

export default async function PurchaseOrdersPage() {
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
  const [suppliersRes, poRes] = await Promise.all([
    fetch(`${baseUrl}/api/suppliers`, { cache: "no-store" }),
    fetch(`${baseUrl}/api/purchase-orders`, { cache: "no-store" }),
  ])
  const { suppliers = [] } = await suppliersRes.json().catch(() => ({}))
  const { purchaseOrders = [] } = await poRes.json().catch(() => ({}))

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-balance">Purchase Orders</h1>
            <p className="text-muted-foreground text-pretty">Manage purchase orders and track deliveries</p>
          </div>
          <Button asChild>
            <Link href="/purchase-orders/create">
              <Plus className="h-4 w-4 mr-2" />
              Create Order
            </Link>
          </Button>
        </div>

        {/* Stats Overview */}
        <PurchaseOrderStats purchaseOrders={purchaseOrders || []} />

        {/* Purchase Orders Table */}
        <PurchaseOrdersTable purchaseOrders={purchaseOrders || []} suppliers={suppliers || []} />
      </div>
    </DashboardLayout>
  )
}
