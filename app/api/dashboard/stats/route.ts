import { getDatabase } from "@/lib/mongodb"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const db = await getDatabase()

    // Get dashboard statistics
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
    const [
      totalProducts,
      lowStockCount,
      todaySalesCount,
      todayRevenueAgg,
      recentNotifications,
    ] = await Promise.all([
      db.collection("products").countDocuments(),
      db.collection("products").countDocuments({ $expr: { $lte: ["$stock_quantity", "$min_stock_level"] } }),
      db.collection("sales").countDocuments({ created_at: { $gte: since } }),
      db
        .collection("sales")
        .aggregate([
          { $match: { created_at: { $gte: since } } },
          { $group: { _id: null, total: { $sum: "$total_amount" } } },
        ])
        .toArray(),
      db
        .collection("notifications")
        .find({ is_read: false })
        .project({ _id: 1, title: 1, message: 1, created_at: 1 })
        .sort({ created_at: -1 })
        .limit(5)
        .toArray(),
    ])

    const totalSalesAmount = todayRevenueAgg?.[0]?.total ?? 0

    return NextResponse.json({
      stats: {
        totalProducts,
        lowStockCount,
        todaySales: todaySalesCount,
        todayRevenue: totalSalesAmount,
        unreadNotifications: recentNotifications.length,
      },
      recentNotifications,
    })
  } catch (error) {
    console.error("Dashboard stats API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
