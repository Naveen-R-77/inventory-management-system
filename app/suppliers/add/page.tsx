"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export default function AddSupplierPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    contact_person: "",
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch(`/api/suppliers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || "Failed to create supplier")
      }
      router.push("/suppliers")
      router.refresh()
    } catch (error) {
      console.error("Create supplier error:", error)
      alert((error as any)?.message || "Failed to create supplier")
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-balance">Add Supplier</h1>
          <p className="text-muted-foreground text-pretty">Create a new supplier record</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Supplier Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Name</label>
                <Input name="name" value={form.name} onChange={handleChange} placeholder="Supplier Name" required />
              </div>
              <div>
                <label className="text-sm font-medium">Email</label>
                <Input type="email" name="email" value={form.email} onChange={handleChange} placeholder="email@example.com" />
              </div>
              <div>
                <label className="text-sm font-medium">Phone</label>
                <Input name="phone" value={form.phone} onChange={handleChange} placeholder="1234567890" />
              </div>
              <div>
                <label className="text-sm font-medium">Contact Person</label>
                <Input name="contact_person" value={form.contact_person} onChange={handleChange} placeholder="John Doe" />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-medium">Address</label>
                <Input name="address" value={form.address} onChange={handleChange} placeholder="Street, City, Country" />
              </div>

              <div className="md:col-span-2 flex gap-3 pt-2">
                <Button type="submit" disabled={loading}>
                  {loading ? "Saving..." : "Save Supplier"}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.push("/suppliers")}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
