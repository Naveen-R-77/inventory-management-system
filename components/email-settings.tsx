"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Mail, Settings, AlertTriangle, Package } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Supplier {
  id: string
  name: string
  email: string
  contact_person?: string
}

interface EmailSettingsProps {
  suppliers: Supplier[]
}

export function EmailSettings({ suppliers }: EmailSettingsProps) {
  const [emailEnabled, setEmailEnabled] = useState(true)
  const [lowStockEmails, setLowStockEmails] = useState(true)
  const [autoOrderEmails, setAutoOrderEmails] = useState(true)
  const [expiryEmails, setExpiryEmails] = useState(true)

  const { toast } = useToast()

  const handleSaveSettings = () => {
    toast({
      title: "Settings saved",
      description: "Email notification settings have been saved successfully.",
    })
  }

  const recentEmailActivity = [
    {
      id: "1",
      type: "low_stock",
      supplier: "Fresh Foods Wholesale",
      subject: "Low Stock Alert - Organic Bananas",
      status: "sent",
      timestamp: "2 hours ago",
    },
    {
      id: "2",
      type: "auto_order",
      supplier: "Snack Attack Suppliers",
      subject: "Automatic Purchase Order Created",
      status: "sent",
      timestamp: "5 hours ago",
    },
    {
      id: "3",
      type: "expired",
      supplier: "Dairy Direct",
      subject: "Product Expiry Alert",
      status: "failed",
      timestamp: "1 day ago",
    },
  ]

  const getEmailIcon = (type: string) => {
    switch (type) {
      case "low_stock":
        return <AlertTriangle className="h-3 w-3 text-orange-600" />
      case "auto_order":
        return <Package className="h-3 w-3 text-blue-600" />
      case "expired":
        return <AlertTriangle className="h-3 w-3 text-red-600" />
      default:
        return <Mail className="h-3 w-3 text-muted-foreground" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "sent":
        return (
          <Badge
            variant="default"
            className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
          >
            Sent
          </Badge>
        )
      case "failed":
        return (
          <Badge variant="destructive" className="text-xs">
            Failed
          </Badge>
        )
      case "pending":
        return (
          <Badge variant="secondary" className="text-xs">
            Pending
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-xs">
            {status}
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Email Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Email Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Enable Email Notifications</div>
              <div className="text-sm text-muted-foreground">Send automated emails to suppliers</div>
            </div>
            <Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Low Stock Alerts</div>
                <div className="text-sm text-muted-foreground">When products reach minimum level</div>
              </div>
              <Switch checked={lowStockEmails} onCheckedChange={setLowStockEmails} disabled={!emailEnabled} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Auto Order Notifications</div>
                <div className="text-sm text-muted-foreground">When automatic orders are created</div>
              </div>
              <Switch checked={autoOrderEmails} onCheckedChange={setAutoOrderEmails} disabled={!emailEnabled} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Expiry Alerts</div>
                <div className="text-sm text-muted-foreground">When products are expiring soon</div>
              </div>
              <Switch checked={expiryEmails} onCheckedChange={setExpiryEmails} disabled={!emailEnabled} />
            </div>
          </div>

          <Button onClick={handleSaveSettings} className="w-full">
            Save Settings
          </Button>
        </CardContent>
      </Card>

      {/* Recent Email Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Recent Email Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            {recentEmailActivity.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Mail className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No recent email activity</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentEmailActivity.map((email) => (
                  <div key={email.id} className="p-3 border rounded-lg bg-card">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getEmailIcon(email.type)}
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{email.subject}</div>
                          <div className="text-xs text-muted-foreground">To: {email.supplier}</div>
                        </div>
                      </div>
                      {getStatusBadge(email.status)}
                    </div>
                    <div className="text-xs text-muted-foreground">{email.timestamp}</div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}
