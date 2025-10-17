import { getDatabase } from "@/lib/mongodb"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const db = await getDatabase()
    const docs = await db
      .collection("purchase_orders")
      .find({})
      .sort({ order_date: -1 })
      .limit(100)
      .toArray()

    const purchaseOrders = docs.map((d: any) => ({
      id: d._id?.toString?.() ?? d.id ?? "",
      status: d.status ?? "pending",
      total_amount: Number(d.total_amount ?? 0),
      order_date: (d.order_date instanceof Date ? d.order_date : new Date(d.order_date ?? Date.now())).toISOString(),
      expected_delivery: d.expected_delivery ? new Date(d.expected_delivery).toISOString() : undefined,
      suppliers: { name: d.suppliers?.name ?? d.supplier_name ?? "" },
      purchase_order_items: Array.isArray(d.purchase_order_items)
        ? d.purchase_order_items.map((it: any) => ({
            quantity: Number(it.quantity ?? 0),
            products: { name: it.products?.name ?? it.product_name ?? "" },
          }))
        : [],
    }))

    return NextResponse.json({ purchaseOrders })
  } catch (error) {
    console.error("Purchase Orders GET error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const db = await getDatabase()

    const poDoc = {
      supplier_id: body.supplier_id ?? null,
      suppliers: { name: body.supplier_name ?? "" },
      status: body.status ?? "pending",
      total_amount: Number(body.total_amount ?? 0),
      order_date: new Date(),
      expected_delivery: body.expected_delivery ? new Date(body.expected_delivery) : null,
      notes: body.notes ?? "",
      purchase_order_items: Array.isArray(body.items)
        ? body.items.map((it: any) => ({
            product_id: it.product_id ?? null,
            products: { name: it.product_name ?? "" },
            quantity: Number(it.quantity ?? 0),
            unit_price: Number(it.unit_price ?? 0),
            total_price: Number(it.quantity ?? 0) * Number(it.unit_price ?? 0),
          }))
        : [],
      created_at: new Date(),
      updated_at: new Date(),
    }

    const result = await db.collection("purchase_orders").insertOne(poDoc)

    return NextResponse.json({ success: true, purchaseOrderId: result.insertedId })
  } catch (error) {
    console.error("Purchase Orders POST error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


