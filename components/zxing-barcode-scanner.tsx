"use client"

import React, { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Camera, Square, Zap, ZapOff, RotateCcw, Settings } from "lucide-react"

export interface ZXingBarcodeScannerProps {
  onDetected: (text: string) => void
  onClose?: () => void
}

export function ZXingBarcodeScanner({ onDetected, onClose }: ZXingBarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const readerRef = useRef<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [isStarting, setIsStarting] = useState(true)
  const [isScanning, setIsScanning] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [lastScanTime, setLastScanTime] = useState(0)
  const [deviceId, setDeviceId] = useState<string | undefined>(undefined)
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([])

  useEffect(() => {
    let mounted = true

    const initializeScanner = async () => {
      try {
        console.log("🔍 Initializing ZXing scanner...")
        setIsStarting(true)
        setError(null)

        // Check camera permissions first
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true })
          stream.getTracks().forEach(track => track.stop()) // Stop immediately, just checking permissions
          console.log("✅ Camera permissions granted")
        } catch (permError) {
          console.error("❌ Camera permission denied:", permError)
          throw new Error("Camera permission denied. Please allow camera access and try again.")
        }

        // Dynamically import ZXing
        console.log("📦 Loading ZXing library...")
        const { BrowserMultiFormatReader } = await import("@zxing/browser")
        console.log("✅ ZXing library loaded successfully")
        
        if (!mounted) return

        // Initialize the reader
        console.log("🔧 Initializing ZXing reader...")
        const reader = new BrowserMultiFormatReader()
        readerRef.current = reader

        // Get available video devices
        console.log("📷 Getting available cameras...")
        const devices = await BrowserMultiFormatReader.listVideoInputDevices()
        console.log(`📱 Found ${devices.length} camera device(s):`, devices.map(d => d.label))
        setAvailableDevices(devices)

        if (devices.length === 0) {
          throw new Error("No camera devices found. Please check if your camera is connected and working.")
        }

        // Find the best camera (prefer back/environment camera)
        const backCamera = devices.find((device: MediaDeviceInfo) => 
          /back|rear|environment/i.test(device.label)
        )
        const selectedDeviceId = backCamera?.deviceId || devices[0]?.deviceId
        setDeviceId(selectedDeviceId)

        console.log(`🎯 Selected camera: ${backCamera?.label || devices[0]?.label || 'Unknown'}`)
        
        // Warn if using front camera
        if (devices[0]?.label && /front|user|facing/i.test(devices[0].label) && !backCamera) {
          console.warn("⚠️ Using front-facing camera - may be difficult for barcode scanning")
        }

        // Start scanning
        await startScanning(reader, selectedDeviceId)

      } catch (err: any) {
        console.error("❌ ZXing scanner initialization error:", err)
        if (mounted) {
          setError(err?.message || "Failed to initialize barcode scanner")
        }
      } finally {
        if (mounted) {
          setIsStarting(false)
        }
      }
    }

    const startScanning = async (reader: any, deviceId: string) => {
      try {
        console.log("🚀 Starting ZXing scanning...")
        setIsScanning(true)
        
        // Start decoding from video device
        await reader.decodeFromVideoDevice(
          deviceId,
          videoRef.current!,
          (result: any, error: any, controls: any) => {
            if (result && result.getText) {
              const detectedText = result.getText()
              console.log(`🎯 ZXing detected barcode: "${detectedText}"`)
              handleDetected(detectedText, controls)
            }
            // Log errors for debugging but continue scanning
            if (error && error.name !== 'NotFoundException') {
              console.warn("ZXing scan attempt error:", error.name, error.message)
            }
          }
        )
        console.log("✅ ZXing scanning started successfully")
      } catch (err: any) {
        console.error("❌ ZXing scanning error:", err)
        if (mounted) {
          setError(err?.message || "Failed to start barcode scanning")
        }
      }
    }

    initializeScanner()

    return () => {
      mounted = false
      cleanup()
    }
  }, [])

  const handleDetected = (text: string, controls?: any) => {
    const now = Date.now()
    // Prevent duplicate detections within 2 seconds
    if (now - lastScanTime < 2000) {
      console.log("🔄 Duplicate detection prevented")
      return
    }
    
    console.log(`✅ Processing detected barcode: "${text}"`)
    setLastScanTime(now)
    
    // Stop the scanner
    try {
      controls?.stop()
    } catch (e) {
      console.warn("Error stopping scanner controls:", e)
    }
    
    cleanup()
    onDetected(text)
    onClose?.()
  }

  const testDetection = () => {
    console.log("🧪 Testing barcode detection...")
    const testBarcode = "1234567890123"
    console.log("🔗 Calling onDetected callback with:", testBarcode)
    
    try {
      // Call the callback directly to test
      onDetected(testBarcode)
      console.log("✅ onDetected callback executed successfully")
      
      // Close the dialog
      if (onClose) {
        onClose()
        console.log("✅ onClose callback executed successfully")
      }
    } catch (error) {
      console.error("❌ Error in test detection:", error)
    }
  }

  const cleanup = () => {
    try {
      if (readerRef.current) {
        readerRef.current.reset()
        readerRef.current = null
      }
    } catch (e) {
      console.warn("Error cleaning up ZXing reader:", e)
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }

  const toggleTorch = async () => {
    try {
      const video = videoRef.current
      if (!video || !video.srcObject) return

      const stream = video.srcObject as MediaStream
      const track = stream.getVideoTracks()[0]
      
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

  const switchCamera = async () => {
    if (availableDevices.length <= 1) return

    try {
      setIsStarting(true)
      cleanup()

      // Find next device
      const currentIndex = availableDevices.findIndex(d => d.deviceId === deviceId)
      const nextIndex = (currentIndex + 1) % availableDevices.length
      const nextDevice = availableDevices[nextIndex]
      
      setDeviceId(nextDevice.deviceId)

      // Reinitialize with new device
      const { BrowserMultiFormatReader } = await import("@zxing/browser")
      const reader = new BrowserMultiFormatReader()
      readerRef.current = reader

      await reader.decodeFromVideoDevice(
        nextDevice.deviceId,
        videoRef.current!,
        (result: any, error: any, controls: any) => {
          if (result && result.getText) {
            const detectedText = result.getText()
            handleDetected(detectedText, controls)
          }
        }
      )

      setIsStarting(false)
    } catch (err: any) {
      console.error("Camera switch error:", err)
      setError(err?.message || "Failed to switch camera")
      setIsStarting(false)
    }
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
        <div className="absolute inset-0 border-2 border-green-500/60 rounded-lg pointer-events-none">
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <Square className="h-32 w-32 text-green-500/80" strokeWidth={2} />
          </div>
        </div>

        {/* Status indicator */}
        {isScanning && !error && (
          <div className="absolute top-4 right-4 bg-green-500 text-white px-2 py-1 rounded text-sm">
            ZXing Scanning...
          </div>
        )}

        {isStarting && (
          <div className="absolute top-4 right-4 bg-blue-500 text-white px-2 py-1 rounded text-sm">
            Starting...
          </div>
        )}
      </div>

      {/* Status messages */}
      {isStarting && (
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <Camera className="h-4 w-4" />
          Initializing ZXing scanner...
        </p>
      )}
      
      {error && (
        <div className="bg-red-50 border border-red-200 p-3 rounded-lg">
          <p className="text-sm text-red-800 font-medium">⚠️ Scanner Error</p>
          <p className="text-sm text-red-700 mt-1">{error}</p>
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-2 flex-wrap">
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

        {availableDevices.length > 1 && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={switchCamera}
            disabled={isStarting}
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Switch Camera
          </Button>
        )}

        <Button 
          variant="outline" 
          size="sm" 
          onClick={testDetection}
          disabled={isStarting}
        >
          <Settings className="h-4 w-4 mr-2" />
          Test Scanner
        </Button>
      </div>

      {/* Debug Status */}
      {!error && (
        <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg">
          <p className="font-medium mb-1">🔍 Scanner Status:</p>
          <ul className="space-y-1">
            <li>• <strong>Starting:</strong> {isStarting ? "Yes" : "No"}</li>
            <li>• <strong>Scanning:</strong> {isScanning ? "Active" : "Inactive"}</li>
            <li>• <strong>Cameras Found:</strong> {availableDevices.length}</li>
            <li>• <strong>Selected Camera:</strong> {availableDevices.find(d => d.deviceId === deviceId)?.label || "None"}</li>
          </ul>
          {availableDevices.find(d => d.deviceId === deviceId)?.label?.includes("User Facing") && (
            <p className="text-xs text-amber-600 mt-2">
              ⚠️ Using front camera - try "Test Scanner" button or use "Manual Entry" for easier input
            </p>
          )}
          <p className="text-xs text-blue-600 mt-2">
            💡 Check browser console (F12) for detailed debugging logs
          </p>
        </div>
      )}

      {/* Instructions */}
      <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg">
        <p className="font-medium mb-1">📱 ZXing Scanner Tips:</p>
        <ul className="space-y-1">
          <li>• Point camera directly at the barcode</li>
          <li>• Hold steady for automatic detection</li>
          <li>• Ensure good lighting or use flash</li>
          <li>• Works with most barcode formats (EAN, UPC, Code 128, QR, etc.)</li>
          <li>• Use "Test Scanner" button to verify functionality</li>
        </ul>
      </div>

      {/* Scanner Info */}
      <div className="text-xs text-muted-foreground">
        <div className="flex items-center justify-between">
          <span>Powered by ZXing (Zebra Crossing) • Free & Open Source</span>
          <div className="flex items-center gap-1">
            <Settings className="h-3 w-3" />
            <span>{availableDevices.length} camera(s)</span>
          </div>
        </div>
      </div>
    </div>
  )
}
