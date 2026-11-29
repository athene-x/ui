import type { Metadata } from "next"

import { CustomerForm } from "@/features/customers/components/customer-form"

export const metadata: Metadata = { title: "New customer" }

export default function NewCustomerPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold">Add customer</h1>
      <CustomerForm />
    </div>
  )
}
