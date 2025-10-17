"use client"

import React, { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Camera, Square, Zap, ZapOff } from "lucide-react"

export interface VisionBarcodeScannerProps {
  onDetected: (text: string) => void
  onClose?: () => void
  apiKey?: string
}

export function VisionBarcodeScanner({ onDetected, onClose, apiKey }: VisionBarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isStarting, setIsStarting] = useState(true)
  const [isScanning, setIsScanning] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [lastScanTime, setLastScanTime] = useState(0)
  const [apiError, setApiError] = useState<string | null>(null)
  const [shouldFallback, setShouldFallback] = useState(false)
  const [errorCount, setErrorCount] = useState(0)
  const [isDisabled, setIsDisabled] = useState(false)
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Use provided API key or fallback to environment variable
  const visionApiKey = apiKey || process.env.NEXT_PUBLIC_GOOGLE_VISION_API_KEY || "AIzaSyCT4CNH_ezhGO2otQXOxSC_PsxVhoYw8sw"

  useEffect(() => {
    const startCamera = async () => {
      try {
        setIsStarting(true)
        setError(null)

        // Request camera with environment facing mode for better barcode scanning
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280, min: 640 },
            height: { ideal: 720, min: 480 },
          },
          audio: false,
        })

        streamRef.current = stream
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          
          // Setup canvas dimensions
          if (canvasRef.current) {
            canvasRef.current.width = videoRef.current.videoWidth || 640
            canvasRef.current.height = videoRef.current.videoHeight || 480
          }
        }

        setIsStarting(false)
        startScanning()
      } catch (e: any) {
        console.error("Camera start error:", e)
        setError(e?.message || "Unable to access camera. Please grant permission.")
        setIsStarting(false)
      }
    }

    startCamera()

    return () => {
      cleanup()
    }
  }, [])

  // Stop scanning when disabled
  useEffect(() => {
    if (isDisabled && scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current)
      scanIntervalRef.current = null
      console.log("🛑 Scanning stopped - Vision API disabled")
    }
  }, [isDisabled])

  const startScanning = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current)
    }

    // Don't start scanning if disabled due to repeated errors
    if (isDisabled) return

    // Scan every 1.5 seconds to avoid too many API calls
    scanIntervalRef.current = setInterval(() => {
      if (!isDisabled) {
        captureAndScan()
      }
    }, 1500)
  }

  const captureAndScan = async () => {
    if (!videoRef.current || !canvasRef.current || isScanning || isDisabled) return

    try {
      setIsScanning(true)
      const canvas = canvasRef.current
      const video = videoRef.current
      const ctx = canvas.getContext("2d")
      
      if (!ctx) return

      // Draw current video frame to canvas
      canvas.width = video.videoWidth || 640
      canvas.height = video.videoHeight || 480
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      // Convert canvas to base64 image
      const imageData = canvas.toDataURL("image/jpeg", 0.8)
      const base64Image = imageData.split(",")[1]

      // Call Google Vision API
      const result = await detectBarcode(base64Image)
      
      if (result) {
        handleDetected(result)
      }
    } catch (e) {
      console.error("Barcode scanning error:", e)
    } finally {
      setIsScanning(false)
    }
  }

  const detectBarcode = async (base64Image: string): Promise<string | null> => {
    try {
      const response = await fetch("/api/vision/barcode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image: base64Image,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        // Increment error count and disable immediately on 403 errors
        const newErrorCount = errorCount + 1
        setErrorCount(newErrorCount)
        
        // Disable immediately on 403 errors or after 2 consecutive errors
        if (response.status === 403 || newErrorCount >= 2) {
          setIsDisabled(true)
          if (scanIntervalRef.current) {
            clearInterval(scanIntervalRef.current)
            scanIntervalRef.current = null
          }
          console.log("🚫 Vision API scanner disabled due to repeated errors")
        }
        
        // Handle API errors gracefully
        if (response.status === 403) {
          setApiError("Google Vision API access denied. The API key needs to be configured in Google Cloud Console.")
          setShouldFallback(true)
        } else if (response.status === 429) {
          setApiError("API quota exceeded. Please try again later or use the basic scanner.")
          setShouldFallback(true)
        } else {
          setApiError(`API Error: ${data.error || 'Unknown error occurred'}`)
        }
        return null
      }
      
      if (data.success && data.detectedBarcode) {
        setApiError(null) // Clear any previous errors
        setErrorCount(0) // Reset error count on success
        return data.detectedBarcode
      }

      return null
    } catch (error) {
      console.error("Barcode detection error:", error)
      setApiError("Network error occurred. Please check your connection.")
      return null
    }
  }


  const handleDetected = (text: string) => {
    const now = Date.now()
    // Prevent duplicate detections within 3 seconds
    if (now - lastScanTime < 3000) return
    
    setLastScanTime(now)
    cleanup()
    onDetected(text)
    onClose?.()
  }

  const cleanup = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current)
      scanIntervalRef.current = null
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }

  const toggleTorch = async () => {
    try {
      const stream = streamRef.current
      const track = stream?.getVideoTracks?.()?.[0]
      
      if (!track) return
      
      const capabilities: any = track.getCapabilities?.()
      
      if (capabilities?.torch) {
        await track.applyConstraints({ 
          advanced: [{ torch: !torchOn }] 
        } as any)
        setTorchOn(!torchOn)
      }
    } catch (e) {
      console.error("Torch toggle error:", e)
    }
  }

  const manualScan = () => {
    captureAndScan()
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <video 
          ref={videoRef} 
          className="w-full rounded-lg border bg-black/50" 
          playsInline 
          muted 
        />
        
        {/* Scanning overlay */}
        <div className="absolute inset-0 border-2 border-blue-500/60 rounded-lg pointer-events-none">
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <Square className="h-32 w-32 text-blue-500/80" strokeWidth={2} />
          </div>
        </div>

        {/* Scanning indicator */}
        {isScanning && !isDisabled && (
          <div className="absolute top-4 right-4 bg-blue-500 text-white px-2 py-1 rounded text-sm">
            Scanning...
          </div>
        )}
        
        {/* Disabled indicator */}
        {isDisabled && (
          <div className="absolute top-4 right-4 bg-red-500 text-white px-2 py-1 rounded text-sm">
            API Disabled
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {/* Status messages */}
      {isStarting && (
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <Camera className="h-4 w-4" />
          Starting camera...
        </p>
      )}
      
      {error && (
        <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
          {error}
        </p>
      )}

      {apiError && (
        <div className={`border p-3 rounded-lg ${isDisabled ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'}`}>
          <p className={`text-sm font-medium ${isDisabled ? 'text-red-800' : 'text-yellow-800'}`}>
            {isDisabled ? '🚫 Vision API Disabled' : '⚠️ Vision API Issue'}
          </p>
          <p className={`text-sm mt-1 ${isDisabled ? 'text-red-700' : 'text-yellow-700'}`}>
            {apiError}
          </p>
          {isDisabled && (
            <div className="mt-2 text-xs text-red-600">
              <p>🔧 <strong>To fix this issue:</strong></p>
              <ol className="list-decimal list-inside mt-1 space-y-1">
                <li>Go to <a href="https://console.cloud.google.com" target="_blank" rel="noopener" className="underline">Google Cloud Console</a></li>
                <li>Enable the "Cloud Vision API" for your project</li>
                <li>Check that your API key has Vision API permissions</li>
                <li>Ensure billing is enabled for your project</li>
              </ol>
            </div>
          )}
          {shouldFallback && (
            <p className={`text-xs mt-2 ${isDisabled ? 'text-red-600' : 'text-yellow-600'}`}>
              💡 <strong>Alternative:</strong> Use "Basic Camera Scan" or "Manual Entry" instead.
            </p>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-2 flex-wrap">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={manualScan}
          disabled={isScanning || isStarting || isDisabled}
        >
          <Camera className="h-4 w-4 mr-2" />
          {isDisabled ? "API Disabled" : isScanning ? "Scanning..." : "Scan Now"}
        </Button>

        <Button 
          variant="outline" 
          size="sm" 
          onClick={toggleTorch}
          disabled={isStarting}
        >
          {torchOn ? (
            <>
              <ZapOff className="h-4 w-4 mr-2" />
              Turn Off Flash
            </>
          ) : (
            <>
              <Zap className="h-4 w-4 mr-2" />
              Turn On Flash
            </>
          )}
        </Button>
      </div>

      {/* Instructions */}
      <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg">
        <p className="font-medium mb-1">📱 Scanning Tips:</p>
        <ul className="space-y-1">
          <li>• Point camera directly at the barcode</li>
          <li>• Ensure good lighting or use flash</li>
          <li>• Hold steady and wait for automatic detection</li>
          <li>• Use "Scan Now" for manual capture</li>
        </ul>
      </div>

      {/* API Info */}
      <div className="text-xs text-muted-foreground">
        Powered by Google Vision API • Automatic scanning every 1.5s
      </div>
    </div>
  )
}
