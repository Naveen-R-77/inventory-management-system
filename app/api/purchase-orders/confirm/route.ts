import { NextResponse, type NextRequest } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { emitNotificationEvent } from "@/lib/event-bus"
import { sendEmail } from "@/lib/email"

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const { id, action } = await request.json()
    if (!id || !["confirm", "reject"].includes(action)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
    }

    const db = await getDatabase()
    const _id = new ObjectId(id)
    const po = await db.collection("purchase_orders").findOne({ _id })
    if (!po) return NextResponse.json({ error: "Purchase order not found" }, { status: 404 })

    const newStatus = action === "confirm" ? "confirmed" : "rejected"
    await db.collection("purchase_orders").updateOne({ _id }, { $set: { status: newStatus, updated_at: new Date() } })

    // Notify owner via notification SSE
    const notif = {
      type: "auto_order",
      title: `PO ${newStatus}: ${String(_id).slice(-8)}`,
      message: `Purchase order was ${newStatus} by supplier`,
      is_read: false,
      created_at: new Date(),
      updated_at: new Date(),
      products: undefined,
    }
    const ins = await db.collection("notifications").insertOne(notif)
    emitNotificationEvent({
      type: "created",
      payload: {
        id: String(ins.insertedId),
        type: notif.type,
        title: notif.title,
        message: notif.message,
        is_read: false,
        created_at: notif.created_at.toISOString(),
      },
    })

    // Optional: send email to owner alias
    if (process.env.OWNER_EMAIL) {
      await sendEmail({
        to: process.env.OWNER_EMAIL,
        subject: `PO ${newStatus}: ${String(_id).slice(-8)}`,
        text: `The purchase order ${String(_id)} was ${newStatus} by the supplier.`,
      })
    }

    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("PO confirm error", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


