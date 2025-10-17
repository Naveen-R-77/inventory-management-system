import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Bell, AlertTriangle, Mail, CheckCircle } from "lucide-react"

interface Notification {
  id: string
  type: string
  is_read: boolean
  created_at: string
}

interface NotificationStatsProps {
  notifications: Notification[]
}

export function NotificationStats({ notifications }: NotificationStatsProps) {
  const totalNotifications = notifications.length
  const unreadNotifications = notifications.filter((n) => !n.is_read).length
  const lowStockAlerts = notifications.filter((n) => n.type === "low_stock").length
  const autoOrderAlerts = notifications.filter((n) => n.type === "auto_order").length

  const stats = [
    {
      title: "Total Notifications",
      value: totalNotifications.toString(),
      icon: Bell,
      description: "All system notifications",
    },
    {
      title: "Unread Alerts",
      value: unreadNotifications.toString(),
      icon: AlertTriangle,
      description: "Require attention",
      variant: unreadNotifications > 0 ? "destructive" : "default",
    },
    {
      title: "Low Stock Alerts",
      value: lowStockAlerts.toString(),
      icon: Mail,
      description: "Stock level warnings",
    },
    {
      title: "Auto Orders",
      value: autoOrderAlerts.toString(),
      icon: CheckCircle,
      description: "Automated order alerts",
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
