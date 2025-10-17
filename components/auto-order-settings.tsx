"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Settings, Zap, Package, AlertTriangle } from "lucide-react"
import { useState } from "react"

interface AutoOrder {
  id: string
  status: string
  total_amount: number
  created_at: string
  suppliers: { name: string }
  purchase_order_items: Array<{
    quantity: number
    products: { name: string }
  }>
}

interface AutoOrderSettingsProps {
  autoOrders: AutoOrder[]
}

export function AutoOrderSettings({ autoOrders }: AutoOrderSettingsProps) {
  const [autoOrderEnabled, setAutoOrderEnabled] = useState(true)
  const [emailNotifications, setEmailNotifications] = useState(true)

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  return (
    <div className="space-y-6">
      {/* Auto-Order Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Auto-Order Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Enable Auto-Ordering</div>
              <div className="text-sm text-muted-foreground">Automatically create orders when stock is low</div>
            </div>
            <Switch checked={autoOrderEnabled} onCheckedChange={setAutoOrderEnabled} />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Email Notifications</div>
              <div className="text-sm text-muted-foreground">Send email alerts to suppliers</div>
            </div>
            <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
          </div>

          <div className="pt-4 border-t">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-orange-600">25</div>
                <div className="text-xs text-muted-foreground">Reorder Level</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600">200</div>
                <div className="text-xs text-muted-foreground">Order Quantity</div>
              </div>
            </div>
          </div>

          <Button variant="outline" size="sm" className="w-full bg-transparent">
            <Settings className="h-4 w-4 mr-2" />
            Configure Settings
          </Button>
        </CardContent>
      </Card>

      {/* Recent Auto Orders */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Recent Auto Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            {autoOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No automatic orders yet</p>
                <p className="text-xs mt-1">Orders will appear when stock runs low</p>
              </div>
            ) : (
              <div className="space-y-3">
                {autoOrders.map((order) => (
                  <div key={order.id} className="p-3 border rounded-lg bg-card">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-sm">PO-{order.id.slice(-8)}</h4>
                          <Badge
                            variant="outline"
                            className="text-xs bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                          >
                            <Zap className="h-3 w-3 mr-1" />
                            Auto
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{order.suppliers.name}</p>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-sm">${order.total_amount.toFixed(2)}</div>
                        <div className="text-xs text-muted-foreground">{formatTime(order.created_at)}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-xs text-muted-foreground">
                        {order.purchase_order_items.reduce((sum, item) => sum + item.quantity, 0)} items
                      </div>
                      <Badge variant={order.status === "pending" ? "secondary" : "default"} className="text-xs">
                        {order.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Low Stock Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-2 bg-orange-50 dark:bg-orange-950/20 rounded">
              <div>
                <div className="font-medium text-sm">Potato Chips</div>
                <div className="text-xs text-muted-foreground">15 units left</div>
              </div>
              <Badge variant="secondary" className="text-xs">
                Low Stock
              </Badge>
            </div>

            <div className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-950/20 rounded">
              <div>
                <div className="font-medium text-sm">Chocolate Bars</div>
                <div className="text-xs text-muted-foreground">8 units left</div>
              </div>
              <Badge variant="destructive" className="text-xs">
                Critical
              </Badge>
            </div>

            <Button variant="outline" size="sm" className="w-full bg-transparent">
              View All Low Stock Items
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
