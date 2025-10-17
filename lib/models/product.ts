import type { ObjectId } from "mongodb"

export interface Product {
  _id?: ObjectId
  name: string
  description?: string
  barcode: string
  price: number
  cost_price: number
  stock_quantity: number
  min_stock_level: number
  category: string
  supplier_id: ObjectId
  created_at: Date
  updated_at: Date
}

export interface ProductWithSupplier extends Product {
  supplier?: {
    _id: ObjectId
    name: string
    email: string
    phone: string
  }
}
