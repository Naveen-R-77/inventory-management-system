import type { ObjectId } from "mongodb"

export interface Supplier {
  _id?: ObjectId
  name: string
  email: string
  phone: string
  address: string
  contact_person: string
  created_at: Date
  updated_at: Date
}
