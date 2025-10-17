import { getDatabase } from "@/lib/mongodb"
import { type NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const { barcode } = await request.json()

    if (!barcode) {
      return NextResponse.json({ error: "Barcode is required" }, { status: 400 })
    }

    const db = await getDatabase()
    const product = await db.collection("products").findOne({ barcode })

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    // Check if product is expired
    const isExpired = product.expiry_date && new Date(product.expiry_date) <= new Date()

    // Check stock availability
    const isOutOfStock = (product.stock_quantity ?? 0) <= 0

    return NextResponse.json({
      product: {
        id: product._id?.toString?.() ?? product.id ?? "",
        name: product.name,
        category: product.category,
        barcode: product.barcode,
        price: product.price,
        stock_quantity: product.stock_quantity,
        expiry_date: product.expiry_date,
        location: product.location ?? "",
      },
      isExpired,
      isOutOfStock,
      canSell: !isExpired && !isOutOfStock,
    })
  } catch (error) {
    console.error("Scan API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
