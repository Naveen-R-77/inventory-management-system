import { getCurrentUser } from "@/lib/auth"
import { getDatabase } from "@/lib/mongodb"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export const dynamic = "force-dynamic"

export default async function SupplierPortalPage() {
  const user = await getCurrentUser()
  if (!user || user.role !== "supplier") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Unauthorized</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Please login as a supplier to access the portal.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const db = await getDatabase()
  const supplierId = user.supplier_id ?? null
  const query = supplierId ? { supplier_id: supplierId } : {}
  const purchaseOrders = await db
    .collection("purchase_orders")
    .find(query)
    .sort({ order_date: -1 })
    .limit(50)
    .toArray()

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <h1 className="text-2xl font-bold">Welcome, {user.name || user.email}</h1>
        <Card>
          <CardHeader>
            <CardTitle>Your Purchase Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {purchaseOrders.length === 0 ? (
                <div className="text-sm text-muted-foreground">No purchase orders yet.</div>
              ) : (
                purchaseOrders.map((po: any) => (
                  <div key={String(po._id)} className="p-3 border rounded-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">PO-{String(po._id).slice(-8)}</div>
                        <div className="text-xs text-muted-foreground">{new Date(po.order_date).toLocaleString()}</div>
                      </div>
                      <Badge variant={po.status === "pending" ? "secondary" : "default"}>{po.status}</Badge>
                    </div>
                    <div className="text-sm mt-2">
                      {Array.isArray(po.purchase_order_items)
                        ? po.purchase_order_items.reduce((sum: number, it: any) => sum + Number(it.quantity ?? 0), 0)
                        : 0}{" "}
                      items • Total ${Number(po.total_amount ?? 0).toFixed(2)}
                    </div>
                    {po.status === "pending" && (
                      <div className="mt-3 flex gap-2">
                        <form
                          action={async () => {
                            "use server"
                            await fetch(`${process.env.NEXT_PUBLIC_APP_URL || ""}/api/purchase-orders/confirm`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: String(po._id), action: "confirm" }),
                            })
                          }}
                        >
                          <button className="px-3 py-1 rounded bg-green-600 text-white text-sm">Confirm</button>
                        </form>
                        <form
                          action={async () => {
                            "use server"
                            await fetch(`${process.env.NEXT_PUBLIC_APP_URL || ""}/api/purchase-orders/confirm`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: String(po._id), action: "reject" }),
                            })
                          }}
                        >
                          <button className="px-3 py-1 rounded bg-red-600 text-white text-sm">Reject</button>
                        </form>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}


