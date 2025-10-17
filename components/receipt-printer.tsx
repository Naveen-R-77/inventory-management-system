"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Printer, Download } from "lucide-react"

interface CartItem {
  name: string
  quantity: number
  price: number
  total: number
}

interface ReceiptPrinterProps {
  saleId: string
  items: CartItem[]
  subtotal: number
  tax: number
  total: number
  paymentMethod: string
  timestamp: Date
}

export function ReceiptPrinter({ saleId, items, subtotal, tax, total, paymentMethod, timestamp }: ReceiptPrinterProps) {
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })
  const handlePrint = () => {
    const printContent = generateReceiptHTML()
    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      printWindow.print()
    }
  }

  const handleDownload = () => {
    const receiptContent = generateReceiptText()
    const blob = new Blob([receiptContent], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `receipt-${saleId}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const generateReceiptHTML = () => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt - ${saleId}</title>
        <style>
          body { font-family: monospace; max-width: 300px; margin: 0 auto; padding: 20px; }
          .header { text-align: center; margin-bottom: 20px; }
          .item { display: flex; justify-content: space-between; margin: 5px 0; }
          .total { border-top: 1px solid #000; padding-top: 10px; margin-top: 10px; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>SMART SUPERMARKET</h2>
          <p>Receipt #${saleId.slice(-8)}</p>
          <p>${timestamp.toLocaleString()}</p>
        </div>
        
        ${items
          .map(
            (item) => `
          <div class="item">
            <span>${item.name} x${item.quantity}</span>
            <span>${inr.format(item.total)}</span>
          </div>
        `,
          )
          .join("")}
        
        <div class="total">
          <div class="item">
            <span>Subtotal:</span>
            <span>${inr.format(subtotal)}</span>
          </div>
          <div class="item">
            <span>Tax (8%):</span>
            <span>${inr.format(tax)}</span>
          </div>
          <div class="item" style="font-weight: bold;">
            <span>Total:</span>
            <span>${inr.format(total)}</span>
          </div>
          <div class="item">
            <span>Payment:</span>
            <span>${paymentMethod.toUpperCase()}</span>
          </div>
        </div>
        
        <div class="footer">
          <p>Thank you for shopping with us!</p>
          <p>Have a great day!</p>
        </div>
      </body>
      </html>
    `
  }

  const generateReceiptText = () => {
    return `
SMART SUPERMARKET
=================
Receipt #${saleId.slice(-8)}
${timestamp.toLocaleString()}

Items:
${items.map((item) => `${item.name} x${item.quantity} - ${inr.format(item.total)}`).join("\n")}

Subtotal: ${inr.format(subtotal)}
Tax (8%): ${inr.format(tax)}
Total: ${inr.format(total)}
Payment: ${paymentMethod.toUpperCase()}

Thank you for shopping with us!
Have a great day!
    `.trim()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Printer className="h-5 w-5" />
          Receipt
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Receipt Preview */}
          <div className="bg-white text-black p-4 rounded border font-mono text-sm">
            <div className="text-center mb-4">
              <h3 className="font-bold">SMART SUPERMARKET</h3>
              <p>Receipt #{saleId.slice(-8)}</p>
              <p>{timestamp.toLocaleString()}</p>
            </div>

            <div className="space-y-1 mb-4">
              {items.map((item, index) => (
                <div key={index} className="flex justify-between">
                  <span>
                    {item.name} x{item.quantity}
                  </span>
                  <span>{inr.format(item.total)}</span>
                </div>
              ))}
            </div>

            <Separator className="my-2" />

            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{inr.format(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (8%):</span>
                <span>{inr.format(tax)}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Total:</span>
                <span>{inr.format(total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment:</span>
                <span>{paymentMethod.toUpperCase()}</span>
              </div>
            </div>

            <div className="text-center mt-4 text-xs">
              <p>Thank you for shopping with us!</p>
              <p>Have a great day!</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button onClick={handlePrint} className="flex-1">
              <Printer className="h-4 w-4 mr-2" />
              Print Receipt
            </Button>
            <Button variant="outline" onClick={handleDownload} className="flex-1 bg-transparent">
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
