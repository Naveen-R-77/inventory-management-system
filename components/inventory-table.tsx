"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Package, MapPin, Calendar, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Product {
  id: string
  name: string
  category: string
  barcode: string
  price: number
  cost_price: number
  stock_quantity: number
  min_stock_level: number
  reorder_level: number
  location: string
  expiry_date?: string
  suppliers?: { name: string }
  created_at: string
  updated_at: string
}

interface InventoryTableProps {
  products: Product[]
  categories: string[]
  initialSearchTerm?: string
}

export function InventoryTable({ products, categories, initialSearchTerm }: InventoryTableProps) {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm || "")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [stockFilter, setStockFilter] = useState("all")
  const [sortBy, setSortBy] = useState("name")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })
  const { toast } = useToast()

  const sendReorder = async (product: Product) => {
    try {
      if (typeof window !== "undefined") {
        const ok = window.confirm(`Send reorder email to supplier for ${product.name}?`)
        if (!ok) return
      }
      const res = await fetch(`/api/notifications/test-reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      })
      if (!res.ok) throw new Error("Failed to send reorder email")
      toast({
        title: "Reorder email sent",
        description: `Requested reorder email for ${product.name}`,
      })
    } catch (e) {
      toast({
        title: "Failed to send email",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      })
    }
  }

  const sendBulkReorder = async () => {
    try {
      if (typeof window !== "undefined") {
        const ok = window.confirm("Send reorder emails for all low-stock items?")
        if (!ok) return
      }
      const res = await fetch(`/api/notifications/bulk-reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
      if (!res.ok) throw new Error("Failed to send bulk reorder emails")
      const json = await res.json().catch(() => ({}))
      toast({
        title: "Bulk reorder complete",
        description: `Sent: ${json.sent ?? 0}, Failed: ${json.failed ?? 0}`,
      })
    } catch (e) {
      toast({
        title: "Failed to send bulk emails",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      })
    }
  }

  // Filter and sort products
  const filteredAndSortedProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.barcode.includes(searchTerm) ||
        product.location.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesCategory = categoryFilter === "all" || product.category === categoryFilter

      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "in-stock" && product.stock_quantity > product.min_stock_level) ||
        (stockFilter === "low-stock" &&
          product.stock_quantity <= product.min_stock_level &&
          product.stock_quantity > 0) ||
        (stockFilter === "out-of-stock" && product.stock_quantity === 0)

      return matchesSearch && matchesCategory && matchesStock
    })

    // Sort products
    filtered.sort((a, b) => {
      let aValue: any, bValue: any

      switch (sortBy) {
        case "name":
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
          break
        case "stock":
          aValue = a.stock_quantity
          bValue = b.stock_quantity
          break
        case "price":
          aValue = a.price
          bValue = b.price
          break
        case "category":
          aValue = a.category.toLowerCase()
          bValue = b.category.toLowerCase()
          break
        case "location":
          aValue = a.location.toLowerCase()
          bValue = b.location.toLowerCase()
          break
        default:
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
      }

      if (aValue < bValue) return sortOrder === "asc" ? -1 : 1
      if (aValue > bValue) return sortOrder === "asc" ? 1 : -1
      return 0
    })

    return filtered
  }, [products, searchTerm, categoryFilter, stockFilter, sortBy, sortOrder])

  const getStockStatus = (product: Product) => {
    if (product.stock_quantity === 0) {
      return { label: "Out of Stock", variant: "destructive" as const, color: "text-red-600" }
    }
    if (product.stock_quantity <= product.reorder_level) {
      return { label: "Critical", variant: "destructive" as const, color: "text-red-600" }
    }
    if (product.stock_quantity <= product.min_stock_level) {
      return { label: "Low Stock", variant: "secondary" as const, color: "text-orange-600" }
    }
    return { label: "In Stock", variant: "default" as const, color: "text-green-600" }
  }

  const isExpiringSoon = (expiryDate?: string) => {
    if (!expiryDate) return false
    const expiry = new Date(expiryDate)
    const today = new Date()
    const threeDaysFromNow = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000)
    return expiry <= threeDaysFromNow && expiry > today
  }

  const isExpired = (expiryDate?: string) => {
    if (!expiryDate) return false
    const expiry = new Date(expiryDate)
    const today = new Date()
    return expiry <= today
  }

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(field)
      setSortOrder("asc")
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Inventory Overview ({filteredAndSortedProducts.length} items)
          </CardTitle>
          <div>
            <Button variant="secondary" size="sm" onClick={sendBulkReorder}>
              Send Reorder Emails (Low Stock)
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Scan barcode or search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              autoFocus
            />
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={stockFilter} onValueChange={setStockFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Stock Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stock Levels</SelectItem>
              <SelectItem value="in-stock">In Stock</SelectItem>
              <SelectItem value="low-stock">Low Stock</SelectItem>
              <SelectItem value="out-of-stock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={`${sortBy}-${sortOrder}`}
            onValueChange={(value) => {
              const [field, order] = value.split("-")
              setSortBy(field)
              setSortOrder(order as "asc" | "desc")
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Sort By" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name-asc">Name (A-Z)</SelectItem>
              <SelectItem value="name-desc">Name (Z-A)</SelectItem>
              <SelectItem value="stock-asc">Stock (Low-High)</SelectItem>
              <SelectItem value="stock-desc">Stock (High-Low)</SelectItem>
              <SelectItem value="price-asc">Price (Low-High)</SelectItem>
              <SelectItem value="price-desc">Price (High-Low)</SelectItem>
              <SelectItem value="category-asc">Category (A-Z)</SelectItem>
              <SelectItem value="location-asc">Location (A-Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Inventory Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("name")}>
                  Product {sortBy === "name" && (sortOrder === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("category")}>
                  Category {sortBy === "category" && (sortOrder === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("stock")}>
                  Stock {sortBy === "stock" && (sortOrder === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("price")}>
                  Price {sortBy === "price" && (sortOrder === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("location")}>
                  Location {sortBy === "location" && (sortOrder === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No products found matching your criteria
                  </TableCell>
              </TableRow>
              ) : (
                filteredAndSortedProducts.map((product) => {
                  const stockStatus = getStockStatus(product)
                  const expiringSoon = isExpiringSoon(product.expiry_date)
                  const expired = isExpired(product.expiry_date)

                  return (
                    <TableRow key={product.id} className={expired ? "bg-red-50 dark:bg-red-950/20" : ""}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{product.name}</div>
                          <div className="text-sm text-muted-foreground">{product.barcode}</div>
                          <div className="flex gap-1 mt-1">
                            {expired && (
                              <Badge variant="destructive" className="text-xs">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                Expired
                              </Badge>
                            )}
                            {expiringSoon && !expired && (
                              <Badge variant="secondary" className="text-xs">
                                <Calendar className="h-3 w-3 mr-1" />
                                Expires Soon
                              </Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{product.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className={`font-medium ${stockStatus.color}`}>
                          {product.stock_quantity.toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Min: {product.min_stock_level} | Reorder: {product.reorder_level}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{inr.format(product.price)}</div>
                        <div className="text-xs text-muted-foreground">Cost: {inr.format(product.cost_price)}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          <code className="text-xs bg-muted px-2 py-1 rounded">{product.location}</code>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={stockStatus.variant}>{stockStatus.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{product.suppliers?.name || "No Supplier"}</div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => sendReorder(product)}>
                          Send Reorder Email
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
        {/* Summary Stats */}
        <div className="mt-4 p-4 bg-muted/50 rounded-lg">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-green-600">
                {filteredAndSortedProducts.filter((p) => p.stock_quantity > p.min_stock_level).length}
              </div>
              <div className="text-xs text-muted-foreground">Well Stocked</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-600">
                {
                  filteredAndSortedProducts.filter((p) => p.stock_quantity <= p.min_stock_level && p.stock_quantity > 0)
                    .length
                }
              </div>
              <div className="text-xs text-muted-foreground">Low Stock</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-600">
                {filteredAndSortedProducts.filter((p) => p.stock_quantity === 0).length}
              </div>
              <div className="text-xs text-muted-foreground">Out of Stock</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600">
                {inr.format(
                  filteredAndSortedProducts.reduce((sum, p) => sum + p.stock_quantity * p.cost_price, 0),
                )}
              </div>
              <div className="text-xs text-muted-foreground">Total Value</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
