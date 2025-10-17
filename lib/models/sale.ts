import type { ObjectId } from "mongodb"

export interface Sale {
  _id?: ObjectId
  total_amount: number
  payment_method: "cash" | "card" | "digital"
  customer_name?: string
  customer_phone?: string
  items: SaleItem[]
  created_at: Date
  updated_at: Date
}

export interface SaleItem {
  product_id: ObjectId
  product_name: string
  quantity: number
  unit_price: number
  total_price: number
}
