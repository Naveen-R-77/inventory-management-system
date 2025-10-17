"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FileText, Eye, Send, Check, X, Clock } from "lucide-react"
import Link from "next/link"

interface PurchaseOrder {
  id: string
  status: string
  total_amount: number
  order_date: string
  expected_delivery?: string
  suppliers: { name: string }
  purchase_order_items: Array<{
    quantity: number
    products: { name: string }
  }>
}

interface PurchaseOrdersOverviewProps {
  purchaseOrders: PurchaseOrder[]
}

export function PurchaseOrdersOverview({ purchaseOrders }: PurchaseOrdersOverviewProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        )
      case "sent":
        return (
          <Badge variant="default">
            <Send className="h-3 w-3 mr-1" />
            Sent
          </Badge>
        )
      case "received":
        return (
          <Badge variant="default" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
            <Check className="h-3 w-3 mr-1" />
            Received
          </Badge>
        )
      case "cancelled":
        return (
          <Badge variant="destructive">
            <X className="h-3 w-3 mr-1" />
            Cancelled
          </Badge>
        )
      case "auto_generated":
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            Auto Order
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Recent Purchase Orders
          </CardTitle>
          <Button asChild size="sm">
            <Link href="/purchase-orders">View All Orders</Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order Details</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Delivery</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchaseOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No purchase orders found
                  </TableCell>
                </TableRow>
              ) : (
                purchaseOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">PO-{order.id.slice(-8)}</div>
                        <div className="text-sm text-muted-foreground">{formatDate(order.order_date)}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{order.suppliers.name}</div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {order.purchase_order_items.reduce((sum, item) => sum + item.quantity, 0)} items
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {order.purchase_order_items.length} products
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">${order.total_amount.toFixed(2)}</div>
                    </TableCell>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell>
                      {order.expected_delivery ? (
                        <div className="text-sm">{formatDate(order.expected_delivery)}</div>
                      ) : (
                        <span className="text-muted-foreground text-sm">Not set</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/purchase-orders/${order.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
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
