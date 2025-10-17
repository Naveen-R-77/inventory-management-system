import { getDatabase } from "@/lib/mongodb"
import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"

export const runtime = "nodejs"

// DEV-ONLY: Seeds minimal data for demo purposes
export async function GET() {
  try {
    const db = await getDatabase()

    // Upsert a demo supplier
    const supplier = {
      name: "Demo Supplier",
      email: "supplier@example.com",
      phone: "+91 98765 43210",
      address: "Chennai, TN",
      contact_person: "Mr. Demo",
      created_at: new Date(),
      updated_at: new Date(),
    }

    const sup = await db.collection("suppliers").findOne({ email: supplier.email })
    const supplierId = sup?._id || (await db.collection("suppliers").insertOne(supplier)).insertedId

    // Upsert a few demo products
    const demoProducts = [
      {
        name: "Parle-G Biscuits 100g",
        description: "Classic glucose biscuits",
        barcode: "8901719101000",
        price: 10,
        cost_price: 8,
        stock_quantity: 200,
        min_stock_level: 20,
        category: "Snacks",
        supplier_id: supplierId as ObjectId,
        location: "Aisle 1 - Shelf A",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: "Amul Milk 500ml",
        description: "Toned milk",
        barcode: "8901262100001",
        price: 28,
        cost_price: 24,
        stock_quantity: 120,
        min_stock_level: 30,
        category: "Dairy",
        supplier_id: supplierId as ObjectId,
        location: "Chiller - Row 2",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: "Fortune Sunflower Oil 1L",
        description: "Refined sunflower oil",
        barcode: "8906007280010",
        price: 160,
        cost_price: 145,
        stock_quantity: 60,
        min_stock_level: 15,
        category: "Grocery",
        supplier_id: supplierId as ObjectId,
        location: "Aisle 4 - Shelf C",
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]

    for (const p of demoProducts) {
      const existing = await db.collection("products").findOne({ barcode: p.barcode })
      if (!existing) {
        await db.collection("products").insertOne(p)
      }
    }

    // Force one product below its min stock to guarantee a low_stock notification appears in UI
    try {
      const pLow = await db.collection("products").findOne({ barcode: demoProducts[2].barcode })
      if (pLow) {
        const minStock = Number(pLow.min_stock_level ?? 0)
        const targetStock = Math.max(0, minStock - 1)
        await db.collection("products").updateOne(
          { _id: pLow._id },
          { $set: { stock_quantity: targetStock, updated_at: new Date() } },
        )

        const existsLow = await db.collection("notifications").findOne({
          type: "low_stock",
          "products.barcode": pLow.barcode,
        })
        if (!existsLow) {
          await db.collection("notifications").insertOne({
            type: "low_stock",
            title: `Low stock: ${pLow.name ?? "Product"}`,
            message: `${pLow.name ?? "Product"} has reached the minimum stock level (${targetStock}/${minStock}).`,
            is_read: false,
            created_at: new Date(),
            updated_at: new Date(),
            products: { name: pLow.name ?? "", barcode: pLow.barcode ?? "" },
          })
        }
      }
    } catch {}

    // Create a sample sale using two demo products (idempotent-ish: skip if a recent identical sale exists)
    try {
      const p1 = await db.collection("products").findOne({ barcode: demoProducts[0].barcode })
      const p2 = await db.collection("products").findOne({ barcode: demoProducts[1].barcode })

      if (p1 && p2) {
        const recentSameSale = await db
          .collection("sales")
          .findOne({
            "items.0.product_id": p1._id,
            "items.1.product_id": p2._id,
            customer_name: "Walk-in Demo",
          })

        if (!recentSameSale) {
          const saleItems = [
            {
              product_id: p1._id as ObjectId,
              product_name: p1.name ?? "",
              quantity: 2,
              unit_price: Number(p1.price ?? 0),
              total_price: 2 * Number(p1.price ?? 0),
            },
            {
              product_id: p2._id as ObjectId,
              product_name: p2.name ?? "",
              quantity: 1,
              unit_price: Number(p2.price ?? 0),
              total_price: 1 * Number(p2.price ?? 0),
            },
          ]
          const total_amount = saleItems.reduce((s, it) => s + Number(it.total_price ?? 0), 0)

          const saleDoc = {
            items: saleItems,
            total_amount,
            payment_method: "cash",
            customer_name: "Walk-in Demo",
            customer_phone: "",
            created_at: new Date(),
            updated_at: new Date(),
          }

          const insSale = await db.collection("sales").insertOne(saleDoc)

          // Decrement stocks accordingly (best-effort)
          for (const it of saleItems) {
            await db.collection("products").updateOne(
              { _id: it.product_id },
              { $inc: { stock_quantity: -Number(it.quantity ?? 0) }, $set: { updated_at: new Date() } },
            )
          }

          // Create demo notifications
          const infoNotif = {
            type: "info",
            title: "Demo data seeded",
            message: `Seeded supplier, products and a sample sale (#${String(insSale.insertedId).slice(-6)})`,
            is_read: false,
            created_at: new Date(),
            updated_at: new Date(),
            products: { name: p1.name ?? "", barcode: p1.barcode ?? "" },
          }
          await db.collection("notifications").insertOne(infoNotif)

          // If any product hits low stock, create a low_stock notification
          const refetchedP1 = await db.collection("products").findOne({ _id: p1._id })
          if (refetchedP1) {
            const stockQty = Number(refetchedP1.stock_quantity ?? 0)
            const minStock = Number(refetchedP1.min_stock_level ?? 0)
            if (Number.isFinite(stockQty) && Number.isFinite(minStock) && stockQty <= minStock) {
              await db.collection("notifications").insertOne({
                type: "low_stock",
                title: `Low stock: ${refetchedP1.name ?? "Product"}`,
                message: `${refetchedP1.name ?? "Product"} reached minimum stock (${stockQty}/${minStock}).`,
                is_read: false,
                created_at: new Date(),
                updated_at: new Date(),
                products: { name: refetchedP1.name ?? "", barcode: refetchedP1.barcode ?? "" },
              })
            }
          }
        }
      }
    } catch {}

    return NextResponse.json({ ok: true, message: "Seed completed", supplierId: supplierId.toString() })
  } catch (error) {
    console.error("Seed error:", error)
    return NextResponse.json({ ok: false, error: (error as Error).message }, { status: 500 })
  }
}
