import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json()

    if (!image) {
      return NextResponse.json({ error: "Image data is required" }, { status: 400 })
    }

    // Use the provided API key
    const apiKey = "AIzaSyCT4CNH_ezhGO2otQXOxSC_PsxVhoYw8sw"

    console.log("🔍 Making Vision API request...")

    const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requests: [
          {
            image: {
              content: image,
            },
            features: [
              {
                type: "TEXT_DETECTION",
                maxResults: 10,
              },
            ],
          },
        ],
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("❌ Vision API error:", response.status, errorData)
      
      // Provide detailed error information
      let errorMessage = `Vision API error: ${response.status}`
      if (response.status === 403) {
        errorMessage = "API key may not have Vision API enabled or has insufficient permissions"
      } else if (response.status === 400) {
        errorMessage = "Invalid request format or image data"
      } else if (response.status === 429) {
        errorMessage = "API quota exceeded or rate limit reached"
      }
      
      return NextResponse.json(
        { 
          error: errorMessage,
          details: errorData,
          fallback: true // Indicate that fallback should be used
        },
        { status: response.status }
      )
    }

    const data = await response.json()

    // Extract and filter barcode-like patterns
    const barcodes: string[] = []
    
    if (data.responses && data.responses[0] && data.responses[0].textAnnotations) {
      const texts = data.responses[0].textAnnotations
      
      for (const text of texts) {
        const detectedText = text.description.trim()
        
        if (isBarcodePattern(detectedText)) {
          barcodes.push(detectedText)
        }
      }
    }

    return NextResponse.json({
      success: true,
      barcodes,
      detectedBarcode: barcodes[0] || null,
    })
  } catch (error: any) {
    console.error("Barcode detection error:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    )
  }
}

function isBarcodePattern(text: string): boolean {
  // Remove any whitespace or special characters
  const cleanText = text.replace(/\s+/g, "").replace(/[^\w]/g, "")
  
  // Check for common barcode patterns
  const patterns = [
    /^\d{8}$/, // EAN-8
    /^\d{12}$/, // UPC-A
    /^\d{13}$/, // EAN-13
    /^\d{14}$/, // ITF-14
    /^[A-Z0-9]{6,}$/, // Code 39/128 (alphanumeric)
    /^\d{6,}$/, // General numeric codes
  ]

  return patterns.some(pattern => pattern.test(cleanText)) && cleanText.length >= 6
}
