"use client"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Plus, Download, Upload, MoreHorizontal, FileText, BarChart3 } from "lucide-react"
import Link from "next/link"

export function InventoryActions() {
  const handleExportInventory = () => {
    // This would typically generate and download a CSV/Excel file
    console.log("Exporting inventory data...")
  }

  const handleImportInventory = () => {
    // This would typically open a file picker for CSV/Excel import
    console.log("Importing inventory data...")
  }

  const handleGenerateReport = () => {
    // This would generate an inventory report
    console.log("Generating inventory report...")
  }

  return (
    <div className="flex items-center gap-2">
      <Button asChild>
        <Link href="/products/add">
          <Plus className="h-4 w-4 mr-2" />
          Add Product
        </Link>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <MoreHorizontal className="h-4 w-4 mr-2" />
            Actions
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>Inventory Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={handleExportInventory}>
            <Download className="h-4 w-4 mr-2" />
            Export Inventory
          </DropdownMenuItem>

          <DropdownMenuItem onClick={handleImportInventory}>
            <Upload className="h-4 w-4 mr-2" />
            Import Products
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={handleGenerateReport}>
            <FileText className="h-4 w-4 mr-2" />
            Generate Report
          </DropdownMenuItem>

          <DropdownMenuItem asChild>
            <Link href="/inventory/analytics">
              <BarChart3 className="h-4 w-4 mr-2" />
              View Analytics
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
