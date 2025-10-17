import { redirect } from "next/navigation"

export default function SupliersRedirectPage() {
  // Redirect the misspelled route /supliers to the correct /suppliers page
  redirect("/suppliers")
}
