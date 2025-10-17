import { getDatabase } from "@/lib/mongodb"
import type { Notification } from "@/lib/models/notification"
import { ObjectId } from "mongodb"
import { type NextRequest, NextResponse } from "next/server"
import { emitNotificationEvent } from "@/lib/event-bus"

export const runtime = "nodejs"

export async function GET() {
  try {
    const db = await getDatabase()
    const docs = await db.collection("notifications").find({}).sort({ created_at: -1 }).limit(50).toArray()

    const notifications = docs.map((d: any) => ({
      id: d._id?.toString?.() ?? d.id ?? "",
      type: d.type,
      title: d.title,
      message: d.message,
      is_read: Boolean(d.is_read),
      created_at: (d.created_at instanceof Date ? d.created_at : new Date(d.created_at)).toISOString(),
      products: d.products,
    }))

    return NextResponse.json({ notifications })
  } catch (error) {
    console.error("Notifications API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDatabase()
    const body = await request.json()

    const notification: Notification = {
      type: body.type,
      title: body.title,
      message: body.message,
      is_read: false,
      created_at: new Date(),
      updated_at: new Date(),
    }

    const result = await db.collection("notifications").insertOne(notification)

    // Emit SSE event for newly created notification
    try {
      emitNotificationEvent({
        type: "created",
        payload: {
          id: result.insertedId.toString(),
          type: notification.type,
          title: notification.title,
          message: notification.message,
          is_read: notification.is_read,
          created_at: notification.created_at.toISOString(),
        },
      })
    } catch (e) {
      // non-fatal
      console.warn("Failed to emit create notification event", e)
    }

    return NextResponse.json({
      success: true,
      notificationId: result.insertedId,
      message: "Notification created successfully",
    })
  } catch (error) {
    console.error("Create notification API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const db = await getDatabase()
    const body = await request.json()
    const { id, is_read } = body

    const result = await db.collection("notifications").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          is_read,
          updated_at: new Date(),
        },
      },
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 })
    }

    // Emit SSE event for updated notification
    try {
      emitNotificationEvent({
        type: "updated",
        payload: { id: String(id), is_read: Boolean(is_read) },
      })
    } catch (e) {
      console.warn("Failed to emit update notification event", e)
    }

    return NextResponse.json({
      success: true,
      message: "Notification updated successfully",
    })
  } catch (error) {
    console.error("Update notification API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const db = await getDatabase()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Notification ID is required" }, { status: 400 })
    }

    const result = await db.collection("notifications").deleteOne({ _id: new ObjectId(id) })

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 })
    }

    // Emit SSE event for deleted notification
    try {
      emitNotificationEvent({ type: "deleted", payload: { id: String(id) } })
    } catch (e) {
      console.warn("Failed to emit delete notification event", e)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete notification API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

