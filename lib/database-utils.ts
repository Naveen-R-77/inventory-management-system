import { getDatabase } from "@/lib/mongodb"

export async function checkDatabaseSetup() {
  try {
    const db = await getDatabase()
    // Attempt a lightweight operation to verify connectivity
    // and collection existence. If it throws, DB is not ready.
    await db.collection("products").findOne({})
    return { isSetup: true, error: null }
  } catch (error) {
    return { isSetup: false, error: "Database connection failed" }
  }
}
