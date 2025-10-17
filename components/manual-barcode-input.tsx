"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Scan, CheckCircle, AlertCircle } from "lucide-react"

export interface ManualBarcodeInputProps {
  onDetected: (text: string) => void
  onClose?: () => void
}

export function ManualBarcodeInput({ onDetected, onClose }: ManualBarcodeInputProps) {
  const [barcodeInput, setBarcodeInput] = useState("")
  const [isValid, setIsValid] = useState<boolean | null>(null)

  const validateBarcode = (code: string): boolean => {
    // Remove any whitespace
    const cleanCode = code.trim().replace(/\s+/g, "")
    
    // Check for common barcode patterns
    const patterns = [
      /^\d{8}$/, // EAN-8
      /^\d{12}$/, // UPC-A
      /^\d{13}$/, // EAN-13
      /^\d{14}$/, // ITF-14
      /^[A-Z0-9]{6,}$/, // Code 39/128 (alphanumeric)
      /^\d{6,}$/, // General numeric codes
    ]

    return patterns.some(pattern => pattern.test(cleanCode)) && cleanCode.length >= 6
  }

  const handleInputChange = (value: string) => {
    setBarcodeInput(value)
    if (value.trim()) {
      setIsValid(validateBarcode(value))
    } else {
      setIsValid(null)
    }
  }

  const handleSubmit = () => {
    const cleanCode = barcodeInput.trim()
    if (cleanCode && validateBarcode(cleanCode)) {
      onDetected(cleanCode)
      onClose?.()
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSubmit()
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Scan className="h-5 w-5" />
          Manual Barcode Entry
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Enter Barcode:</label>
          <div className="relative">
            <Input
              placeholder="Type or paste barcode number..."
              value={barcodeInput}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pr-10"
              autoFocus
            />
            {isValid !== null && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                {isValid ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-500" />
                )}
              </div>
            )}
          </div>
          {isValid === false && (
            <p className="text-xs text-red-600">
              Please enter a valid barcode (6+ digits or alphanumeric)
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <Button 
            onClick={handleSubmit}
            disabled={!barcodeInput.trim() || isValid === false}
            className="flex-1"
          >
            Add to Cart
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>

        <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg">
          <p className="font-medium mb-1">📝 Supported Formats:</p>
          <ul className="space-y-1">
            <li>• EAN-8: 8 digits (e.g., 12345678)</li>
            <li>• EAN-13: 13 digits (e.g., 1234567890123)</li>
            <li>• UPC-A: 12 digits (e.g., 123456789012)</li>
            <li>• Code 128/39: Alphanumeric (e.g., ABC123)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
