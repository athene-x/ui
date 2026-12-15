import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@athene-x/ui/components/breadcrumb"
import { Button } from "@athene-x/ui/components/button"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

export function Default() {
  return (
    <div className="w-[40rem]">
      <PageHeader>
        <PageHeaderTitle>Settings</PageHeaderTitle>
        <PageHeaderDescription>
          Manage your workspace and notification preferences.
        </PageHeaderDescription>
      </PageHeader>
    </div>
  )
}

export function WithActions() {
  return (
    <div className="w-[40rem]">
      <PageHeader>
        <PageHeaderTitle>Customers</PageHeaderTitle>
        <PageHeaderDescription>
          128 customers across all workspaces.
        </PageHeaderDescription>
        <PageHeaderActions>
          <Button variant="outline">
            <IconPlaceholder
              data-icon="inline-start"
              lucide="ArrowDownIcon"
              tabler="IconArrowDown"
              hugeicons="ArrowDown02Icon"
              phosphor="ArrowDownIcon"
              remixicon="RiArrowDownLine"
            />
            Export
          </Button>
          <Button>Add customer</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  )
}

export function WithBreadcrumb() {
  return (
    <div className="w-[40rem]">
      <PageHeader>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#customers">Customers</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Acme Holdings</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <PageHeaderTitle>Acme Holdings</PageHeaderTitle>
        <PageHeaderDescription>Customer since 2024.</PageHeaderDescription>
        <PageHeaderActions>
          <Button variant="outline">Edit</Button>
          <Button>New invoice</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  )
}

// Below its breakpoint the actions move under the description.
export function Narrow() {
  return (
    <div className="grid w-80 gap-2">
      <p className="text-sm">
        In a narrow container the actions move under the description.
      </p>
      <div className="rounded-md border border-dashed p-3">
        <PageHeader>
          <PageHeaderTitle>Invoices</PageHeaderTitle>
          <PageHeaderDescription>All invoices this year.</PageHeaderDescription>
          <PageHeaderActions>
            <Button variant="outline">Export</Button>
            <Button>New invoice</Button>
          </PageHeaderActions>
        </PageHeader>
      </div>
    </div>
  )
}

// The header of a section inside a page: an h2 instead of the page's h1.
export function SectionHeading() {
  return (
    <div className="w-[40rem]">
      <PageHeader render={<header />}>
        <PageHeaderTitle render={<h2>Billing</h2>} />
        <PageHeaderDescription>Plan and payment details.</PageHeaderDescription>
        <PageHeaderActions>
          <Button variant="outline">Change plan</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  )
}
