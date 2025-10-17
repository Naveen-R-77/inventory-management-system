import { DashboardLayout } from "@/components/dashboard-layout"
import { ProductsOverview } from "@/components/products-overview"
import { InventoryStats } from "@/components/inventory-stats"
import { RecentActivity } from "@/components/recent-activity"
import { LowStockAlerts } from "@/components/low-stock-alerts"
import { headers } from "next/headers"

export default async function HomePage() {
  const h = headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${proto}://${host}`

  // Fetch dashboard data from internal API routes (MongoDB-backed)
  const [productsRes, statsRes, salesRes] = await Promise.all([
    fetch(`${baseUrl}/api/products`, { cache: "no-store" }),
    fetch(`${baseUrl}/api/dashboard/stats`, { cache: "no-store" }),
    fetch(`${baseUrl}/api/sales?limit=10`, { cache: "no-store" }),
  ])

  const [{ products = [] } = {}, { stats, lowStockProducts = [], recentNotifications = [] } = {}, { sales: recentSales = [] } = {}] =
    await Promise.all([productsRes.json().catch(() => ({})), statsRes.json().catch(() => ({})), salesRes.json().catch(() => ({}))])

  // Normalize products to match component expectations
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
        location: p.location ?? "",
        expiry_date: p.expiry_date ? new Date(p.expiry_date).toISOString() : undefined,
      }))
    : []

  // Normalize low stock products from stats API if present
  const lowStockSafe = Array.isArray(lowStockProducts)
    ? lowStockProducts.map((p: any) => ({
        id: p._id?.toString?.() ?? p.id ?? "",
        name: p.name ?? "",
        category: p.category ?? "Uncategorized",
        barcode: p.barcode ?? "",
        price: typeof p.price === "number" ? p.price : Number(p.price ?? 0),
        cost_price: typeof p.cost_price === "number" ? p.cost_price : Number(p.cost_price ?? 0),
        stock_quantity: typeof p.stock_quantity === "number" ? p.stock_quantity : Number(p.stock_quantity ?? 0),
        min_stock_level: typeof p.min_stock_level === "number" ? p.min_stock_level : Number(p.min_stock_level ?? 0),
        location: p.location ?? "",
        expiry_date: p.expiry_date ? new Date(p.expiry_date).toISOString() : undefined,
      }))
    : []

  // Normalize notifications to expected shape
  const notificationsSafe = Array.isArray(recentNotifications)
    ? recentNotifications.map((n: any) => ({
        id: n._id?.toString?.() ?? n.id ?? "",
        type: n.type ?? "info",
        title: n.title ?? "",
        message: n.message ?? "",
        created_at: (n.created_at ? new Date(n.created_at) : new Date()).toISOString(),
      }))
    : []

  // Normalize recent sales to expected shape for RecentActivity (expects sale_items with products.name)
  const recentSalesSafe = Array.isArray(recentSales)
    ? recentSales.map((s: any) => ({
        id: s._id?.toString?.() ?? s.id ?? "",
        total_amount: typeof s.total_amount === "number" ? s.total_amount : Number(s.total_amount ?? 0),
        payment_method: s.payment_method ?? "",
        created_at: (s.created_at ? new Date(s.created_at) : new Date()).toISOString(),
        sale_items: Array.isArray(s.items)
          ? s.items.map((it: any) => ({
              quantity: Number(it.quantity ?? 0),
              products: { name: it.product_name ?? "" },
            }))
          : Array.isArray(s.sale_items)
            ? s.sale_items
            : [],
      }))
    : []

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-balance">Smart Supermarket Dashboard</h1>
            <p className="text-muted-foreground text-pretty">
              Manage your inventory, track sales, and monitor stock levels in real-time
            </p>
          </div>
        </div>

        {/* Stats Overview */}
        <InventoryStats products={productsSafe} />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Products Overview - Takes 2 columns */}
          <div className="lg:col-span-2">
            <ProductsOverview products={productsSafe} />
          </div>

          {/* Sidebar Content */}
          <div className="flex flex-col gap-6">
            <LowStockAlerts products={lowStockSafe} />
            <RecentActivity notifications={notificationsSafe} recentSales={recentSalesSafe} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
