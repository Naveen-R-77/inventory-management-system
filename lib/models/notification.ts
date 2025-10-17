import type { ObjectId } from "mongodb"

export interface Notification {
  _id?: ObjectId
  type: string
  title: string
  message: string
  is_read: boolean
  created_at: Date
  updated_at: Date
  products?: {
    name: string
    barcode: string
  }
}
