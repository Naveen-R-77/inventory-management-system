import { DashboardLayout } from "@/components/dashboard-layout"
import { ProductsTable } from "@/components/products-table"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import Link from "next/link"
import { headers } from "next/headers"

async function getProducts() {
  try {
    const h = headers()
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${proto}://${host}`
    const response = await fetch(`${baseUrl}/api/products`, { cache: "no-store" })

    if (!response.ok) {
      throw new Error("Failed to fetch products")
    }

    const data = await response.json()
    return data.products || []
  } catch (error) {
    console.error("Error fetching products:", error)
    return []
  }
}

export default async function ProductsPage() {
  const products = await getProducts()

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-balance">Products Management</h1>
            <p className="text-muted-foreground text-pretty">Add, edit, and manage all your products in one place</p>
          </div>
          <Button asChild>
            <Link href="/products/add">
              <Plus className="h-4 w-4 mr-2" />
              Add New Product
            </Link>
          </Button>
        </div>

        <ProductsTable products={products} />
      </div>
    </DashboardLayout>
  )
}
