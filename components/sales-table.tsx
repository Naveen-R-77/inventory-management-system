"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Eye } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

interface SalesTableProps {
  sales: Array<{
    id: string
    total_amount: number
    payment_method: string
    customer_name?: string
    customer_phone?: string
    created_at: string
    sale_items: Array<{
      quantity: number
      unit_price: number
      products: {
        name: string
        barcode: string
      }
    }>
  }>
}

export function SalesTable({ sales }: SalesTableProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })

  const filteredSales = sales.filter(
    (sale) =>
      sale.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.payment_method.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sale.customer_name && sale.customer_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (sale.customer_phone && sale.customer_phone.includes(searchTerm)),
  )

  const getPaymentMethodColor = (method: string) => {
    switch (method.toLowerCase()) {
      case "cash":
        return "bg-green-100 text-green-800"
      case "card":
        return "bg-blue-100 text-blue-800"
      case "digital":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Search sales by ID, customer name, phone, or payment method..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sale ID</TableHead>
              <TableHead>Date & Time</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Payment Method</TableHead>
              <TableHead>Total Amount</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSales.map((sale) => (
              <TableRow key={sale.id}>
                <TableCell className="font-mono text-sm">{sale.id.slice(0, 8)}...</TableCell>
                <TableCell>{new Date(sale.created_at).toLocaleString()}</TableCell>
                <TableCell>
                  {sale.customer_name || sale.customer_phone ? (
                    <div className="text-sm">
                      {sale.customer_name && <div className="font-medium">{sale.customer_name}</div>}
                      {sale.customer_phone && <div className="text-muted-foreground">{sale.customer_phone}</div>}
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm">Walk-in</span>
                  )}
                </TableCell>
                <TableCell>{sale.sale_items.length} items</TableCell>
                <TableCell>
                  <Badge className={getPaymentMethodColor(sale.payment_method)}>{sale.payment_method}</Badge>
                </TableCell>
                <TableCell className="font-semibold">{inr.format(sale.total_amount)}</TableCell>
                <TableCell>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Sale Details - {sale.id.slice(0, 8)}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm font-medium">Date & Time</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(sale.created_at).toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm font-medium">Payment Method</p>
                            <Badge className={getPaymentMethodColor(sale.payment_method)}>{sale.payment_method}</Badge>
                          </div>
                        </div>

                        {(sale.customer_name || sale.customer_phone) && (
                          <div className="bg-muted/30 p-3 rounded-lg">
                            <h4 className="text-sm font-medium mb-2">Customer Information</h4>
                            <div className="grid grid-cols-2 gap-4">
                              {sale.customer_name && (
                                <div>
                                  <p className="text-sm font-medium">Name</p>
                                  <p className="text-sm text-muted-foreground">{sale.customer_name}</p>
                                </div>
                              )}
                              {sale.customer_phone && (
                                <div>
                                  <p className="text-sm font-medium">Mobile</p>
                                  <p className="text-sm text-muted-foreground">{sale.customer_phone}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div>
                          <p className="text-sm font-medium mb-2">Items Purchased</p>
                          <div className="border rounded-lg">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Product</TableHead>
                                  <TableHead>Barcode</TableHead>
                                  <TableHead>Quantity</TableHead>
                                  <TableHead>Unit Price</TableHead>
                                  <TableHead>Subtotal</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {sale.sale_items.map((item, index) => (
                                  <TableRow key={index}>
                                    <TableCell>{item.products.name}</TableCell>
                                    <TableCell className="font-mono text-sm">{item.products.barcode}</TableCell>
                                    <TableCell>{item.quantity}</TableCell>
                                    <TableCell>{inr.format(item.unit_price)}</TableCell>
                                    <TableCell>{inr.format(item.quantity * item.unit_price)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="flex justify-between items-center pt-4 border-t">
                          <span className="text-lg font-semibold">Total Amount:</span>
                          <span className="text-lg font-bold">{inr.format(sale.total_amount)}</span>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {filteredSales.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">No sales found matching your search criteria.</div>
      )}
    </div>
  )
}
