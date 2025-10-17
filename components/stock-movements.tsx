import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { TrendingUp, TrendingDown, RotateCcw, AlertTriangle, Package } from "lucide-react"

interface StockMovement {
  id: string
  movement_type: string
  quantity: number
  reference_type?: string
  notes?: string
  created_at: string
  products?: {
    name: string
    barcode: string
  }
}

interface StockMovementsProps {
  movements: StockMovement[]
}

export function StockMovements({ movements }: StockMovementsProps) {
  const getMovementIcon = (type: string) => {
    switch (type) {
      case "in":
        return <TrendingUp className="h-4 w-4 text-green-600" />
      case "out":
        return <TrendingDown className="h-4 w-4 text-red-600" />
      case "adjustment":
        return <RotateCcw className="h-4 w-4 text-blue-600" />
      case "expired":
        return <AlertTriangle className="h-4 w-4 text-orange-600" />
      default:
        return <Package className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getMovementBadge = (type: string, referenceType?: string) => {
    if (referenceType === "sale") {
      return (
        <Badge variant="default" className="text-xs">
          Sale
        </Badge>
      )
    }
    if (referenceType === "purchase") {
      return (
        <Badge variant="secondary" className="text-xs">
          Purchase
        </Badge>
      )
    }

    switch (type) {
      case "in":
        return (
          <Badge
            variant="default"
            className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
          >
            Stock In
          </Badge>
        )
      case "out":
        return (
          <Badge variant="default" className="text-xs bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
            Stock Out
          </Badge>
        )
      case "adjustment":
        return (
          <Badge variant="outline" className="text-xs">
            Adjustment
          </Badge>
        )
      case "expired":
        return (
          <Badge variant="destructive" className="text-xs">
            Expired
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-xs">
            Movement
          </Badge>
        )
    }
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  const getMovementDescription = (movement: StockMovement) => {
    const productName = movement.products?.name || "Unknown Product"
    const quantity = Math.abs(movement.quantity)

    if (movement.reference_type === "sale") {
      return `${quantity} units sold from ${productName}`
    }
    if (movement.reference_type === "purchase") {
      return `${quantity} units received for ${productName}`
    }
    if (movement.movement_type === "expired") {
      return `${quantity} units of ${productName} marked as expired`
    }
    if (movement.movement_type === "adjustment") {
      return `Stock adjusted by ${movement.quantity > 0 ? "+" : ""}${movement.quantity} for ${productName}`
    }

    return movement.notes || `${movement.movement_type} movement for ${productName}`
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          Recent Stock Movements
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-80">
          {movements.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No recent stock movements</p>
            </div>
          ) : (
            <div className="space-y-3">
              {movements.map((movement) => (
                <div key={movement.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="flex-shrink-0 mt-0.5">{getMovementIcon(movement.movement_type)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">
                        {movement.quantity > 0 ? "+" : ""}
                        {movement.quantity}
                      </span>
                      {getMovementBadge(movement.movement_type, movement.reference_type)}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{getMovementDescription(movement)}</p>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-xs text-muted-foreground">{formatTime(movement.created_at)}</p>
                      {movement.products?.barcode && (
                        <code className="text-xs bg-background px-1 rounded">{movement.products.barcode}</code>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
