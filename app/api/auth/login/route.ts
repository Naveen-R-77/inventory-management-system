import { NextResponse, type NextRequest } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { setSessionCookie, verifyPassword } from "@/lib/auth"

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body || {}
    if (!email || !password) return NextResponse.json({ error: "Missing credentials" }, { status: 400 })

    const db = await getDatabase()
    const user = await db.collection("users").findOne({ email })
    if (!user) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })

    const ok = await verifyPassword(String(password), String(user.password_hash || ""))
    if (!ok) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })

    await setSessionCookie({ userId: String(user._id), role: user.role === "supplier" ? "supplier" : "owner" })

    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("Login error", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


