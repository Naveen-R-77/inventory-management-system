import { DashboardLayout } from "@/components/dashboard-layout"
import { SalesStats } from "@/components/sales-stats"
import { SalesTable } from "@/components/sales-table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DatabaseSetup } from "@/components/database-setup"
import { checkDatabaseSetup } from "@/lib/database-utils"
import { headers } from "next/headers"

export default async function SalesPage() {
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
  const res = await fetch(`${baseUrl}/api/sales?limit=200`, { cache: "no-store" })
  const { sales = [] } = await res.json().catch(() => ({}))

  // Adapt to SalesTable shape (expects sale_items with products)
  const salesForTable = Array.isArray(sales)
    ? sales.map((s: any) => ({
        id: s._id?.toString?.() ?? s.id ?? "",
        total_amount: Number(s.total_amount ?? 0),
        payment_method: s.payment_method ?? "",
        customer_name: s.customer_name ?? "",
        customer_phone: s.customer_phone ?? "",
        created_at: (s.created_at ? new Date(s.created_at) : new Date()).toISOString(),
        sale_items: Array.isArray(s.items)
          ? s.items.map((it: any) => ({
              quantity: Number(it.quantity ?? 0),
              unit_price: Number(it.unit_price ?? 0),
              products: { name: it.product_name ?? "", barcode: it.product_barcode ?? "" },
            }))
          : [],
      }))
    : []

  // SalesStats needs an array of { total_amount, created_at }
  const salesForStats = salesForTable.map((s: any) => ({ total_amount: s.total_amount, created_at: s.created_at }))

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Sales Management</h1>
          <p className="text-muted-foreground text-pretty">Track sales performance and analyze transaction history</p>
        </div>

        {/* Sales Statistics */}
        <SalesStats sales={salesForStats} />

        {/* Sales Table */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Sales</CardTitle>
            <CardDescription>Complete transaction history with detailed item breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesTable sales={salesForTable} />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
