"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, TrendingUp, ShoppingCart, Calendar } from "lucide-react"

interface SalesStatsProps {
  sales: Array<{
    total_amount: number
    created_at: string
  }>
}

export function SalesStats({ sales }: SalesStatsProps) {
  const today = new Date().toDateString()
  const thisMonth = new Date().getMonth()
  const thisYear = new Date().getFullYear()
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })

  const todaySales = sales.filter((sale) => new Date(sale.created_at).toDateString() === today)

  const monthSales = sales.filter((sale) => {
    const saleDate = new Date(sale.created_at)
    return saleDate.getMonth() === thisMonth && saleDate.getFullYear() === thisYear
  })

  const totalRevenue = sales.reduce((sum, sale) => sum + sale.total_amount, 0)
  const todayRevenue = todaySales.reduce((sum, sale) => sum + sale.total_amount, 0)
  const monthRevenue = monthSales.reduce((sum, sale) => sum + sale.total_amount, 0)

  const stats = [
    {
      title: "Total Revenue",
      value: inr.format(totalRevenue),
      icon: DollarSign,
      description: "All time sales revenue",
    },
    {
      title: "Today's Sales",
      value: inr.format(todayRevenue),
      icon: TrendingUp,
      description: `${todaySales.length} transactions today`,
    },
    {
      title: "Monthly Revenue",
      value: inr.format(monthRevenue),
      icon: Calendar,
      description: `${monthSales.length} transactions this month`,
    },
    {
      title: "Total Transactions",
      value: sales.length.toString(),
      icon: ShoppingCart,
      description: "All completed sales",
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon
        return (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
