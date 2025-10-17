import { MongoClient, type Db } from "mongodb"

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/"
const dbName = "supermarket_system"

// Use module-scoped singletons with a shared connecting promise to avoid
// race conditions during the first concurrent requests in dev/serverless.
let client: MongoClient | null = null
let db: Db | null = null
let connecting: Promise<void> | null = null

export async function connectToDatabase() {
  // If a connection is already established, return it immediately.
  if (client && db) {
    return { client, db }
  }

  // If a connection is in progress, wait for it.
  if (connecting) {
    await connecting
    return { client: client as MongoClient, db: db as Db }
  }

  // Start a new connection and share the promise with concurrent callers.
  connecting = (async () => {
    const c = new MongoClient(uri)
    await c.connect()
    client = c
    db = c.db(dbName)

    // Ensure common indexes for faster queries
    try {
      await Promise.all([
        // Notifications
        (db as Db).collection("notifications").createIndex({ created_at: -1 }),
        (db as Db)
          .collection("notifications")
          .createIndex({ is_read: 1, created_at: -1 }),
        // Products
        (db as Db).collection("products").createIndex({ created_at: -1 }),
        (db as Db)
          .collection("products")
          .createIndex({ barcode: 1 }, { unique: false, sparse: true }),
        (db as Db)
          .collection("products")
          .createIndex({ stock_quantity: 1, min_stock_level: 1 }),
        // Sales
        (db as Db).collection("sales").createIndex({ created_at: -1 }),
        // Suppliers
        (db as Db).collection("suppliers").createIndex({ created_at: -1 }),
        // Users
        (db as Db).collection("users").createIndex({ email: 1 }, { unique: true }),
        // Purchase Orders
        (db as Db).collection("purchase_orders").createIndex({ order_date: -1 }),
        (db as Db).collection("purchase_orders").createIndex({ status: 1, order_date: -1 }),
        (db as Db).collection("purchase_orders").createIndex({ supplier_id: 1, order_date: -1 }),
      ])
    } catch (e) {
      console.warn("Index creation failed (non-fatal)", e)
    }
  })()

  await connecting
  // Clear the connecting promise once done to not hold references unnecessarily
  connecting = null
  return { client: client as MongoClient, db: db as Db }
}

export async function getDatabase() {
  if (!db) {
    await connectToDatabase()
  }
  // Non-null assertion after ensuring connection
  return db as Db
}

