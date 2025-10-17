import { getDatabase } from "@/lib/mongodb"
import { NextResponse, type NextRequest } from "next/server"
import { sendEmail } from "@/lib/email"

export const runtime = "nodejs"

// POST /api/notifications/bulk-reorder
// Body (optional): { limitPerSupplier?: number }
// Sends low-stock reorder emails for all products where stock_quantity <= min_stock_level
export async function POST(req: NextRequest) {
  try {
    const db = await getDatabase()
    const { ObjectId } = await import("mongodb")
    const body = await req.json().catch(() => ({}))
    const limitPerSupplier: number | undefined = Number.isFinite(Number(body.limitPerSupplier))
      ? Number(body.limitPerSupplier)
      : undefined

    // Find low-stock products and join supplier
    const lowStock = await db
      .collection("products")
      .aggregate([
        { $match: { $expr: { $lte: ["$stock_quantity", "$min_stock_level"] } } },
        {
          $lookup: {
            from: "suppliers",
            localField: "supplier_id",
            foreignField: "_id",
            as: "supplier",
          },
        },
        { $unwind: { path: "$supplier", preserveNullAndEmptyArrays: true } },
      ])
      .toArray()

    if (!lowStock || lowStock.length === 0) {
      return NextResponse.json({ success: true, sent: 0, message: "No low-stock products found" })
    }

    // Optionally limit per supplier
    const bySupplier = new Map<string, any[]>()
    for (const p of lowStock) {
      const key = String(p.supplier?._id || "")
      if (!key) continue
      if (!bySupplier.has(key)) bySupplier.set(key, [])
      const arr = bySupplier.get(key)!
      if (!limitPerSupplier || arr.length < limitPerSupplier) arr.push(p)
    }

    const results: Array<{ supplier: string; email: string; product: string; status: string; error?: string }> = []

    for (const [_, products] of bySupplier.entries()) {
      for (const product of products) {
        try {
          const supplier = product.supplier
          if (!supplier?.email) {
            results.push({ supplier: supplier?.name || "", email: "", product: product.name || "", status: "skipped", error: "No supplier email" })
            continue
          }

          const subject = `Low Stock Alert: ${product.name || "Product"}`
          const message = `Dear {{supplier_name}},\n\nThis is an automated alert from Smart Supermarket.\n\nProduct: ${product.name || ""}\nCurrent Stock: ${Number(product.stock_quantity ?? 0)}\nMinimum Level: ${Number(product.min_stock_level ?? 0)}\n\nPlease arrange restocking at the earliest convenience.\n\nThank you.`

          await sendEmail({
            to: String(supplier.email),
            subject,
            text: message.replace("{{supplier_name}}", String(supplier.name || "Supplier")),
            templateVars: {
              supplier: String(supplier.name || ""),
              product: String(product.name || ""),
              quantity: Number(product.stock_quantity ?? 0),
            },
          })

          results.push({ supplier: supplier.name || "", email: supplier.email || "", product: product.name || "", status: "sent" })
        } catch (err) {
          results.push({ supplier: product.supplier?.name || "", email: product.supplier?.email || "", product: product.name || "", status: "failed", error: err instanceof Error ? err.message : "Unknown error" })
        }
      }
    }

    const sent = results.filter((r) => r.status === "sent").length
    const failed = results.filter((r) => r.status === "failed").length

    return NextResponse.json({ success: true, sent, failed, details: results })
  } catch (error) {
    console.error("Bulk reorder email API error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
