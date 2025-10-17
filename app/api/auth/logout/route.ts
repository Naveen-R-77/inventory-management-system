import { NextResponse } from "next/server"
import { clearSessionCookie } from "@/lib/auth"

export const runtime = "nodejs"

export async function POST() {
  try {
    await clearSessionCookie()
    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


