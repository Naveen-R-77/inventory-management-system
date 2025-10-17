import { DashboardLayout } from "@/components/dashboard-layout"
import { SettingsForm } from "@/components/settings-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DatabaseSetup } from "@/components/database-setup"
import { checkDatabaseSetup } from "@/lib/database-utils"
import { headers } from "next/headers"

export default async function SettingsPage() {
  const { isSetup } = await checkDatabaseSetup()

  if (!isSetup) {
    return (
      <DashboardLayout>
        <DatabaseSetup />
      </DashboardLayout>
    )
  }

  const h = headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${proto}://${host}`
  const [settingsRes, suppliersRes] = await Promise.all([
    fetch(`${baseUrl}/api/settings`, { cache: "no-store" }),
    fetch(`${baseUrl}/api/suppliers`, { cache: "no-store" }),
  ])
  const [{ data: settings = {} } = {}, { suppliers = [] } = {}] = await Promise.all([
    settingsRes.json().catch(() => ({})),
    suppliersRes.json().catch(() => ({})),
  ])

  const suppliersForForm = Array.isArray(suppliers)
    ? suppliers.map((s: any) => ({ id: s._id?.toString?.() ?? s.id ?? "", name: s.name ?? "" }))
    : []

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Settings</h1>
          <p className="text-muted-foreground text-pretty">
            Configure your supermarket system preferences and automation settings
          </p>
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="automation">Automation</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Store Information</CardTitle>
                <CardDescription>Basic information about your supermarket</CardDescription>
              </CardHeader>
              <CardContent>
                <SettingsForm settings={settings} type="general" />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="inventory" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Inventory Settings</CardTitle>
                <CardDescription>Configure stock levels and reorder thresholds</CardDescription>
              </CardHeader>
              <CardContent>
                <SettingsForm settings={settings} type="inventory" />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Notifications</CardTitle>
                <CardDescription>Configure email settings for suppliers and alerts</CardDescription>
              </CardHeader>
              <CardContent>
                <SettingsForm settings={settings} type="notifications" suppliers={suppliersForForm} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="automation" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Automation Rules</CardTitle>
                <CardDescription>Configure automatic reordering and stock management</CardDescription>
              </CardHeader>
              <CardContent>
                <SettingsForm settings={settings} type="automation" suppliers={suppliersForForm} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
