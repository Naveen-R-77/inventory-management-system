import { getDatabase } from "@/lib/mongodb"
import type { Sale } from "@/lib/models/sale"
import { ObjectId } from "mongodb"
import { type NextRequest, NextResponse } from "next/server"
import { emitSaleEvent, emitNotificationEvent } from "@/lib/event-bus"

export const runtime = "nodejs"

export async function GET(request: NextRequest) {
  try {
    const db = await getDatabase()
    const { searchParams } = new URL(request.url)
    const limit = Number.parseInt(searchParams.get("limit") || "50")

    const sales = await db.collection("sales").find({}).sort({ created_at: -1 }).limit(limit).toArray()

    return NextResponse.json({ sales })
  } catch (error) {
    console.error("Sales API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDatabase()
    const body = await request.json()

    const { items, payment_method, customer_name, customer_phone } = body

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Sale items are required" }, { status: 400 })
    }

    // Validate that none of the items reference expired products
    try {
      const productIds = items.map((it: any) => new ObjectId(it.product_id))
      const productDocs = await db
        .collection("products")
        .find({ _id: { $in: productIds } })
        .project({ expiry_date: 1, name: 1 })
        .toArray()
      const now = new Date()
      const expiredSet = new Set<string>()
      for (const p of productDocs) {
        const exp = (p as any)?.expiry_date ? new Date((p as any).expiry_date) : null
        // Block products that are expired or expiring today
        if (exp && exp <= now) {
          expiredSet.add(String(p._id))
        }
      }
      if (expiredSet.size > 0) {
        const expiredNames = productDocs
          .filter((p) => expiredSet.has(String(p._id)))
          .map((p: any) => p.name || "Unknown Product")
        return NextResponse.json(
          {
            error: "Cannot bill expired products",
            details: {
              expired_products: expiredNames,
            },
          },
          { status: 400 },
        )
      }
    } catch (e) {
      console.warn("Expiry validation failed (treating as server error)", e)
      return NextResponse.json({ error: "Failed to validate product expiry" }, { status: 500 })
    }

    // Calculate total
    const total_amount = items.reduce((sum: number, item: any) => sum + item.quantity * item.unit_price, 0)

    const sale: Sale = {
      total_amount,
      payment_method,
      customer_name,
      customer_phone,
      items: items.map((item: any) => ({
        product_id: new ObjectId(item.product_id),
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.quantity * item.unit_price,
      })),
      created_at: new Date(),
      updated_at: new Date(),
    }

    const result = await db.collection("sales").insertOne(sale)

    // Update stock quantities
    for (const item of items) {
      const productId = new ObjectId(item.product_id)
      await db.collection("products").updateOne(
        { _id: productId },
        {
          $inc: { stock_quantity: -item.quantity },
          $set: { updated_at: new Date() },
        },
      )

      // Check low stock threshold and create a notification if needed
      const product = await db.collection("products").findOne({ _id: productId })
      if (product) {
        const stockQty = Number(product.stock_quantity ?? 0)
        const minStock = Number(product.min_stock_level ?? 0)
        const reorderLevel = Number(
          product.reorder_level ?? product.min_stock_level ?? 0,
        )
        const costPrice = Number(product.cost_price ?? 0)
        const productAutoQty = Number(product.auto_order_quantity ?? 0)
        const supplierId = product.supplier_id ?? null
        if (Number.isFinite(stockQty) && Number.isFinite(minStock) && stockQty <= minStock) {
          const lowStockNotification = {
            type: "low_stock",
            title: `Low stock: ${product.name ?? "Product"}`,
            message: `${product.name ?? "Product"} has reached the minimum stock level (${stockQty}/${minStock}).`,
            is_read: false,
            created_at: new Date(),
            updated_at: new Date(),
            products: {
              name: product.name ?? "",
              barcode: product.barcode ?? "",
            },
          }

          const ins = await db.collection("notifications").insertOne(lowStockNotification)

          try {
            emitNotificationEvent({
              type: "created",
              payload: {
                id: ins.insertedId.toString(),
                type: lowStockNotification.type,
                title: lowStockNotification.title,
                message: lowStockNotification.message,
                is_read: false,
                created_at: lowStockNotification.created_at.toISOString(),
                products: lowStockNotification.products,
              },
            })
          } catch (e) {
            console.warn("Failed to emit low stock notification event", e)
          }
        }
        // Auto reorder when crossing reorder level
        if (
          Number.isFinite(stockQty) &&
          Number.isFinite(reorderLevel) &&
          stockQty <= reorderLevel &&
          Number(item.quantity ?? 0) > 0
        ) {
          try {
            // Use per-product auto_order_quantity or global setting
            let defaultOrderQty = Number.isFinite(productAutoQty) && productAutoQty > 0 ? productAutoQty : 200
            try {
              const settingsDoc = await db.collection("settings").findOne({ _id: "global" } as any)
              const globalDefault = Number(settingsDoc?.default_auto_order_quantity ?? 200)
              if (!(Number.isFinite(defaultOrderQty) && defaultOrderQty > 0)) defaultOrderQty = globalDefault
            } catch {}
            const itemTotal = defaultOrderQty * (Number.isFinite(costPrice) ? costPrice : 0)
            const poDoc = {
              supplier_id: supplierId,
              suppliers: { name: product.supplier_name ?? product.suppliers?.name ?? "" },
              status: "auto_generated",
              total_amount: itemTotal,
              order_date: new Date(),
              expected_delivery: null,
              notes: `Auto order for low stock: ${product.name ?? "Product"}`,
              purchase_order_items: [
                {
                  product_id: productId,
                  products: { name: product.name ?? "" },
                  quantity: defaultOrderQty,
                  unit_price: Number.isFinite(costPrice) ? costPrice : 0,
                  total_price: itemTotal,
                },
              ],
              created_at: new Date(),
              updated_at: new Date(),
            }

            const poInsert = await db.collection("purchase_orders").insertOne(poDoc)

            // Emit notification about auto order
            const autoOrderNotification = {
              type: "auto_order",
              title: `Auto order created: ${product.name ?? "Product"}`,
              message: `Automatic purchase order created for ${product.name ?? "Product"} (Qty: ${defaultOrderQty}).`,
              is_read: false,
              created_at: new Date(),
              updated_at: new Date(),
              products: { name: product.name ?? "", barcode: product.barcode ?? "" },
            }
            const insAuto = await db.collection("notifications").insertOne(autoOrderNotification)
            emitNotificationEvent({
              type: "created",
              payload: {
                id: insAuto.insertedId.toString(),
                type: autoOrderNotification.type,
                title: autoOrderNotification.title,
                message: autoOrderNotification.message,
                is_read: false,
                created_at: autoOrderNotification.created_at.toISOString(),
                products: autoOrderNotification.products,
              },
            })

            // Best-effort: send email to supplier if available
            try {
              if (supplierId) {
                const emailSubject = `Auto Order PO-${String(poInsert.insertedId).slice(-8)} for ${product.name ?? "Product"}`
                const emailMessage = `Hello {{supplier_name}},\n\nAn automatic purchase order has been created due to low stock.\n\nProduct: ${product.name ?? ""}\nQuantity: ${defaultOrderQty}\nPO ID: ${String(poInsert.insertedId)}\nPortal: ${process.env.NEXT_PUBLIC_APP_URL || ""}/suppliers/portal\n\nPlease review and confirm.\n\nThank you.`
                await fetch(`${process.env.NEXT_PUBLIC_APP_URL || ""}/api/notifications/send-email`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    supplierId: typeof supplierId === "string" ? supplierId : String(supplierId),
                    type: "auto_order",
                    productId: String(productId),
                    subject: emailSubject,
                    message: emailMessage,
                  }),
                }).catch(() => {})
              }
            } catch {}
          } catch (e) {
            console.warn("Auto reorder creation failed", e)
          }
        }
      }
    }

    // Emit sales created event for SSE consumers
    try {
      emitSaleEvent({
        type: "created",
        payload: {
          id: result.insertedId.toString(),
          total_amount,
          payment_method,
          created_at: sale.created_at.toISOString(),
          sale_items: sale.items.map((it) => ({ quantity: it.quantity, products: { name: it.product_name } })),
        },
      })
    } catch (e) {
      console.warn("Failed to emit sale created event", e)
    }

    return NextResponse.json({
      success: true,
      saleId: result.insertedId,
      message: "Sale processed successfully",
    })
  } catch (error) {
    console.error("Process sale API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
