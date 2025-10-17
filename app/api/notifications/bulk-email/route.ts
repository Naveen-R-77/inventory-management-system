import { getDatabase } from "@/lib/mongodb"
import { type NextRequest, NextResponse } from "next/server"

interface BulkEmailRequest {
  type: "low_stock_report" | "weekly_summary" | "urgent_alerts"
  recipients?: string[] // Supplier IDs, if empty sends to all
}

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  try {
    const { type, recipients }: BulkEmailRequest = await request.json()

    const db = await getDatabase()
    const { ObjectId } = await import("mongodb")

    // Get suppliers to send emails to
    let supplierFilter: any = {}
    if (recipients && recipients.length > 0) {
      supplierFilter = { _id: { $in: recipients.map((id) => new ObjectId(id)) } }
    }
    const suppliers = await db.collection("suppliers").find(supplierFilter).toArray()

    if (!suppliers || suppliers.length === 0) {
      return NextResponse.json({ error: "No suppliers found" }, { status: 404 })
    }

    // Get relevant data based on email type
    let emailData: any = {}

    switch (type) {
      case "low_stock_report":
        // Get low stock products (<= 25) and include supplier name/email via lookup
        const lowStockProducts = await db
          .collection("products")
          .aggregate([
            { $match: { stock_quantity: { $lte: 25 } } },
            {
              $lookup: {
                from: "suppliers",
                localField: "supplier_id",
                foreignField: "_id",
                as: "suppliers",
              },
            },
            { $unwind: { path: "$suppliers", preserveNullAndEmptyArrays: true } },
          ])
          .toArray()

        emailData = {
          subject: "Weekly Low Stock Report",
          products: lowStockProducts || [],
        }
        break

      case "weekly_summary":
        // Get weekly summary data
        const oneWeekAgo = new Date()
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

        const [recentSales, recentOrders] = await Promise.all([
          db.collection("sales").find({ created_at: { $gte: oneWeekAgo } }).toArray(),
          db
            .collection("purchase_orders")
            .aggregate([
              { $match: { created_at: { $gte: oneWeekAgo } } },
              {
                $lookup: {
                  from: "suppliers",
                  localField: "supplier_id",
                  foreignField: "_id",
                  as: "suppliers",
                },
              },
            ])
            .toArray(),
        ])

        emailData = {
          subject: "Weekly Business Summary",
          sales: recentSales || [],
          orders: recentOrders || [],
        }
        break

      case "urgent_alerts":
        // Get urgent notifications
        const urgentNotifications = await db
          .collection("notifications")
          .aggregate([
            { $match: { type: { $in: ["expired", "low_stock"] }, is_read: false } },
            {
              $lookup: {
                from: "products",
                localField: "product_id",
                foreignField: "_id",
                as: "products",
              },
            },
            { $unwind: { path: "$products", preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: "suppliers",
                localField: "products.supplier_id",
                foreignField: "_id",
                as: "products.suppliers",
              },
            },
          ])
          .toArray()

        emailData = {
          subject: "Urgent Stock Alerts - Immediate Action Required",
          notifications: urgentNotifications || [],
        }
        break

      default:
        return NextResponse.json({ error: "Invalid email type" }, { status: 400 })
    }

    // Send emails to all suppliers
    const emailResults = []

    for (const supplier of suppliers) {
      try {
        // Generate personalized email content
        const personalizedContent = generateEmailContent(type, supplier, emailData)

        // In a real implementation, send the actual email here
        console.log(`Sending ${type} email to ${supplier.email}:`, personalizedContent)

        // Simulate email sending
        await new Promise((resolve) => setTimeout(resolve, 100))

        emailResults.push({
          supplier: supplier.name,
          email: supplier.email,
          status: "sent",
          timestamp: new Date().toISOString(),
        })
      } catch (error) {
        console.error(`Failed to send email to ${supplier.email}:`, error)
        emailResults.push({
          supplier: supplier.name,
          email: supplier.email,
          status: "failed",
          error: error instanceof Error ? error.message : "Unknown error",
          timestamp: new Date().toISOString(),
        })
      }
    }

    const successCount = emailResults.filter((r) => r.status === "sent").length
    const failureCount = emailResults.filter((r) => r.status === "failed").length

    return NextResponse.json({
      success: true,
      message: `Bulk email campaign completed`,
      results: {
        total: emailResults.length,
        sent: successCount,
        failed: failureCount,
        details: emailResults,
      },
    })
  } catch (error) {
    console.error("Bulk email API error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}

function generateEmailContent(type: string, supplier: any, data: any) {
  switch (type) {
    case "low_stock_report":
      const supplierProducts = data.products.filter((p: any) => p.suppliers?.email === supplier.email)
      return {
        subject: data.subject,
        content: `Dear ${supplier.name},

Here is your weekly low stock report:

${supplierProducts
  .map((p: any) => `- ${p.name}: ${p.stock_quantity} units remaining (Min: ${p.min_stock_level})`)
  .join("\n")}

Please review and let us know your restocking availability.

Best regards,
Smart Supermarket Team`,
      }

    case "weekly_summary":
      return {
        subject: data.subject,
        content: `Dear ${supplier.name},

Weekly Summary:
- Total Sales: ${data.sales.length} transactions
- Purchase Orders: ${data.orders.filter((o: any) => o.suppliers?.name === supplier.name).length}

Thank you for your continued partnership.

Best regards,
Smart Supermarket Team`,
      }

    case "urgent_alerts":
      const supplierAlerts = data.notifications.filter((n: any) => n.products?.suppliers?.email === supplier.email)
      return {
        subject: data.subject,
        content: `Dear ${supplier.name},

URGENT: The following products require immediate attention:

${supplierAlerts.map((n: any) => `- ${n.products?.name}: ${n.message}`).join("\n")}

Please respond as soon as possible.

Best regards,
Smart Supermarket Team`,
      }

    default:
      return {
        subject: "Notification from Smart Supermarket",
        content: `Dear ${supplier.name},

This is an automated notification from Smart Supermarket.

Best regards,
Smart Supermarket Team`,
      }
  }
}
