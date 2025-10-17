import { DashboardLayout } from "@/components/dashboard-layout"
import { InventoryTable } from "@/components/inventory-table"
import { StockMovements } from "@/components/stock-movements"
import { ProductLocator } from "@/components/product-locator"
import { InventoryActions } from "@/components/inventory-actions"
import { DatabaseSetup } from "@/components/database-setup"
import { checkDatabaseSetup } from "@/lib/database-utils"
import { headers } from "next/headers"

export default async function InventoryPage() {
  const { isSetup } = await checkDatabaseSetup()

  if (!isSetup) {
    return (
      <DashboardLayout>
        <DatabaseSetup />
      </DashboardLayout>
    )
  }

  // Build absolute base URL for server-side fetches
  const h = headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${proto}://${host}`

  // Fetch products and recent sales (to derive simple stock movements)
  const [productsRes, salesRes] = await Promise.all([
    fetch(`${baseUrl}/api/products`, { cache: "no-store" }),
    fetch(`${baseUrl}/api/sales?limit=50`, { cache: "no-store" }),
  ])

  const [{ products = [] } = {}, { sales = [] } = {}] = await Promise.all([
    productsRes.json().catch(() => ({})),
    salesRes.json().catch(() => ({})),
  ])

  // Normalize products for components and compute categories
  const productsSafe = Array.isArray(products)
    ? products.map((p: any) => ({
        id: p._id?.toString?.() ?? p.id ?? "",
        name: p.name ?? "",
        category: p.category ?? "Uncategorized",
        barcode: p.barcode ?? "",
        price: typeof p.price === "number" ? p.price : Number(p.price ?? 0),
        cost_price: typeof p.cost_price === "number" ? p.cost_price : Number(p.cost_price ?? 0),
        stock_quantity: typeof p.stock_quantity === "number" ? p.stock_quantity : Number(p.stock_quantity ?? 0),
        min_stock_level: typeof p.min_stock_level === "number" ? p.min_stock_level : Number(p.min_stock_level ?? 0),
        reorder_level: typeof p.reorder_level === "number" ? p.reorder_level : Number(p.reorder_level ?? (p.min_stock_level ?? 0)),
        location: p.location ?? "",
        expiry_date: p.expiry_date ? new Date(p.expiry_date).toISOString() : undefined,
        suppliers: p.supplier ? { name: p.supplier.name ?? "" } : undefined,
        created_at: (p.created_at ? new Date(p.created_at) : new Date()).toISOString(),
        updated_at: (p.updated_at ? new Date(p.updated_at) : new Date()).toISOString(),
      }))
    : []

  const uniqueCategories = Array.from(new Set(productsSafe.map((c: any) => c.category).filter(Boolean)))

  // Derive basic stock movements from recent sales items (as stock out events)
  const movements = Array.isArray(sales)
    ? sales.flatMap((s: any) => {
        const createdAt = (s.created_at ? new Date(s.created_at) : new Date()).toISOString()
        const items = Array.isArray(s.items) ? s.items : []
        return items.map((it: any, idx: number) => ({
          id: `${s._id?.toString?.() ?? s.id ?? "sale"}-${idx}`,
          movement_type: "out",
          quantity: Number(it.quantity ?? 0),
          reference_type: "sale",
          notes: undefined as string | undefined,
          created_at: createdAt,
          products: { name: it.product_name ?? "", barcode: "" },
        }))
      })
    : []

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-balance">Inventory Tracking</h1>
            <p className="text-muted-foreground text-pretty">
              Monitor stock levels, track movements, and locate products in real-time
            </p>
          </div>
          <InventoryActions />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* Inventory Table - Takes 3 columns */}
          <div className="xl:col-span-3">
            <InventoryTable products={productsSafe} categories={uniqueCategories} />
          </div>

          {/* Sidebar Content */}
          <div className="flex flex-col gap-6">
            <ProductLocator products={productsSafe} />
            <StockMovements movements={movements} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
