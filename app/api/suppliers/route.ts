import { getDatabase } from "@/lib/mongodb"
import type { Supplier } from "@/lib/models/supplier"
import { ObjectId } from "mongodb"
import { type NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(request: NextRequest) {
  try {
    const db = await getDatabase()
    const suppliers = await db.collection("suppliers").find({}).sort({ created_at: -1 }).toArray()
    return NextResponse.json({ suppliers })
  } catch (error) {
    console.error("Suppliers API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDatabase()
    const body = await request.json()
    const supplier: Supplier = {
      name: body.name,
      email: body.email,
      phone: body.phone,
      address: body.address,
      contact_person: body.contact_person,
      created_at: new Date(),
      updated_at: new Date(),
    }

    const result = await db.collection("suppliers").insertOne(supplier)

    return NextResponse.json({
      success: true,
      supplierId: result.insertedId,
      message: "Supplier created successfully",
    })
  } catch (error) {
    console.error("Create supplier API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const db = await getDatabase()
    const body = await request.json()
    const { id, ...updateData } = body

    updateData.updated_at = new Date()

    const result = await db.collection("suppliers").updateOne({ _id: new ObjectId(id) }, { $set: updateData })

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Supplier not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: "Supplier updated successfully",
    })
  } catch (error) {
    console.error("Update supplier API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const db = await getDatabase()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Supplier ID is required" }, { status: 400 })
    }

    const result = await db.collection("suppliers").deleteOne({ _id: new ObjectId(id) })

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Supplier not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: "Supplier deleted successfully",
    })
  } catch (error) {
    console.error("Delete supplier API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
