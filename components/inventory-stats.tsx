import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, AlertTriangle, TrendingUp, DollarSign } from "lucide-react"

interface Product {
  id: string
  name: string
  stock_quantity: number
  price: number
  cost_price: number
  min_stock_level: number
  category: string
}

interface InventoryStatsProps {
  products: Product[]
}

export function InventoryStats({ products }: InventoryStatsProps) {
  const totalProducts = products.length
  const lowStockProducts = products.filter((p) => p.stock_quantity <= p.min_stock_level).length
  const totalValue = products.reduce((sum, p) => sum + p.stock_quantity * p.cost_price, 0)
  const categories = new Set(products.map((p) => p.category)).size
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })

  const stats = [
    {
      title: "Total Products",
      value: totalProducts.toLocaleString(),
      icon: Package,
      description: "Active products in inventory",
    },
    {
      title: "Low Stock Items",
      value: lowStockProducts.toString(),
      icon: AlertTriangle,
      description: "Products below minimum level",
      variant: lowStockProducts > 0 ? "destructive" : "default",
    },
    {
      title: "Inventory Value",
      value: inr.format(totalValue),
      icon: DollarSign,
      description: "Total cost value of stock",
    },
    {
      title: "Categories",
      value: categories.toString(),
      icon: TrendingUp,
      description: "Product categories managed",
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon
        return (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <Icon
                className={`h-4 w-4 ${stat.variant === "destructive" ? "text-destructive" : "text-muted-foreground"}`}
              />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${stat.variant === "destructive" ? "text-destructive" : ""}`}>
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
