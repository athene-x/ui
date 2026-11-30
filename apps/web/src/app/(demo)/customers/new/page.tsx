import type { Metadata } from "next"
import Link from "next/link"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@athene-x/ui/components/breadcrumb"
import {
  PageHeader,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"

import { CustomerForm } from "@/features/customers/components/customer-form"

export const metadata: Metadata = { title: "New customer" }

export default function NewCustomerPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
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
        <PageHeaderTitle>Add customer</PageHeaderTitle>
      </PageHeader>
      <CustomerForm />
    </div>
  )
}
