import { openai } from "@ai-sdk/openai"
import { convertToModelMessages, streamText, type UIMessage, tool } from "ai"
import { z } from "zod"
import { getDatabase } from "@/lib/mongodb"

export const maxDuration = 30

const searchProductsTool = tool({
  description: "Search for products in the supermarket inventory",
  inputSchema: z.object({
    query: z.string().describe("Product name or barcode to search for"),
  }),
  execute: async ({ query }) => {
    const db = await getDatabase()
    const regex = new RegExp(query, "i")
    const products = await db
      .collection("products")
      .find({ $or: [{ name: regex }, { barcode: query }] })
      .limit(5)
      .toArray()
    return products.map((p: any) => ({
      id: p._id?.toString?.() ?? p.id ?? "",
      name: p.name,
      barcode: p.barcode,
      stock_quantity: p.stock_quantity,
      location: p.location ?? "",
    }))
  },
})

const checkStockTool = tool({
  description: "Check stock levels for a specific product",
  inputSchema: z.object({
    productId: z.string().describe("Product ID to check stock for"),
  }),
  execute: async ({ productId }) => {
    const db = await getDatabase()
    const { ObjectId } = await import("mongodb")
    const p = await db
      .collection("products")
      .findOne({ _id: new ObjectId(productId) }, { projection: { name: 1, stock_quantity: 1, reorder_level: 1, location: 1 } })
    if (!p) return null
    return {
      name: p.name,
      stock_quantity: p.stock_quantity ?? 0,
      reorder_level: p.reorder_level ?? 0,
      location: p.location ?? "",
    }
  },
})

const getLowStockTool = tool({
  description: "Get list of products with low stock levels",
  inputSchema: z.object({}),
  execute: async () => {
    const db = await getDatabase()
    const products = await db
      .collection("products")
      .find({ stock_quantity: { $lte: 25 } })
      .project({ name: 1, stock_quantity: 1, reorder_level: 1, location: 1 })
      .sort({ stock_quantity: 1 })
      .toArray()
    return products
  },
})

const findProductLocationTool = tool({
  description: "Find the location of a product in the store",
  inputSchema: z.object({
    productName: z.string().describe("Name of the product to locate"),
  }),
  execute: async ({ productName }) => {
    const db = await getDatabase()
    const regex = new RegExp(productName, "i")
    const p = await db
      .collection("products")
      .findOne({ name: regex }, { projection: { name: 1, location: 1, aisle: 1, shelf: 1 } })
    return p
  },
})

const tools = {
  searchProducts: searchProductsTool,
  checkStock: checkStockTool,
  getLowStock: getLowStockTool,
  findProductLocation: findProductLocationTool,
}

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json()

  const result = streamText({
    model: openai("gpt-4"),
    system:
      "You are a helpful AI assistant for a Smart Supermarket Inventory Management System. You can help users find products and their locations, check stock levels, identify low stock items for reordering, provide product details, and assist with general supermarket operations. Always be helpful, professional, and use the available tools. If stock is low, mention reorder levels and suggest actions.",
    messages: convertToModelMessages(messages),
    tools,
  })

  return result.toUIMessageStreamResponse()
}
