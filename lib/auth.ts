import { getDatabase } from "./mongodb"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { cookies } from "next/headers"
import { ObjectId } from "mongodb"

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me"
const SESSION_COOKIE = "session"

export interface AuthTokenPayload {
  userId: string
  role: "owner" | "supplier"
}

export async function hashPassword(plain: string) {
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(plain, salt)
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash)
}

export function signToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" })
}

export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthTokenPayload
  } catch {
    return null
  }
}

export async function setSessionCookie(payload: AuthTokenPayload) {
  const cookieStore = await cookies()
  const token = signToken(payload)
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  })
}

export async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, "", { httpOnly: true, maxAge: 0, path: "/" })
}

export async function getCurrentUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null
  const payload = verifyToken(token)
  if (!payload) return null
  const db = await getDatabase()
  const user = await db.collection("users").findOne({ _id: new ObjectId(payload.userId) })
  if (!user) return null
  return { id: String(user._id), email: user.email, role: payload.role, supplier_id: user.supplier_id ?? null, name: user.name ?? "" }
}


