import { getDatabase } from "@/lib/mongodb"
import { NextResponse, type NextRequest } from "next/server"
import { sendEmail } from "@/lib/email"

export const runtime = "nodejs"

// POST /api/notifications/test-reorder
// Body options:
// 1) { supplierId, productId, subject?, message? }
//    - Looks up supplier + product from DB and sends a templated email via EmailJS (or SMTP fallback)
// 2) { to, supplier, product, quantity, subject?, message? }
//    - Sends directly without DB lookups (useful for quick tests)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))

    const subject = body.subject || "Stock Reorder Request"
    const message =
      body.message ||
      "Hello {{supplier_name}},\n\nWe are running low on {{product}}. Current stock is {{quantity}}.\nKindly process a reorder at the earliest.\n\nThank you,\nInventory Team"

    // Direct mode
    if (body.to && body.supplier && body.product && typeof body.quantity !== "undefined") {
      const finalText = message
        .replace("{{supplier_name}}", String(body.supplier))
        .replace("{{product}}", String(body.product))
        .replace("{{quantity}}", String(body.quantity))

      const templateVars = {
        supplier: String(body.supplier),
        product: String(body.product),
        quantity: Number(body.quantity),
      }

      await sendEmail({ to: String(body.to), subject, text: finalText, templateVars })
      return NextResponse.json({ success: true, mode: "direct" })
    }

    // DB lookup mode (enhanced): allow providing only productId. If supplierId missing, infer from product.
    const { supplierId, productId } = body
    if (!productId) {
      return NextResponse.json(
        { error: "Provide either {to, supplier, product, quantity} or at least {productId}." },
        { status: 400 },
      )
    }

    const db = await getDatabase()
    const { ObjectId } = await import("mongodb")

    const product = await db.collection("products").findOne({ _id: new ObjectId(String(productId)) })
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    const effectiveSupplierId = supplierId || String(product.supplier_id || "")
    if (!effectiveSupplierId) {
      return NextResponse.json({ error: "Supplier not found for this product" }, { status: 404 })
    }

    const supplier = await db
      .collection("suppliers")
      .findOne({ _id: new ObjectId(String(effectiveSupplierId)) })
    if (!supplier) {
      return NextResponse.json({ error: "Supplier not found" }, { status: 404 })
    }

    const finalText = String(message)
      .replace("{{supplier_name}}", String(supplier.name || "Supplier"))
      .replace("{{product}}", String(product.name || "Product"))
      .replace("{{quantity}}", String(Number(product.stock_quantity ?? 0)))

    const templateVars = {
      supplier: String(supplier.name || ""),
      product: String(product.name || ""),
      quantity: Number(product.stock_quantity ?? 0),
    }

    await sendEmail({
      to: String(supplier.email || ""),
      subject,
      text: finalText,
      templateVars,
    })

    return NextResponse.json({ success: true, mode: "lookup" })
  } catch (error) {
    console.error("Test reorder email API error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
