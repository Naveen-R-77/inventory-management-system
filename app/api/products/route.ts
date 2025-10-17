import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { type NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

// GET with optional search/category, otherwise returns recent list with projection
export async function GET(request: NextRequest) {
  try {
    const db = await getDatabase()
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const category = searchParams.get("category")

    if (search || category) {
      const query: any = {}
      if (search) {
        query.$or = [{ name: { $regex: search, $options: "i" } }, { barcode: search }]
      }
      if (category) {
        query.category = category
      }

      const products = await db
        .collection("products")
        .aggregate([
          { $match: query },
          {
            $lookup: {
              from: "suppliers",
              localField: "supplier_id",
              foreignField: "_id",
              as: "supplier",
            },
          },
          { $unwind: { path: "$supplier", preserveNullAndEmptyArrays: true } },
          { $sort: { created_at: -1 } },
        ])
        .toArray()
      return NextResponse.json({ products })
    }

    const docs = await db
      .collection("products")
      .aggregate([
        {
          $lookup: {
            from: "suppliers",
            localField: "supplier_id",
            foreignField: "_id",
            as: "supplier",
          },
        },
        { $unwind: { path: "$supplier", preserveNullAndEmptyArrays: true } },
        { $sort: { created_at: -1 } },
        { $limit: 100 },
        {
          $project: {
            name: 1,
            barcode: 1,
            category: 1,
            price: 1,
            cost_price: 1,
            stock_quantity: 1,
            min_stock_level: 1,
            reorder_level: 1,
            auto_order_quantity: 1,
            location: 1,
            expiry_date: 1,
            supplier: { name: "$supplier.name" },
          },
        },
      ])
      .toArray()

    const products = docs.map((d: any) => ({
      _id: d._id?.toString?.() ?? d._id ?? "",
      name: d.name,
      barcode: d.barcode,
      category: d.category ?? "",
      price: Number(d.price ?? 0),
      cost_price: Number(d.cost_price ?? 0),
      stock_quantity: Number(d.stock_quantity ?? 0),
      min_stock_level: Number(d.min_stock_level ?? 0),
      reorder_level: Number(d.reorder_level ?? 0),
      location: d.location,
      auto_order_quantity: Number(d.auto_order_quantity ?? 0),
      // Ensure expiry_date is included so clients can enforce no-billing on expired items
      expiry_date: d.expiry_date ? new Date(d.expiry_date).toISOString() : undefined,
      supplier: d.supplier ? { name: d.supplier.name ?? "" } : undefined,
    }))
    return NextResponse.json({ products })
  } catch (error) {
    console.error("Products GET error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDatabase()
    const body = await request.json()

    const doc: any = {
      name: body.name,
      description: body.description ?? "",
      category: body.category ?? "",
      barcode: body.barcode,
      price: Number(body.price ?? 0),
      cost_price: Number(body.cost_price ?? 0),
      stock_quantity: Number(body.stock_quantity ?? 0),
      min_stock_level: Number(body.min_stock_level ?? 0),
      reorder_level: Number(body.reorder_level ?? 0),
      auto_order_quantity: Number(body.auto_order_quantity ?? 0),
      location: body.location ?? "",
      expiry_date: null as Date | null,
      created_at: new Date(),
      updated_at: new Date(),
    }
    // parse expiry_date if provided (YYYY-MM-DD or ISO)
    if (body.expiry_date) {
      const parsed = new Date(body.expiry_date)
      if (!isNaN(parsed.getTime())) {
        doc.expiry_date = parsed
      }
    }
    if (body.supplier_id) {
      try {
        doc.supplier_id = new ObjectId(body.supplier_id)
      } catch {
        doc.supplier_id = null
      }
    } else {
      doc.supplier_id = null
    }

    const res = await db.collection("products").insertOne(doc)
    return NextResponse.json({ id: res.insertedId })
  } catch (error) {
    console.error("Products POST error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const db = await getDatabase()
    const body = await request.json()
    const { id, ...updateData } = body

    if (updateData.supplier_id) {
      try {
        updateData.supplier_id = new ObjectId(updateData.supplier_id)
      } catch {
        updateData.supplier_id = null
      }
    }
    ;(updateData as any).updated_at = new Date()
    // parse expiry_date if provided
    if (Object.prototype.hasOwnProperty.call(updateData, "expiry_date")) {
      const v = (updateData as any).expiry_date
      if (v) {
        const d = new Date(v)
        ;(updateData as any).expiry_date = isNaN(d.getTime()) ? null : d
      } else {
        ;(updateData as any).expiry_date = null
      }
    }

    const result = await db.collection("products").updateOne({ _id: new ObjectId(id) }, { $set: updateData })
    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }
    return NextResponse.json({ success: true, message: "Product updated successfully" })
  } catch (error) {
    console.error("Update product API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const db = await getDatabase()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 })
    }
    const result = await db.collection("products").deleteOne({ _id: new ObjectId(id) })
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }
    return NextResponse.json({ success: true, message: "Product deleted successfully" })
  } catch (error) {
    console.error("Delete product API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
