import { NextResponse, type NextRequest } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { hashPassword, setSessionCookie } from "@/lib/auth"

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, role, name, supplier_id } = body || {}

    if (!email || !password || !role || !["owner", "supplier"].includes(role)) {
      return NextResponse.json({ error: "Invalid signup payload" }, { status: 400 })
    }

    const db = await getDatabase()
    const existing = await db.collection("users").findOne({ email })
    if (existing) return NextResponse.json({ error: "Email already in use" }, { status: 409 })

    const password_hash = await hashPassword(password)
    const doc = {
      email,
      name: name ?? "",
      role,
      supplier_id: role === "supplier" ? supplier_id ?? null : null,
      password_hash,
      created_at: new Date(),
      updated_at: new Date(),
    }
    const ins = await db.collection("users").insertOne(doc)

    await setSessionCookie({ userId: String(ins.insertedId), role })

    return NextResponse.json({ success: true, userId: ins.insertedId })
  } catch (e) {
    console.error("Signup error", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


