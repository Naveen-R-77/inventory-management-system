"use client"

import type React from "react"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Package, ShoppingCart, BarChart3, Settings, Menu, Scan, Bell, MessageSquare, Truck } from "lucide-react"
import { AIChatbot } from "@/components/ai-chatbot"
import { useToast } from "@/hooks/use-toast"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()
  const [storeName, setStoreName] = useState<string>("SuperMarket")
  const [unreadCount, setUnreadCount] = useState<number>(0)
  const { toast } = useToast()

  // Load store name from settings (client-side, lightweight)
  useEffect(() => {
    const run = async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" })
        const json = await res.json().catch(() => ({} as any))
        const name = json?.data?.store_name
        if (typeof name === "string" && name.trim()) {
          setStoreName(name.trim())
        }
      } catch {
        // ignore
      }
    }
    run()
  }, [])

  // Initial unread count + live SSE subscription
  useEffect(() => {
    let closed = false
    let pollTimer: any
    const load = async () => {
      try {
        const res = await fetch("/api/notifications/unread-count", { cache: "no-store" })
        const json = await res.json().catch(() => ({ unread: 0 }))
        const unread = typeof json.unread === "number" ? json.unread : 0
        if (!closed) setUnreadCount(unread)
      } catch {}
    }
    load()

    // Use a relative path to ensure same-origin and avoid CORS in dev
    const es = new EventSource(`/api/notifications/stream`)
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as
          | { type: "created"; payload: any }
          | { type: "updated"; payload: any }
          | { type: "deleted"; payload: any }
        if (data.type === "created") {
          setUnreadCount((c) => c + 1)
          const n = data.payload
          toast({ title: n?.title || "New notification", description: n?.message || "" })
        } else if (data.type === "updated") {
          const { is_read } = data.payload || {}
          if (is_read === true) setUnreadCount((c) => Math.max(0, c - 1))
          if (is_read === false) setUnreadCount((c) => c + 1)
        } else if (data.type === "deleted") {
          // Best-effort: decrement if it might have been unread
          setUnreadCount((c) => Math.max(0, c - 1))
        }
      } catch {}
    }
    // Polling fallback every 20s
    pollTimer = setInterval(load, 20000)
    return () => {
      closed = true
      es.close()
      clearInterval(pollTimer)
    }
  }, [toast])

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="fixed top-4 left-4 z-40 md:hidden bg-transparent">
            <Menu className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarContent pathname={pathname} />
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar */}
      <div className="hidden md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
        <SidebarContent pathname={pathname} />
      </div>

      {/* Main content */}
      <div className="md:pl-64">
        {/* Floating bell badge top-right */}
        <Link href="/notifications" className="fixed top-4 right-4 z-40 hidden md:flex">
          <Button variant="outline" size="icon" className="relative">
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] h-5 min-w-5 px-1">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Button>
        </Link>
        <main className="min-h-screen">{children}</main>
      </div>

      {/* AI Chatbot component */}
      <AIChatbot />
    </div>
  )
}

function SidebarContent({ pathname }: { pathname: string }) {
  const [storeName, setStoreName] = useState<string>("SuperMarket")
  useEffect(() => {
    const run = async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" })
        const json = await res.json().catch(() => ({} as any))
        const name = json?.data?.store_name
        if (typeof name === "string" && name.trim()) setStoreName(name.trim())
      } catch {}
    }
    run()
  }, [])
  return (
    <div className="flex flex-col h-full bg-card border-r">
      {/* Logo */}
      <div className="flex items-center gap-2 p-6 border-b">
        <Package className="h-8 w-8 text-primary" />
        <div>
          <h2 className="text-lg font-semibold">{storeName || "SuperMarket"}</h2>
          <p className="text-xs text-muted-foreground">Inventory System</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {[
          { name: "Dashboard", href: "/", icon: BarChart3 },
          { name: "Products", href: "/products", icon: Package },
          { name: "Inventory", href: "/inventory", icon: Package },
          { name: "Billing & Scanner", href: "/billing", icon: Scan },
          { name: "Suppliers", href: "/suppliers", icon: Truck },
          { name: "Sales", href: "/sales", icon: ShoppingCart },
          { name: "Notifications", href: "/notifications", icon: Bell },
          { name: "Chatbot", href: "/chatbot", icon: MessageSquare },
          { name: "Settings", href: "/settings", icon: Settings },
        ].map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.name}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t">
        <p className="text-xs text-muted-foreground text-center">Smart Supermarket System v1.0</p>
      </div>
    </div>
  )
}
