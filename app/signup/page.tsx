"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function SignupPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [name, setName] = useState("")
  const [role, setRole] = useState("owner")
  const [supplierId, setSupplierId] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Basic client-side validation
      const isValidEmail = email.includes("@")
      const isValidPassword = password.length >= 6
      if (!isValidEmail || !isValidPassword || name.trim().length === 0) {
        setError("Please fill all fields correctly. Password must be at least 6 characters.")
        return
      }
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, role, supplier_id: role === "supplier" ? (supplierId || null) : null }),
      })
      if (!res.ok) {
        let msg = "Signup failed"
        try {
          const data = await res.json()
          if (data?.error) msg = data.error
        } catch {}
        throw new Error(msg)
      }
      router.push(role === "supplier" ? "/suppliers/portal" : "/")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signup failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Sign Up</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <p className="text-sm text-red-600 mb-3" role="alert" aria-live="assertive">
              {error}
            </p>
          )}
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-sm">Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="text-sm">Email</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="text-sm">Password</label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div>
              <label className="text-sm">Role</label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="owner">Owner</SelectItem>
                  <SelectItem value="supplier">Supplier</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {role === "supplier" && (
              <div>
                <label className="text-sm">Supplier ID (optional)</label>
                <Input value={supplierId} onChange={(e) => setSupplierId(e.target.value)} placeholder="Link to existing supplier" />
              </div>
            )}
            <Button
              type="submit"
              disabled={
                loading || !email.includes("@") || password.length < 6 || name.trim().length === 0
              }
              className="w-full"
            >
              {loading ? "Creating account..." : "Create Account"}
            </Button>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <Link href="/login" className="hover:underline">
                Already have an account? Log in
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
