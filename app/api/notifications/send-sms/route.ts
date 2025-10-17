import { NextResponse, type NextRequest } from "next/server"

interface SmsRequest {
  to: string
  message: string
  type?: "low_stock" | "auto_order" | "expired" | "general"
}

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const { to, message, type = "general" }: SmsRequest = await request.json()

    if (!to || !message) {
      return NextResponse.json({ error: "Missing 'to' or 'message'" }, { status: 400 })
    }

    // Stub: integrate an SMS provider here (Twilio, Vonage, etc.)
    const payload = {
      to,
      message,
      type,
      provider: process.env.SMS_PROVIDER || "stub",
      timestamp: new Date().toISOString(),
    }

    console.log("Sending SMS:", payload)

    // Simulate network call
    await new Promise((r) => setTimeout(r, 500))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Send SMS API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


