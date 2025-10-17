import { DashboardLayout } from "@/components/dashboard-layout"
import { BillingInterface } from "@/components/billing-interface"
import { DatabaseSetup } from "@/components/database-setup"
import { checkDatabaseSetup } from "@/lib/database-utils"
import { headers } from "next/headers"

export default async function BillingPage() {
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
  const res = await fetch(`${baseUrl}/api/products`, { cache: "no-store" })
  const { products = [] } = await res.json().catch(() => ({}))

  const productsSafe = Array.isArray(products)
    ? products
        .map((p: any) => ({
          id: p._id?.toString?.() ?? p.id ?? "",
          name: p.name ?? "",
          category: p.category ?? "Uncategorized",
          barcode: p.barcode ?? "",
          price: typeof p.price === "number" ? p.price : Number(p.price ?? 0),
          stock_quantity: typeof p.stock_quantity === "number" ? p.stock_quantity : Number(p.stock_quantity ?? 0),
          expiry_date: p.expiry_date ? new Date(p.expiry_date).toISOString() : undefined,
          location: p.location ?? "",
        }))
        .sort((a: any, b: any) => a.name.localeCompare(b.name))
    : []

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-balance">Billing & Scanner</h1>
          <p className="text-muted-foreground text-pretty">Scan products, process sales, and manage transactions</p>
        </div>

        <BillingInterface products={productsSafe} />
      </div>
    </DashboardLayout>
  )
}
