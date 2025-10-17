"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Bell, AlertTriangle, Package, CheckCircle, Eye, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Notification {
  id: string
  type: string
  title: string
  message: string
  is_read: boolean
  created_at: string
  products?: {
    name: string
    barcode: string
  }
}

interface NotificationsTableProps {
  notifications: Notification[]
}

export function NotificationsTable({ notifications: initialNotifications }: NotificationsTableProps) {
  const [notifications, setNotifications] = useState(initialNotifications)
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const { toast } = useToast()

  // Live updates via Server-Sent Events
  useEffect(() => {
    let es: EventSource | null = null
    let retryMs = 1000

    const connect = () => {
      // Use a relative path to ensure same-origin and avoid CORS in dev
      es = new EventSource(`/api/notifications/stream`)
      es.onopen = () => {
        retryMs = 1000 // reset backoff on success
      }
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as
            | { type: "created"; payload: any }
            | { type: "updated"; payload: any }
            | { type: "deleted"; payload: any }

          if (data.type === "created") {
            const n = data.payload
            setNotifications((prev) => {
              if (prev.some((p) => p.id === n.id)) return prev
              return [
                {
                  id: n.id,
                  type: n.type,
                  title: n.title,
                  message: n.message,
                  is_read: Boolean(n.is_read),
                  created_at: n.created_at,
                  products: n.products,
                },
                ...prev,
              ]
            })
          } else if (data.type === "updated") {
            const { id, is_read } = data.payload
            setNotifications((prev) => prev.map((p) => (p.id === id ? { ...p, is_read: Boolean(is_read) } : p)))
          } else if (data.type === "deleted") {
            const { id } = data.payload
            setNotifications((prev) => prev.filter((p) => p.id !== id))
          }
        } catch (e) {
          // ignore malformed messages (like ping/comments)
        }
      }
      es.onerror = () => {
        // Close and attempt reconnect with backoff
        try {
          es?.close()
        } catch {}
        es = null
        setTimeout(connect, Math.min(15000, retryMs))
        retryMs = Math.min(15000, retryMs * 2)
      }
    }

    // Initial fetch to ensure we have the latest data even if server-side props were empty/slow
    ;(async () => {
      try {
        const res = await fetch(`/api/notifications`, { cache: "no-store" })
        const json = await res.json().catch(() => ({ notifications: [] }))
        if (Array.isArray(json.notifications)) {
          setNotifications((prev) => {
            // Merge by id, prefer latest from server
            const map = new Map(prev.map((p) => [p.id, p]))
            for (const n of json.notifications) map.set(n.id, n)
            // Sort newest first by created_at
            return Array.from(map.values()).sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          })
        }
      } catch {}
    })()

    connect()
    return () => {
      try {
        es?.close()
      } catch {}
      es = null
    }
  }, [])

  // Filter notifications
  const filteredNotifications = notifications.filter((notification) => {
    const matchesSearch =
      notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notification.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (notification.products?.name && notification.products.name.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesType = typeFilter === "all" || notification.type === typeFilter
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "read" && notification.is_read) ||
      (statusFilter === "unread" && !notification.is_read)

    return matchesSearch && matchesType && matchesStatus
  })

  const getNotificationIcon = (type: string) => {
    switch (type) {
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

  const getNotificationBadge = (type: string) => {
    switch (type) {
      case "low_stock":
        return <Badge variant="secondary">Low Stock</Badge>
      case "auto_order":
        return <Badge variant="outline">Auto Order</Badge>
      case "expired":
        return <Badge variant="destructive">Expired</Badge>
      default:
        return <Badge variant="outline">General</Badge>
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

  const markAsRead = async (notificationId: string) => {
    try {
      const res = await fetch(`/api/notifications`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notificationId, is_read: true }),
      })
      if (!res.ok) throw new Error("Failed to update notification")

      setNotifications(notifications.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n)))

      toast({
        title: "Notification marked as read",
        description: "The notification has been marked as read.",
      })
    } catch (error) {
      console.error("Error marking notification as read:", error)
      toast({
        title: "Error",
        description: "Failed to mark notification as read.",
        variant: "destructive",
      })
    }
  }

  const deleteNotification = async (notificationId: string) => {
    try {
      const res = await fetch(`/api/notifications?id=${encodeURIComponent(notificationId)}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete notification")

      setNotifications(notifications.filter((n) => n.id !== notificationId))

      toast({
        title: "Notification deleted",
        description: "The notification has been deleted.",
      })
    } catch (error) {
      console.error("Error deleting notification:", error)
      toast({
        title: "Error",
        description: "Failed to delete notification.",
        variant: "destructive",
      })
    }
  }

  const markAllAsRead = async () => {
    try {
      const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id)

      if (unreadIds.length === 0) {
        toast({
          title: "No unread notifications",
          description: "All notifications are already marked as read.",
        })
        return
      }

      // Update all in parallel
      await Promise.all(
        unreadIds.map((id) =>
          fetch(`/api/notifications`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, is_read: true }),
          }),
        ),
      )

      setNotifications(notifications.map((n) => ({ ...n, is_read: true })))

      toast({
        title: "All notifications marked as read",
        description: `${unreadIds.length} notifications marked as read.`,
      })
    } catch (error) {
      console.error("Error marking all notifications as read:", error)
      toast({
        title: "Error",
        description: "Failed to mark all notifications as read.",
        variant: "destructive",
      })
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications ({filteredNotifications.length})
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                try {
                  const res = await fetch(`/api/notifications`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      type: "general",
                      title: "Test Notification",
                      message: `Created at ${new Date().toLocaleString()}`,
                    }),
                  })
                  if (!res.ok) throw new Error("Failed to create notification")
                  toast({ title: "Notification created", description: "A test notification was added." })
                } catch (e) {
                  toast({ title: "Error", description: "Could not create notification.", variant: "destructive" })
                }
              }}
            >
              + Add Test
            </Button>
            <Button variant="outline" size="sm" onClick={markAllAsRead}>
              <CheckCircle className="h-4 w-4 mr-2" />
              Mark All Read
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notifications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="low_stock">Low Stock</SelectItem>
              <SelectItem value="auto_order">Auto Order</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="general">General</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="unread">Unread</SelectItem>
              <SelectItem value="read">Read</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Notifications Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Notification</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredNotifications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No notifications found matching your criteria
                  </TableCell>
                </TableRow>
              ) : (
                filteredNotifications.map((notification) => (
                  <TableRow key={notification.id} className={!notification.is_read ? "bg-muted/50" : ""}>
                    <TableCell>
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-0.5">{getNotificationIcon(notification.type)}</div>
                        <div className="flex-1 min-w-0">
                          <div className={`font-medium ${!notification.is_read ? "font-semibold" : ""}`}>
                            {notification.title}
                          </div>
                          <div className="text-sm text-muted-foreground line-clamp-2">{notification.message}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{getNotificationBadge(notification.type)}</TableCell>
                    <TableCell>
                      {notification.products ? (
                        <div>
                          <div className="font-medium text-sm">{notification.products.name}</div>
                          <div className="text-xs text-muted-foreground">{notification.products.barcode}</div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">N/A</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{formatTime(notification.created_at)}</div>
                    </TableCell>
                    <TableCell>
                      {notification.is_read ? (
                        <Badge variant="outline">Read</Badge>
                      ) : (
                        <Badge variant="default">Unread</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {!notification.is_read && (
                          <Button variant="ghost" size="sm" onClick={() => markAsRead(notification.id)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => deleteNotification(notification.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
