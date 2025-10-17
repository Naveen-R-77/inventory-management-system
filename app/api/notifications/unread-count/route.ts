import { getDatabase } from "@/lib/mongodb"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const db = await getDatabase()
    const count = await db.collection("notifications").countDocuments({ is_read: false })
    return NextResponse.json({ unread: count })
  } catch (error) {
    console.error("Unread count API error:", error)
    return NextResponse.json({ unread: 0 }, { status: 500 })
  }
}
