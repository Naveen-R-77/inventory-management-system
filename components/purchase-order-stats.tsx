import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Clock, Check, Zap } from "lucide-react"

interface PurchaseOrder {
  id: string
  status: string
  total_amount: number
  created_at: string
}

interface PurchaseOrderStatsProps {
  purchaseOrders: PurchaseOrder[]
}

export function PurchaseOrderStats({ purchaseOrders }: PurchaseOrderStatsProps) {
  const totalOrders = purchaseOrders.length
  const pendingOrders = purchaseOrders.filter((po) => po.status === "pending").length
  const completedOrders = purchaseOrders.filter((po) => po.status === "received").length
  const autoOrders = purchaseOrders.filter((po) => po.status === "auto_generated").length
  const totalValue = purchaseOrders.reduce((sum, po) => sum + po.total_amount, 0)

  const stats = [
    {
      title: "Total Orders",
      value: totalOrders.toString(),
      icon: FileText,
      description: "All purchase orders",
    },
    {
      title: "Pending Orders",
      value: pendingOrders.toString(),
      icon: Clock,
      description: "Awaiting processing",
      variant: pendingOrders > 0 ? "secondary" : "default",
    },
    {
      title: "Completed Orders",
      value: completedOrders.toString(),
      icon: Check,
      description: "Successfully received",
    },
    {
      title: "Auto Orders",
      value: autoOrders.toString(),
      icon: Zap,
      description: "Automatically generated",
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
                className={`h-4 w-4 ${stat.variant === "secondary" ? "text-orange-600" : "text-muted-foreground"}`}
              />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${stat.variant === "secondary" ? "text-orange-600" : ""}`}>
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
