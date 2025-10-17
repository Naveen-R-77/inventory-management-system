import { getDatabase } from "@/lib/mongodb"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  const startedAt = Date.now()
  try {
    const db = await getDatabase()

    // Try a lightweight command and check required collections
    const admin = (await import("mongodb")).MongoClient
    // Just accessing db object is enough; perform a simple listCollections to validate permissions
    const collections = await db.listCollections().toArray()
    const collectionNames = new Set(collections.map((c) => c.name))

    const required = [
      "products",
      "suppliers",
      "sales",
      "notifications",
      "system_settings",
    ]

    // Optionally count a couple to ensure queries work (keep fast)
    const counts: Record<string, number | null> = {}
    for (const name of ["products", "suppliers"]) {
      try {
        counts[name] = await db.collection(name).countDocuments()
      } catch {
        counts[name] = null
      }
    }

    const missing = required.filter((r) => !collectionNames.has(r))

    const elapsedMs = Date.now() - startedAt
    return NextResponse.json({
      ok: true,
      mongo: {
        connected: true,
        dbName: db.databaseName,
        requiredCollections: required,
        missingCollections: missing,
        counts,
      },
      elapsedMs,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    const elapsedMs = Date.now() - startedAt
    console.error("/api/health error:", error)
    return NextResponse.json(
      {
        ok: false,
        mongo: { connected: false },
        error: error instanceof Error ? error.message : "Unknown error",
        elapsedMs,
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
