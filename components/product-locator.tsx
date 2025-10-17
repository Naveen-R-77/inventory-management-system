"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Search, MapPin, Package, Navigation } from "lucide-react"

interface Product {
  id: string
  name: string
  category: string
  barcode: string
  location: string
  stock_quantity: number
}

interface ProductLocatorProps {
  products: Product[]
}

export function ProductLocator({ products }: ProductLocatorProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [searchResults, setSearchResults] = useState<Product[]>([])
  const [isSearching, setIsSearching] = useState(false)

  const handleSearch = () => {
    if (!searchTerm.trim()) {
      setSearchResults([])
      return
    }

    setIsSearching(true)

    // Simulate search delay for better UX
    setTimeout(() => {
      const results = products
        .filter(
          (product) =>
            product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.barcode.includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm.toLowerCase()),
        )
        .slice(0, 5) // Limit to 5 results

      setSearchResults(results)
      setIsSearching(false)
    }, 300)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const clearSearch = () => {
    setSearchTerm("")
    setSearchResults([])
  }

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { label: "Out of Stock", variant: "destructive" as const }
    if (quantity <= 25) return { label: "Low Stock", variant: "secondary" as const }
    return { label: "In Stock", variant: "default" as const }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Navigation className="h-5 w-5" />
          Product Locator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Input */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, barcode, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-10"
            />
          </div>
          <Button onClick={handleSearch} disabled={isSearching || !searchTerm.trim()} size="sm">
            {isSearching ? "..." : "Find"}
          </Button>
        </div>

        {/* Search Results */}
        <div className="space-y-3">
          {searchResults.length === 0 && searchTerm && !isSearching && (
            <div className="text-center py-4 text-muted-foreground">
              <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No products found</p>
              <Button variant="ghost" size="sm" onClick={clearSearch} className="mt-2">
                Clear Search
              </Button>
            </div>
          )}

          {searchResults.length === 0 && !searchTerm && (
            <div className="text-center py-4 text-muted-foreground">
              <Navigation className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Search for products to find their location</p>
              <p className="text-xs mt-1">Try searching by name, barcode, or category</p>
            </div>
          )}

          {isSearching && (
            <div className="text-center py-4 text-muted-foreground">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
              <p className="text-sm">Searching products...</p>
            </div>
          )}

          {searchResults.map((product) => {
            const stockStatus = getStockStatus(product.stock_quantity)

            return (
              <div key={product.id} className="p-3 border rounded-lg bg-card">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm truncate">{product.name}</h4>
                    <p className="text-xs text-muted-foreground">{product.barcode}</p>
                  </div>
                  <Badge variant="outline" className="ml-2 text-xs">
                    {product.category}
                  </Badge>
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  <code className="text-sm bg-primary/10 text-primary px-2 py-1 rounded font-mono">
                    {product.location}
                  </code>
                </div>

                <div className="flex items-center justify-between">
                  <Badge variant={stockStatus.variant} className="text-xs">
                    {stockStatus.label}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{product.stock_quantity} in stock</span>
                </div>
              </div>
            )
          })}
        </div>

        {searchResults.length > 0 && (
          <Button variant="outline" size="sm" onClick={clearSearch} className="w-full bg-transparent">
            Clear Results
          </Button>
        )}

        {/* Quick Location Guide */}
        <div className="mt-6 p-3 bg-muted/50 rounded-lg">
          <h4 className="text-sm font-medium mb-2">Location Guide</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Aisle 1-3: Groceries</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Dairy Section</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
              <span>Beverage Aisle</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <span>Personal Care</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
