"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Bell, ShoppingCart, Package, AlertTriangle } from "lucide-react"

interface Notification {
  id: string
  type: string
  title: string
  message: string
  created_at: string
}

interface Sale {
  id: string
  total_amount: number
  payment_method: string
  created_at: string
  sale_items: Array<{
    quantity: number
    products: {
      name: string
    }
  }>
}

interface RecentActivityProps {
  notifications: Notification[]
  recentSales: Sale[]
}

export function RecentActivity({ notifications, recentSales }: RecentActivityProps) {
  const [liveNotifications, setLiveNotifications] = useState<Notification[]>(notifications)
  const [liveSales, setLiveSales] = useState<Sale[]>(recentSales)
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })
  
  // Subscribe to live notification events
  useEffect(() => {
    // Use a relative path to ensure same-origin and avoid CORS in dev
    const es = new EventSource(`/api/notifications/stream`)

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as
          | { type: "created"; payload: any }
          | { type: "updated"; payload: any }
          | { type: "deleted"; payload: any }

        if (data.type === "created") {
          const n = data.payload
          setLiveNotifications((prev) => {
            if (prev.some((p) => p.id === n.id)) return prev
            return [
              {
                id: n.id,
                type: n.type,
                title: n.title,
                message: n.message,
                created_at: n.created_at,
              },
              ...prev,
            ]
          })
        } else if (data.type === "deleted") {
          const { id } = data.payload
          setLiveNotifications((prev) => prev.filter((p) => p.id !== id))
        }
      } catch {
        // ignore malformed messages
      }
    }

    return () => es.close()
  }, [])

  // Subscribe to live sales events
  useEffect(() => {
    // Use a relative path to ensure same-origin and avoid CORS in dev
    const es = new EventSource(`/api/sales/stream`)

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as { type: "created"; payload: any }
        if (data.type === "created") {
          const s = data.payload
          setLiveSales((prev) => [
            {
              id: s.id,
              total_amount: Number(s.total_amount ?? 0),
              payment_method: s.payment_method ?? "",
              created_at: s.created_at,
              sale_items: Array.isArray(s.sale_items) ? s.sale_items : [],
            },
            ...prev,
          ])
        }
      } catch {
        // ignore malformed messages
      }
    }

    return () => es.close()
  }, [])
  // Combine and sort activities by date
  const activities = [
    ...liveNotifications.map((n) => ({
      id: n.id,
      type: "notification" as const,
      title: n.title,
      description: n.message,
      time: new Date(n.created_at),
      notificationType: n.type,
    })),
    ...liveSales.map((s) => ({
      id: s.id,
      type: "sale" as const,
      title: `Sale - ${inr.format(s.total_amount)}`,
      description: `${s.sale_items.reduce((sum, item) => sum + item.quantity, 0)} items sold via ${s.payment_method}`,
      time: new Date(s.created_at),
    })),
  ]
    .sort((a, b) => b.time.getTime() - a.time.getTime())
    .slice(0, 8)

  const getActivityIcon = (activity: (typeof activities)[0]) => {
    if (activity.type === "sale") {
      return <ShoppingCart className="h-4 w-4 text-green-600" />
    }

    switch (activity.notificationType) {
      case "low_stock":
        return <AlertTriangle className="h-4 w-4 text-orange-600" />
      case "auto_order":
        return <Package className="h-4 w-4 text-blue-600" />
      case "expired":
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      default:
        return <Bell className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getActivityBadge = (activity: (typeof activities)[0]) => {
    if (activity.type === "sale") {
      return (
        <Badge variant="default" className="text-xs">
          Sale
        </Badge>
      )
    }

    switch (activity.notificationType) {
      case "low_stock":
        return (
          <Badge variant="secondary" className="text-xs">
            Low Stock
          </Badge>
        )
      case "auto_order":
        return (
          <Badge variant="outline" className="text-xs">
            Auto Order
          </Badge>
        )
      case "expired":
        return (
          <Badge variant="destructive" className="text-xs">
            Expiry
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-xs">
            Alert
          </Badge>
        )
    }
  }

  const formatTime = (date: Date) => {
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-80">
          {activities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No recent activity</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="flex-shrink-0 mt-0.5">{getActivityIcon(activity)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium truncate">{activity.title}</p>
                      {getActivityBadge(activity)}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{activity.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">{formatTime(activity.time)}</p>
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
