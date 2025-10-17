import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Package } from "lucide-react"
import Link from "next/link"

interface Product {
  id: string
  name: string
  stock_quantity: number
  min_stock_level: number
  category: string
  location: string
}

interface LowStockAlertsProps {
  products: Product[]
}

export function LowStockAlerts({ products }: LowStockAlertsProps) {
  const criticalStock = products.filter((p) => p.stock_quantity === 0)
  const lowStock = products.filter((p) => p.stock_quantity > 0 && p.stock_quantity <= p.min_stock_level)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          Stock Alerts
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {criticalStock.length === 0 && lowStock.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">All products are well stocked!</p>
          </div>
        ) : (
          <>
            {/* Critical Stock (Out of Stock) */}
            {criticalStock.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-destructive mb-2">Out of Stock ({criticalStock.length})</h4>
                <div className="space-y-2">
                  {criticalStock.slice(0, 3).map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between p-2 bg-destructive/10 rounded-lg"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.location}</p>
                      </div>
                      <Badge variant="destructive" className="ml-2">
                        0 left
                      </Badge>
                    </div>
                  ))}
                  {criticalStock.length > 3 && (
                    <p className="text-xs text-muted-foreground text-center">+{criticalStock.length - 3} more items</p>
                  )}
                </div>
              </div>
            )}

            {/* Low Stock */}
            {lowStock.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-orange-600 mb-2">Low Stock ({lowStock.length})</h4>
                <div className="space-y-2">
                  {lowStock.slice(0, 3).map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between p-2 bg-orange-50 dark:bg-orange-950/20 rounded-lg"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.location}</p>
                      </div>
                      <Badge variant="secondary" className="ml-2">
                        {product.stock_quantity} left
                      </Badge>
                    </div>
                  ))}
                  {lowStock.length > 3 && (
                    <p className="text-xs text-muted-foreground text-center">+{lowStock.length - 3} more items</p>
                  )}
                </div>
              </div>
            )}

            <Button variant="outline" size="sm" className="w-full bg-transparent" asChild>
              <Link href="/inventory">View All Inventory</Link>
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}
