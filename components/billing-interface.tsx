"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Scan,
  ShoppingCart,
  CreditCard,
  Banknote,
  Smartphone,
  Trash2,
  Plus,
  Minus,
  AlertTriangle,
  CheckCircle,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { CameraScanner } from "@/components/camera-scanner"
import { ZXingBarcodeScanner } from "@/components/zxing-barcode-scanner"
import { ManualBarcodeInput } from "@/components/manual-barcode-input"

interface Product {
  id: string
  name: string
  category: string
  barcode: string
  price: number
  stock_quantity: number
  expiry_date?: string
  location: string
}

interface CartItem extends Product {
  quantity: number
  total: number
}

interface BillingInterfaceProps {
  products: Product[]
}

export function BillingInterface({ products }: BillingInterfaceProps) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [scanInput, setScanInput] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card" | "digital">("cash")
  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [expiredProductDialog, setExpiredProductDialog] = useState<Product | null>(null)
  const [showCameraDialog, setShowCameraDialog] = useState(false)
  const [showManualInput, setShowManualInput] = useState(false)
  const [scannerType, setScannerType] = useState<"zxing" | "basic">("zxing")
  const scanInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()
  // Use relative paths to avoid cross-origin issues in dev
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })

  // Focus on scan input when component mounts
  useEffect(() => {
    scanInputRef.current?.focus()
  }, [])

  // Check if product is expired
  const isProductExpired = (expiryDate?: string) => {
    if (!expiryDate) return false
    const expiry = new Date(expiryDate)
    const today = new Date()
    return expiry <= today
  }

  // Handle barcode scan/input
  const handleScan = async (code?: string) => {
    console.log("🔍 handleScan called with code:", code)
    const queryRaw = (code ?? scanInput).trim()
    console.log("📝 Processing query:", queryRaw)
    if (!queryRaw) {
      console.log("❌ Empty query, returning")
      return
    }

    // Normalize common barcode differences (spaces, leading zeros, ean/upc variants)
    const qNoSpace = queryRaw.replace(/\s+/g, "")
    const isNumeric = /^\d+$/.test(qNoSpace)
    const noLeadingZeros = isNumeric ? qNoSpace.replace(/^0+/, "") : qNoSpace
    const padTo13 = isNumeric && qNoSpace.length < 13 ? qNoSpace.padStart(13, "0") : qNoSpace
    const candidates = Array.from(new Set([qNoSpace, noLeadingZeros, padTo13]))

    const product =
      products.find((p) => candidates.includes(p.barcode)) ||
      products.find((p) => p.name.toLowerCase().includes(qNoSpace.toLowerCase()))

    if (!product) {
      toast({
        title: "Product Not Found",
        description: `No product found with code: ${queryRaw}`,
        variant: "destructive",
      })
      setScanInput("")
      return
    }

    // Check if product is expired
    if (isProductExpired(product.expiry_date)) {
      setExpiredProductDialog(product)
      setScanInput("")
      return
    }

    // Check stock availability
    if (product.stock_quantity <= 0) {
      toast({
        title: "Out of Stock",
        description: `${product.name} is currently out of stock`,
        variant: "destructive",
      })
      setScanInput("")
      return
    }

    // Add to cart or increase quantity
    const existingItem = cart.find((item) => item.id === product.id)

    if (existingItem) {
      if (existingItem.quantity >= product.stock_quantity) {
        toast({
          title: "Insufficient Stock",
          description: `Only ${product.stock_quantity} units available`,
          variant: "destructive",
        })
        setScanInput("")
        return
      }

      setCart(
        cart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
            : item,
        ),
      )
    } else {
      const cartItem: CartItem = {
        ...product,
        quantity: 1,
        total: product.price,
      }
      setCart([...cart, cartItem])
    }

    toast({
      title: "Product Added",
      description: `${product.name} added to cart`,
    })

    setScanInput("")
    scanInputRef.current?.focus()
  }

  // Handle quantity change
  const updateQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId)
      return
    }

    const product = products.find((p) => p.id === productId)
    if (!product) return

    if (newQuantity > product.stock_quantity) {
      toast({
        title: "Insufficient Stock",
        description: `Only ${product.stock_quantity} units available`,
        variant: "destructive",
      })
      return
    }

    setCart(
      cart.map((item) =>
        item.id === productId ? { ...item, quantity: newQuantity, total: newQuantity * item.price } : item,
      ),
    )
  }

  // Remove item from cart
  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.id !== productId))
  }

  // Clear entire cart
  const clearCart = () => {
    setCart([])
    setCustomerName("")
    setCustomerPhone("")
  }

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + item.total, 0)
  const tax = subtotal * 0.08 // 8% tax
  const total = subtotal + tax

  // Process payment
  const processPayment = async () => {
    if (cart.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to cart before processing payment",
        variant: "destructive",
      })
      return
    }

    // Optional: Show warning if customer information is missing
    if (!customerName.trim() && !customerPhone.trim()) {
      toast({
        title: "Customer Information",
        description: "Consider adding customer name and mobile number for better record keeping",
        variant: "default",
      })
    }

    setIsProcessing(true)

    try {
      // Create sale via internal API (updates stock automatically on server)
      const response = await fetch(`/api/sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            product_id: item.id,
            product_name: item.name,
            quantity: item.quantity,
            unit_price: item.price,
          })),
          payment_method: paymentMethod,
          customer_name: customerName.trim() || undefined,
          customer_phone: customerPhone.trim() || undefined,
        }),
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        // If server blocked expired products, surface names and remove them from cart
        const expired = Array.isArray(err?.details?.expired_products) ? err.details.expired_products : []
        if (expired.length > 0) {
          // Remove expired items from cart by name match
          setCart((prev) => prev.filter((item) => !expired.includes(item.name)))
          throw new Error(`Cannot bill expired products: ${expired.join(", ")}`)
        }
        throw new Error(err.error || "Failed to process sale")
      }

      toast({
        title: "Payment Successful",
        description: `Sale completed successfully. Total: ${inr.format(total)}`,
      })

      // Clear cart and close dialog
      clearCart()
      setShowPaymentDialog(false)
    } catch (error: any) {
      console.error("Payment processing error:", error)
      toast({
        title: "Payment Failed",
        description: error?.message || "There was an error processing the payment. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  // Handle Enter key for scanning
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleScan()
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Scanner & Cart */}
      <div className="lg:col-span-2 space-y-6">
        {/* Scanner */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scan className="h-5 w-5" />
              Barcode Scanner
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Scan className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  ref={scanInputRef}
                  placeholder="Scan barcode or search product..."
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="pl-10 text-lg"
                  autoFocus
                />
              </div>
              <Button onClick={() => handleScan()} disabled={!scanInput.trim()}>
                Add to Cart
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setScannerType("zxing")
                  setShowCameraDialog(true)
                }}
              >
                ZXing Scanner
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setScannerType("basic")
                  setShowCameraDialog(true)
                }}
              >
                Basic Camera
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowManualInput(true)}
              >
                Manual Entry
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  console.log("🧪 Testing handleScan directly...")
                  handleScan("1234567890123")
                }}
              >
                Test handleScan
              </Button>
            </div>
            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800 font-medium">📱 Scanning Options:</p>
              <ul className="text-xs text-blue-700 mt-1 space-y-1">
                <li>• <strong>ZXing Scanner</strong>: Free & open-source barcode detection (recommended)</li>
                <li>• <strong>Basic Camera</strong>: Browser-based barcode detection</li>
                <li>• <strong>Manual Entry</strong>: Direct barcode input (100% reliable)</li>
              </ul>
              <p className="text-xs text-blue-600 mt-2">
                💡 ZXing Scanner is recommended for best results. Use Manual Entry for guaranteed reliability.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Shopping Cart */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Shopping Cart ({cart.length} items)
              </CardTitle>
              {cart.length > 0 && (
                <Button variant="outline" size="sm" onClick={clearCart}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Clear Cart
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {cart.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Cart is empty</p>
                <p className="text-sm">Scan products to add them to cart</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{item.name}</h4>
                      <p className="text-sm text-muted-foreground">{item.barcode}</p>
                      <Badge variant="outline" className="text-xs mt-1">
                        {item.category}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <Button variant="outline" size="sm" onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>

                    <div className="text-right">
                      <div className="font-medium">{inr.format(item.total)}</div>
                      <div className="text-sm text-muted-foreground">{inr.format(item.price)} each</div>
                    </div>

                    <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Summary */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{inr.format(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (8%):</span>
                <span>{inr.format(tax)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total:</span>
                <span>{inr.format(total)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Customer Information:</label>
              <div className="space-y-2">
                <Input
                  placeholder="Customer Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full"
                />
                <Input
                  placeholder="Mobile Number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full"
                  type="tel"
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Payment Method:</label>
              <Select value={paymentMethod} onValueChange={(value: any) => setPaymentMethod(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">
                    <div className="flex items-center gap-2">
                      <Banknote className="h-4 w-4" />
                      Cash
                    </div>
                  </SelectItem>
                  <SelectItem value="card">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Credit/Debit Card
                    </div>
                  </SelectItem>
                  <SelectItem value="digital">
                    <div className="flex items-center gap-2">
                      <Smartphone className="h-4 w-4" />
                      Digital Payment
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              className="w-full"
              size="lg"
              onClick={() => setShowPaymentDialog(true)}
              disabled={cart.length === 0}
            >
              Process Payment
            </Button>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" className="w-full justify-start bg-transparent">
              <Scan className="h-4 w-4 mr-2" />
              Manual Product Entry
            </Button>
            <Button variant="outline" className="w-full justify-start bg-transparent">
              <ShoppingCart className="h-4 w-4 mr-2" />
              Save Cart for Later
            </Button>
            <Button variant="outline" className="w-full justify-start bg-transparent">
              <CreditCard className="h-4 w-4 mr-2" />
              View Transaction History
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Payment Confirmation Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Payment</DialogTitle>
            <DialogDescription>Please confirm the payment details before processing.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex justify-between mb-2">
                <span>Items:</span>
                <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Subtotal:</span>
                <span>{inr.format(subtotal)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Tax:</span>
                <span>{inr.format(tax)}</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between font-bold text-lg">
                <span>Total:</span>
                <span>{inr.format(total)}</span>
              </div>
            </div>

            {(customerName.trim() || customerPhone.trim()) && (
              <div className="bg-muted/30 p-3 rounded-lg">
                <h4 className="text-sm font-medium mb-2">Customer Information</h4>
                {customerName.trim() && (
                  <div className="flex justify-between text-sm">
                    <span>Name:</span>
                    <span>{customerName.trim()}</span>
                  </div>
                )}
                {customerPhone.trim() && (
                  <div className="flex justify-between text-sm">
                    <span>Mobile:</span>
                    <span>{customerPhone.trim()}</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <span>Payment Method:</span>
              <Badge variant="outline" className="capitalize">
                {paymentMethod === "card"
                  ? "Credit/Debit Card"
                  : paymentMethod === "digital"
                    ? "Digital Payment"
                    : "Cash"}
              </Badge>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={processPayment} disabled={isProcessing}>
              {isProcessing ? "Processing..." : "Confirm Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Camera Scanner Dialog */}
      <Dialog open={showCameraDialog} onOpenChange={setShowCameraDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {scannerType === "zxing" && "ZXing Barcode Scanner"}
              {scannerType === "basic" && "Basic Camera Scanner"}
            </DialogTitle>
            <DialogDescription>
              {scannerType === "zxing" && "Free & open-source barcode detection using ZXing (Zebra Crossing)"}
              {scannerType === "basic" && "Point your camera at the product barcode for basic detection"}
            </DialogDescription>
          </DialogHeader>
          
          {scannerType === "zxing" && (
            <ZXingBarcodeScanner
              onDetected={(text) => {
                setShowCameraDialog(false)
                handleScan(String(text))
              }}
              onClose={() => setShowCameraDialog(false)}
            />
          )}
          
          {scannerType === "basic" && (
            <CameraScanner
              onDetected={(text) => {
                setShowCameraDialog(false)
                handleScan(String(text))
              }}
              onClose={() => setShowCameraDialog(false)}
            />
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCameraDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manual Barcode Input Dialog */}
      <Dialog open={showManualInput} onOpenChange={setShowManualInput}>
        <DialogContent>
          <ManualBarcodeInput
            onDetected={(text) => {
              setShowManualInput(false)
              handleScan(String(text))
            }}
            onClose={() => setShowManualInput(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Expired Product Dialog */}
      <Dialog open={!!expiredProductDialog} onOpenChange={() => setExpiredProductDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Product Expired
            </DialogTitle>
            <DialogDescription>This product has expired and cannot be sold.</DialogDescription>
          </DialogHeader>

          {expiredProductDialog && (
            <div className="space-y-4">
              <div className="bg-destructive/10 p-4 rounded-lg">
                <h4 className="font-medium">{expiredProductDialog.name}</h4>
                <p className="text-sm text-muted-foreground">Barcode: {expiredProductDialog.barcode}</p>
                <p className="text-sm text-destructive mt-2">
                  Expired on:{" "}
                  {expiredProductDialog.expiry_date
                    ? new Date(expiredProductDialog.expiry_date).toLocaleDateString()
                    : "Unknown"}
                </p>
              </div>

              <p className="text-sm text-muted-foreground">
                Please remove this product from the shelf and mark it for disposal.
              </p>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setExpiredProductDialog(null)}>
              <CheckCircle className="h-4 w-4 mr-2" />
              Understood
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
