import { DashboardLayout } from "@/components/dashboard-layout"
import { ProductForm } from "@/components/product-form"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { headers } from "next/headers"

async function getSuppliers() {
  try {
    const h = headers()
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${proto}://${host}`
    const response = await fetch(`${baseUrl}/api/suppliers`, { cache: "no-store" })

    if (!response.ok) {
      throw new Error("Failed to fetch suppliers")
    }

    const data = await response.json()
    return data.suppliers || []
  } catch (error) {
    console.error("Error fetching suppliers:", error)
    return []
  }
}

export default async function AddProductPage() {
  const suppliers = await getSuppliers()

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/products">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Products
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-balance">Add New Product</h1>
            <p className="text-muted-foreground text-pretty">Create a new product in your inventory</p>
          </div>
        </div>

        <ProductForm suppliers={suppliers} />
      </div>
    </DashboardLayout>
  )
}
