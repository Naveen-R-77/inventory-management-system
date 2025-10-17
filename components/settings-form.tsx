"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

interface SettingsFormProps {
  settings: any
  type: "general" | "inventory" | "notifications" | "automation"
  suppliers?: any[]
}

export function SettingsForm({ settings, type, suppliers = [] }: SettingsFormProps) {
  const [formData, setFormData] = useState(settings || {})
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  // Keep local state in sync if the parent provides updated settings
  useEffect(() => {
    setFormData(settings || {})
  }, [settings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, type }),
      })

      if (response.ok) {
        const json = await response.json().catch(() => ({} as any))
        if (json?.data) {
          // Immediately reflect what the server saved
          setFormData(json.data)
        }
        toast({
          title: "Settings Updated",
          description: "Your settings have been saved successfully.",
        })
      } else {
        throw new Error("Failed to update settings")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update settings. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const updateField = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }))
  }

  if (type === "general") {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="store_name">Store Name</Label>
            <Input
              id="store_name"
              value={formData.store_name || ""}
              onChange={(e) => updateField("store_name", e.target.value)}
              placeholder="Enter store name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="store_address">Store Address</Label>
            <Input
              id="store_address"
              value={formData.store_address || ""}
              onChange={(e) => updateField("store_address", e.target.value)}
              placeholder="Enter store address"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="contact_email">Contact Email</Label>
            <Input
              id="contact_email"
              type="email"
              value={formData.contact_email || ""}
              onChange={(e) => updateField("contact_email", e.target.value)}
              placeholder="Enter contact email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contact_phone">Contact Phone</Label>
            <Input
              id="contact_phone"
              value={formData.contact_phone || ""}
              onChange={(e) => updateField("contact_phone", e.target.value)}
              placeholder="Enter contact phone"
            />
          </div>
        </div>

        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : "Save Settings"}
        </Button>
      </form>
    )
  }

  if (type === "inventory") {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="low_stock_threshold">Low Stock Alert Threshold</Label>
            <Input
              id="low_stock_threshold"
              type="number"
              value={formData.low_stock_threshold || 100}
              onChange={(e) => updateField("low_stock_threshold", Number.parseInt(e.target.value))}
              placeholder="100"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="critical_stock_threshold">Critical Stock Threshold</Label>
            <Input
              id="critical_stock_threshold"
              type="number"
              value={formData.critical_stock_threshold || 25}
              onChange={(e) => updateField("critical_stock_threshold", Number.parseInt(e.target.value))}
              placeholder="25"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            id="auto_reorder"
            checked={formData.auto_reorder_enabled || false}
            onCheckedChange={(checked) => updateField("auto_reorder_enabled", checked)}
          />
          <Label htmlFor="auto_reorder">Enable Automatic Reordering</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            id="expiry_alerts"
            checked={formData.expiry_alerts_enabled || false}
            onCheckedChange={(checked) => updateField("expiry_alerts_enabled", checked)}
          />
          <Label htmlFor="expiry_alerts">Enable Expiry Date Alerts</Label>
        </div>

        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : "Save Settings"}
        </Button>
      </form>
    )
  }

  if (type === "notifications") {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="smtp_host">SMTP Host</Label>
          <Input
            id="smtp_host"
            value={formData.smtp_host || ""}
            onChange={(e) => updateField("smtp_host", e.target.value)}
            placeholder="smtp.gmail.com"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="smtp_port">SMTP Port</Label>
            <Input
              id="smtp_port"
              type="number"
              value={formData.smtp_port || 587}
              onChange={(e) => updateField("smtp_port", Number.parseInt(e.target.value))}
              placeholder="587"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="smtp_username">SMTP Username</Label>
            <Input
              id="smtp_username"
              value={formData.smtp_username || ""}
              onChange={(e) => updateField("smtp_username", e.target.value)}
              placeholder="your-email@gmail.com"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="smtp_password">SMTP Password</Label>
          <Input
            id="smtp_password"
            type="password"
            value={formData.smtp_password || ""}
            onChange={(e) => updateField("smtp_password", e.target.value)}
            placeholder="Enter SMTP password"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            id="email_notifications"
            checked={formData.email_notifications_enabled || false}
            onCheckedChange={(checked) => updateField("email_notifications_enabled", checked)}
          />
          <Label htmlFor="email_notifications">Enable Email Notifications</Label>
        </div>

        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : "Save Settings"}
        </Button>
      </form>
    )
  }

  if (type === "automation") {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center space-x-2">
          <Switch
            id="auto_order_generation"
            checked={formData.auto_order_generation || false}
            onCheckedChange={(checked) => updateField("auto_order_generation", checked)}
          />
          <Label htmlFor="auto_order_generation">Automatic Purchase Order Generation</Label>
        </div>

        <div className="space-y-2">
          <Label htmlFor="default_supplier">Default Supplier for Auto Orders</Label>
          <Select
            value={formData.default_supplier_id || ""}
            onValueChange={(value) => updateField("default_supplier_id", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select default supplier" />
            </SelectTrigger>
            <SelectContent>
              {suppliers.map((supplier) => (
                <SelectItem key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="order_frequency">Auto Order Frequency</Label>
          <Select
            value={formData.order_frequency || "daily"}
            onValueChange={(value) => updateField("order_frequency", value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="order_time">Order Generation Time</Label>
          <Input
            id="order_time"
            type="time"
            value={formData.order_time || "09:00"}
            onChange={(e) => updateField("order_time", e.target.value)}
          />
        </div>

        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : "Save Settings"}
        </Button>
      </form>
    )
  }

  return null
}
