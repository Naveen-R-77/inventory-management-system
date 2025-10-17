"use client"

import React, { useEffect, useRef, useState } from "react"

// CameraScanner: Uses native BarcodeDetector when available; falls back to manual capture polling
// Emits detected barcode text via onDetected callback
export interface CameraScannerProps {
  onDetected: (text: string) => void
  onClose?: () => void
}

export function CameraScanner({ onDetected, onClose }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isStarting, setIsStarting] = useState(true)
  const [supportsBarcodeDetector, setSupportsBarcodeDetector] = useState<boolean>(false)
  const zxingRef = useRef<any>(null)
  const [torchOn, setTorchOn] = useState(false)

  useEffect(() => {
    let frameId: number | null = null
    let intervalId: any = null
    let detector: any = null as any

    const start = async () => {
      try {
        setIsStarting(true)
        // Check support
        const supported = typeof (globalThis as any).BarcodeDetector !== "undefined"
        setSupportsBarcodeDetector(supported)

        // Request camera
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }

        // Prepare canvas for fallback
        if (canvasRef.current && videoRef.current) {
          canvasRef.current.width = videoRef.current.videoWidth || 640
          canvasRef.current.height = videoRef.current.videoHeight || 480
        }

        if (supported) {
          // Build formats list from supported formats when available
          let formats: string[] = ["code_128", "ean_13", "ean_8", "upc_a", "upc_e", "qr_code", "code_39", "code_93", "itf"]
          try {
            const sup = await (window as any).BarcodeDetector.getSupportedFormats?.()
            if (Array.isArray(sup) && sup.length > 0) formats = sup
          } catch {}
          detector = new (window as any).BarcodeDetector({ formats })
          const detectLoop = async () => {
            try {
              if (videoRef.current && detector) {
                const barcodes = await detector.detect(videoRef.current as HTMLVideoElement)
                if (Array.isArray(barcodes)) {
                  const first = barcodes.find((b: any) => b?.rawValue)
                  if (first?.rawValue) {
                    handleDetected(first.rawValue)
                    return
                  }
                }
              }
              frameId = requestAnimationFrame(detectLoop)
            } catch (e) {
              // If BarcodeDetector throws, fall back to polling capture
              console.warn("BarcodeDetector error, falling back to ZXing", e)
              setSupportsBarcodeDetector(false)
              startZXing()
            }
          }
          frameId = requestAnimationFrame(detectLoop)
        } else {
          startZXing()
        }
      } catch (e: any) {
        console.error("Camera start error", e)
        setError(e?.message || "Unable to access camera. Please grant permission.")
      } finally {
        setIsStarting(false)
      }
    }

    const startZXing = async () => {
      try {
        console.log("🔍 Starting ZXing barcode scanner...")
        // Dynamically import ZXing only when needed
        const { BrowserMultiFormatReader } = await import("@zxing/browser")
        if (!BrowserMultiFormatReader) throw new Error("ZXing not available")
        
        // Initialize ZXing reader with enhanced configuration
        const reader = new BrowserMultiFormatReader()
        zxingRef.current = reader
        
        // Get available video devices
        const devices = await BrowserMultiFormatReader.listVideoInputDevices()
        console.log(`📷 Found ${devices.length} camera device(s)`)
        
        // Prefer back/environment camera for better barcode scanning
        const backCamera = devices.find((d: any) => /back|rear|environment/i.test(d.label))
        const selectedDevice = backCamera?.deviceId || devices[0]?.deviceId
        
        if (selectedDevice) {
          console.log(`📱 Using camera: ${backCamera?.label || devices[0]?.label || 'Default'}`)
        }

        // Start decoding with enhanced error handling
        await reader.decodeFromVideoDevice(
          selectedDevice || undefined,
          videoRef.current!,
          (result: any, error: any, controls: any) => {
            if (result?.getText) {
              const detectedText = result.getText()
              console.log(`✅ ZXing detected barcode: ${detectedText}`)
              handleDetected(detectedText)
              try {
                controls?.stop()
              } catch (e) {
                console.warn("Error stopping ZXing controls:", e)
              }
            }
            // Continue scanning on errors (don't log every scan attempt)
          }
        )
        
        console.log("🚀 ZXing scanner started successfully")
      } catch (e) {
        console.warn("❌ ZXing start failed, falling back to canvas capture:", e)
        // Enhanced fallback with better error handling
        intervalId = setInterval(() => {
          try {
            if (!canvasRef.current || !videoRef.current) return
            const ctx = canvasRef.current.getContext("2d")
            if (!ctx) return
            const vw = videoRef.current.videoWidth || 640
            const vh = videoRef.current.videoHeight || 480
            canvasRef.current.width = vw
            canvasRef.current.height = vh
            ctx.drawImage(videoRef.current, 0, 0, vw, vh)
          } catch (canvasError) {
            console.warn("Canvas fallback error:", canvasError)
          }
        }, 500) // Slightly slower interval for fallback
      }
    }

    const handleDetected = (text: string) => {
      // Stop stream immediately on detection
      cleanup()
      onDetected(String(text))
      onClose?.()
    }

    const cleanup = () => {
      if (frameId) cancelAnimationFrame(frameId)
      if (intervalId) clearInterval(intervalId)
      try {
        zxingRef.current?.reset()
      } catch {}
      zxingRef.current = null
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
    }

    start()

    return () => {
      cleanup()
    }
  }, [onDetected, onClose])

  return (
    <div className="space-y-3">
      <div className="relative">
        <video ref={videoRef} className="w-full rounded border bg-black/50" playsInline muted />
        <div className="absolute inset-0 border-2 border-white/40 rounded pointer-events-none" />
      </div>
      <canvas ref={canvasRef} className="hidden" />
      {isStarting && <p className="text-sm text-muted-foreground">Starting camera…</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          className="px-3 py-2 text-sm border rounded"
          onClick={async () => {
            try {
              const stream = streamRef.current
              const track = stream?.getVideoTracks?.()[0]
              if (!track) return
              const capabilities: any = track.getCapabilities?.()
              if (capabilities?.torch) {
                await track.applyConstraints({ advanced: [{ torch: !torchOn }] } as any)
                setTorchOn((v) => !v)
              }
            } catch (e) {
              console.warn("Torch toggle error:", e)
            }
          }}
        >
          {torchOn ? "Turn torch off" : "Turn torch on"}
        </button>
      </div>
      {!supportsBarcodeDetector && !error && (
        <p className="text-xs text-muted-foreground">
          Tip: Your browser may not support native barcode scanning. Detection may be limited. For best results, use
          Chrome/Edge on mobile.
        </p>
      )}
    </div>
  )
}
