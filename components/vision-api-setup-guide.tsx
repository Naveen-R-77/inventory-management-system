"use client"

import React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ExternalLink, CheckCircle, AlertCircle } from "lucide-react"

export interface VisionApiSetupGuideProps {
  onClose?: () => void
}

export function VisionApiSetupGuide({ onClose }: VisionApiSetupGuideProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-red-600">
          <AlertCircle className="h-5 w-5" />
          Google Vision API Setup Required
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-red-50 border border-red-200 p-3 rounded-lg">
          <p className="text-sm text-red-800 font-medium">
            The Google Vision API is not properly configured. Follow these steps to enable AI barcode scanning:
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="font-medium text-sm">🔧 Setup Steps:</h4>
          
          <div className="space-y-3 text-sm">
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">1</div>
              <div>
                <p className="font-medium">Go to Google Cloud Console</p>
                <p className="text-muted-foreground text-xs">Visit console.cloud.google.com and select your project</p>
                <Button variant="outline" size="sm" className="mt-1" asChild>
                  <a href="https://console.cloud.google.com" target="_blank" rel="noopener">
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Open Console
                  </a>
                </Button>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">2</div>
              <div>
                <p className="font-medium">Enable Cloud Vision API</p>
                <p className="text-muted-foreground text-xs">Go to APIs & Services → Library → Search for "Cloud Vision API" → Enable</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">3</div>
              <div>
                <p className="font-medium">Check API Key Permissions</p>
                <p className="text-muted-foreground text-xs">Ensure your API key has Cloud Vision API permissions</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">4</div>
              <div>
                <p className="font-medium">Enable Billing</p>
                <p className="text-muted-foreground text-xs">Vision API requires a billing account to be enabled</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
          <div className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
            <div>
              <p className="text-sm text-green-800 font-medium">Alternative Options Available</p>
              <p className="text-xs text-green-700 mt-1">
                While setting up the Vision API, you can use:
              </p>
              <ul className="text-xs text-green-700 mt-1 space-y-1">
                <li>• <strong>Basic Camera Scan</strong>: Browser-based barcode detection</li>
                <li>• <strong>Manual Entry</strong>: Direct barcode input (100% reliable)</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button onClick={onClose} className="flex-1">
            Got it, I'll use alternatives
          </Button>
          <Button variant="outline" asChild>
            <a href="https://console.cloud.google.com" target="_blank" rel="noopener">
              <ExternalLink className="h-4 w-4 mr-2" />
              Setup Now
            </a>
          </Button>
        </div>

        <div className="text-xs text-muted-foreground bg-muted/30 p-2 rounded">
          <p><strong>Current API Key:</strong> AIzaSyCT4CNH_ezhGO2otQXOxSC_PsxVhoYw8sw</p>
          <p className="mt-1">This key needs Vision API enabled and proper permissions in Google Cloud Console.</p>
        </div>
      </CardContent>
    </Card>
  )
}
