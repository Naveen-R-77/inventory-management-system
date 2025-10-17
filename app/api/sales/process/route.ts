import { getDatabase } from "@/lib/mongodb"
import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { emitNotificationEvent, emitSaleEvent } from "@/lib/event-bus"

interface CartItem {
  id: string
  quantity: number
  price: number
}

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const { cart, paymentMethod, total } = await request.json()

    if (!cart || cart.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 })
    }

    const db = await getDatabase()

    // Create sale document
    const saleDoc = {
      total_amount: Number(total ?? 0),
      payment_method: paymentMethod,
      items: cart.map((item: CartItem) => ({
        product_id: item.id,
        product_name: "", // optional
        quantity: Number(item.quantity ?? 0),
        unit_price: Number(item.price ?? 0),
        total_price: Number(item.quantity ?? 0) * Number(item.price ?? 0),
      })),
      created_at: new Date(),
      updated_at: new Date(),
    }

    const result = await db.collection("sales").insertOne(saleDoc)

    // Update stock quantities for each item
    for (const item of cart as CartItem[]) {
      const productId = new ObjectId(item.id)
      await db
        .collection("products")
        .updateOne({ _id: productId }, { $inc: { stock_quantity: -Number(item.quantity ?? 0) }, $set: { updated_at: new Date() } })

      // Check low stock and create notification if needed, and auto-create purchase order when at reorder level
      const product = await db.collection("products").findOne({ _id: productId })
      if (product) {
        const stockQty = Number(product.stock_quantity ?? 0)
        const minStock = Number(product.min_stock_level ?? 0)
        const reorderLevel = Number(
          product.reorder_level ?? product.min_stock_level ?? 0,
        )
        const costPrice = Number(product.cost_price ?? 0)
        const productAutoQty = Number(product.auto_order_quantity ?? 0)
        if (Number.isFinite(stockQty) && Number.isFinite(minStock) && stockQty <= minStock) {
          const lowStockNotification = {
            type: "low_stock",
            title: `Low stock: ${product.name ?? "Product"}`,
            message: `${product.name ?? "Product"} has reached the minimum stock level (${stockQty}/${minStock}).`,
            is_read: false,
            created_at: new Date(),
            updated_at: new Date(),
            products: { name: product.name ?? "", barcode: product.barcode ?? "" },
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
            console.warn("Failed to emit low stock notification event (process)", e)
          }

          // Best-effort: send low stock email to supplier if available
          try {
            if (product.supplier_id) {
              const emailSubject = `Low Stock Alert: ${product.name ?? "Product"}`
              const emailMessage = `Dear {{supplier_name}},\n\nThis is an automated alert from Smart Supermarket.\n\nProduct: ${product.name ?? ""}\nCurrent Stock: ${stockQty}\nMinimum Level: ${minStock}\n\nPlease arrange restocking at the earliest convenience.\n\nThank you.`
              const baseUrl = process.env.NEXT_PUBLIC_APP_URL || ""
              await fetch(`${baseUrl}/api/notifications/send-email`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  supplierId: typeof product.supplier_id === "string" ? product.supplier_id : String(product.supplier_id),
                  type: "low_stock",
                  productId: String(productId),
                  subject: emailSubject,
                  message: emailMessage,
                }),
              }).catch(() => {})
            }
          } catch {}
        }

        // Auto reorder when crossing reorder level
        if (
          Number.isFinite(stockQty) &&
          Number.isFinite(reorderLevel) &&
          stockQty <= reorderLevel &&
          Number(item.quantity ?? 0) > 0
        ) {
          try {
            let defaultOrderQty = Number.isFinite(productAutoQty) && productAutoQty > 0 ? productAutoQty : 200
            try {
              // settings collection uses a string key for _id ("global"), cast filter to any to satisfy types
              const settingsDoc = await db.collection("settings").findOne({ _id: "global" } as any)
              const globalDefault = Number(settingsDoc?.default_auto_order_quantity ?? 200)
              if (!(Number.isFinite(defaultOrderQty) && defaultOrderQty > 0)) defaultOrderQty = globalDefault
            } catch {}
            const itemTotal = defaultOrderQty * (Number.isFinite(costPrice) ? costPrice : 0)
            const poDoc = {
              supplier_id: product.supplier_id ?? null,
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
              if (product.supplier_id) {
                const emailSubject = `Auto Order PO-${String(poInsert.insertedId).slice(-8)} for ${product.name ?? "Product"}`
                const emailMessage = `Hello {{supplier_name}},\n\nAn automatic purchase order has been created due to low stock.\n\nProduct: ${product.name ?? ""}\nQuantity: ${defaultOrderQty}\nPO ID: ${String(poInsert.insertedId)}\nPortal: ${process.env.NEXT_PUBLIC_APP_URL || ""}/suppliers/portal\n\nPlease review and confirm.\n\nThank you.`
                await fetch(`${process.env.NEXT_PUBLIC_APP_URL || ""}/api/notifications/send-email`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    supplierId: typeof product.supplier_id === "string" ? product.supplier_id : String(product.supplier_id),
                    type: "auto_order",
                    productId: String(productId),
                    subject: emailSubject,
                    message: emailMessage,
                  }),
                }).catch(() => {})
              }
            } catch {}
          } catch (e) {
            console.warn("Auto reorder creation failed (process)", e)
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
          total_amount: Number(total ?? 0),
          payment_method: paymentMethod,
          created_at: (saleDoc.created_at as Date).toISOString(),
          sale_items: saleDoc.items.map((it: any) => ({ quantity: it.quantity, products: { name: it.product_name } })),
        },
      })
    } catch (e) {
      console.warn("Failed to emit sale created event (process)", e)
    }

    return NextResponse.json({ success: true, saleId: result.insertedId, message: "Sale processed successfully" })
  } catch (error) {
    console.error("Process sale API error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
