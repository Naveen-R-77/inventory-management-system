import { getDatabase } from "@/lib/mongodb"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const db = await getDatabase()
    // Using string _id for this singleton doc; cast filter to any to satisfy types
    const settings = (await db.collection("settings").findOne({ _id: "global" } as any)) || {}

    const payload = {
      // For new UI that expects nested data
      data: {
        store_name: typeof (settings as any).store_name === "string" && (settings as any).store_name.trim()
          ? (settings as any).store_name.trim()
          : "SuperMarket",
        currency: typeof (settings as any).currency === "string" && (settings as any).currency.trim()
          ? (settings as any).currency.trim()
          : "INR",
      },
      // Backward compatibility for older callers
      default_auto_order_quantity: Number((settings as any).default_auto_order_quantity ?? 200),
    }

    return NextResponse.json(payload)
  } catch (e) {
    console.error("Settings GET error", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const db = await getDatabase()
    const update: any = {
      default_auto_order_quantity: Number(body.default_auto_order_quantity ?? 200),
      updated_at: new Date(),
    }
    if (typeof body.store_name === "string") update.store_name = body.store_name
    if (typeof body.currency === "string") update.currency = body.currency

    await db
      .collection("settings")
      .updateOne({ _id: "global" } as any, { $set: update, $setOnInsert: { _id: "global", created_at: new Date() } }, { upsert: true })
    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("Settings PUT error", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
