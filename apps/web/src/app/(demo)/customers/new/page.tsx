import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@athene-x/ui/components/breadcrumb"
import type { Metadata } from "next"
import Link from "next/link"

import { CustomerForm } from "@/features/customers/components/customer-form"

export const metadata: Metadata = { title: "New customer" }

export default function NewCustomerPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/customers" />}>
                Customers
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Add customer</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <h1 className="font-heading text-2xl font-semibold">Add customer</h1>
      </div>
      <CustomerForm />
    </div>
  )
}
