import { getDatabase } from "@/lib/mongodb"
import { type NextRequest, NextResponse } from "next/server"
import { sendEmail } from "@/lib/email"

interface EmailRequest {
  supplierId: string
  type: "low_stock" | "auto_order" | "expired"
  productId?: string
  subject: string
  message: string
}

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const { supplierId, type, productId, subject, message }: EmailRequest = await request.json()

    const db = await getDatabase()
    const supplier = await db.collection("suppliers").findOne({ _id: new (await import("mongodb")).ObjectId(supplierId) })

    if (!supplier) {
      return NextResponse.json({ error: "Supplier not found" }, { status: 404 })
    }

    // Get product details if provided
    let product = null
    if (productId) {
      const prod = await db
        .collection("products")
        .findOne({ _id: new (await import("mongodb")).ObjectId(productId) })
      if (prod) product = prod
    }

    const finalSubject = subject
    const finalText = message.replace("{{supplier_name}}", supplier.name)
    // Structured variables for EmailJS template personalization
    const templateVars: Record<string, any> = {
      supplier: supplier.name,
      product: (product as any)?.name ?? "",
      quantity: Number((product as any)?.stock_quantity ?? 0),
    }

    await sendEmail({
      to: supplier.email,
      subject: finalSubject,
      text: finalText,
      templateVars,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Send email API error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
