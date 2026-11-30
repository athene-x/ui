"use client"

import {
  IconDots,
  IconMail,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react"
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table"
import Link from "next/link"
import { useRef, useState } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@athene-x/ui/components/alert-dialog"
import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import {
  DataTable,
  DataTablePagination,
  dataTableFeatures,
} from "@athene-x/ui/components/data-table"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@athene-x/ui/components/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@athene-x/ui/components/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@athene-x/ui/components/empty"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@athene-x/ui/components/hover-card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { Label } from "@athene-x/ui/components/label"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@athene-x/ui/components/select"
import { toast } from "@athene-x/ui/components/toast"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@athene-x/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"

import {
  customers as initialCustomers,
  statusLabels,
  type Customer,
  type CustomerStatus,
} from "@/features/customers/data"

const PAGE_SIZE = 5
function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
}

type CustomerTableMeta = {
  filterCompany: (company: string) => void
  startDelete: (customer: Customer) => void
}

const features = tableFeatures({
  ...dataTableFeatures,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  tableMeta: {} as CustomerTableMeta,
})
const helper = createColumnHelper<typeof features, Customer>()

function customerMenu(customer: Customer, meta: CustomerTableMeta) {
  return (
    <>
      <DropdownMenuItem onClick={() => meta.filterCompany(customer.company)}>
        <IconSearch aria-hidden="true" />
        Filter by company
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        onClick={() => meta.startDelete(customer)}
      >
        <IconTrash aria-hidden="true" />
        Delete customer
      </DropdownMenuItem>
    </>
  )
}

function CustomerRowActions({
  customer,
  meta,
}: {
  customer: Customer
  meta: CustomerTableMeta
}) {
  return (
    <div className="flex justify-end gap-1">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Email ${customer.name}`}
              // Named by aria-label above; the <a> gets the icon as children.
              // oxlint-disable-next-line jsx-a11y/control-has-associated-label, jsx-a11y/anchor-has-content
              render={<a href={`mailto:${customer.email}`} />}
            />
          }
        >
          <IconMail aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent size="sm">Email</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${customer.name}`}
            />
          }
        >
          <IconDots aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" size="sm">
          {customerMenu(customer, meta)}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

const columns = helper.columns([
  helper.accessor("name", {
    header: "Name",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Avatar size="sm" decorative>
          <AvatarFallback>{initials(row.original.name)}</AvatarFallback>
        </Avatar>
        {row.original.name}
      </div>
    ),
    meta: { cellClassName: "font-medium" },
  }),
  helper.accessor("email", {
    header: "Email",
    meta: { cellClassName: "text-muted-foreground" },
  }),
  helper.accessor("company", { header: "Company" }),
  helper.accessor("status", {
    header: "Status",
    enableSorting: false,
    cell: ({ getValue }) => (
      <Badge
        size="sm"
        variant={getValue() === "active" ? "success" : "neutral"}
      >
        {statusLabels[getValue()]}
      </Badge>
    ),
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => (
      <CustomerRowActions
        customer={row.original}
        meta={table.options.meta as CustomerTableMeta}
      />
    ),
    meta: { headerClassName: "w-24", cellClassName: "text-end" },
  }),
])

const filters: { value: CustomerStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: statusLabels.active },
  { value: "suspended", label: statusLabels.suspended },
]

export function CustomerList() {
  const [customers, setCustomers] = useState(initialCustomers)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<CustomerStatus | "all">("all")
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  })
  const resetPage = () =>
    setPagination((current) => ({ ...current, pageIndex: 0 }))
  const [deleting, setDeleting] = useState<Customer | null>(null)
  const [compact, setCompact] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const needle = query.trim().toLowerCase()
  const visible = customers.filter(
    (customer) =>
      (status === "all" || customer.status === status) &&
      [customer.name, customer.email, customer.company].some((field) =>
        field.toLowerCase().includes(needle)
      )
  )
  const tableMeta: CustomerTableMeta = {
    filterCompany: (company) => {
      setQuery(company)
      resetPage()
    },
    startDelete: setDeleting,
  }
  const table = useTable({
    features,
    columns,
    data: visible,
    meta: tableMeta,
    getRowId: (customer) => customer.id,
    sortDescFirst: false,
    // The filtered array is rebuilt on every render; the page resets
    // explicitly when a filter changes instead.
    autoResetPageIndex: false,
    // Clamped, so deleting the last rows of a page shows the page before it.
    state: {
      sorting,
      pagination: {
        ...pagination,
        pageIndex: Math.min(
          pagination.pageIndex,
          Math.max(0, Math.ceil(visible.length / pagination.pageSize) - 1)
        ),
      },
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  })

  const densityOptions = (
    <ToggleGroup<"comfortable" | "compact">
      aria-label="Row density"
      value={[compact ? "compact" : "comfortable"]}
      onValueChange={([next]) => {
        if (next) setCompact(next === "compact")
      }}
      variant="outline"
      spacing={0}
      className="self-start"
    >
      <ToggleGroupItem value="comfortable">Comfortable</ToggleGroupItem>
      <ToggleGroupItem value="compact">Compact</ToggleGroupItem>
    </ToggleGroup>
  )

  // AlertDialogAction keeps the dialog open with a spinner until this settles.
  async function confirmDelete() {
    if (!deleting) return
    // Simulates the API call.
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setCustomers((list) => list.filter((c) => c.id !== deleting.id))
    toast.add({
      title: "Customer removed",
      description: `${deleting.name} was removed from the customer list.`,
      type: "success",
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Customers</PageHeaderTitle>
        <PageHeaderDescription>
          {customers.length} customers across all workspaces.
        </PageHeaderDescription>
        <PageHeaderActions>
          <HoverCard>
            <HoverCardTrigger
              render={
                <Button
                  variant="brand"
                  startIcon={<IconPlus />}
                  render={<Link href="/customers/new" />}
                />
              }
            >
              Add customer
            </HoverCardTrigger>
            <HoverCardContent align="end" size="sm">
              <p className="font-heading text-base/snug font-semibold">
                New customer
              </p>
              <p className="text-muted-foreground">
                Enter a name, email, and company, then choose whether to send an
                invitation.
              </p>
            </HoverCardContent>
          </HoverCard>
        </PageHeaderActions>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <InputGroup className="max-w-xs">
          <InputGroupAddon htmlFor="customer-search">
            <IconSearch aria-hidden="true" />
            <span className="sr-only">Search customers</span>
          </InputGroupAddon>
          <InputGroupInput
            id="customer-search"
            ref={searchRef}
            type="search"
            placeholder="Search by name, email or company"
            value={query}
            onValueChange={(value) => {
              setQuery(value)
              resetPage()
            }}
          />
        </InputGroup>
        <div className="sm:hidden">
          <Select
            items={filters}
            value={status}
            onValueChange={(next) => {
              if (next === null) return
              setStatus(next)
              resetPage()
            }}
          >
            <SelectTrigger aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent listLabel="Customer statuses">
              {filters.map((filter) => (
                <SelectItem key={filter.value} value={filter.value}>
                  {filter.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <RadioGroup
          className="hidden sm:flex"
          aria-label="Filter by status"
          orientation="horizontal"
          value={status}
          onValueChange={(next) => {
            setStatus(next)
            resetPage()
          }}
        >
          {filters.map((filter) => (
            <div key={filter.value} className="flex min-h-9 items-center gap-2">
              <RadioGroupItem
                id={`customer-status-${filter.value}`}
                size="sm"
                value={filter.value}
              />
              <Label htmlFor={`customer-status-${filter.value}`}>
                {filter.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
        <Drawer showSwipeHandle>
          <DrawerTrigger
            render={<Button variant="outline" />}
            className="ms-auto sm:hidden"
          >
            Table options
          </DrawerTrigger>
          <DrawerContent size="sm">
            <DrawerHeader>
              <DrawerTitle>Table options</DrawerTitle>
              <DrawerDescription>
                Adjust the spacing between customer rows.
              </DrawerDescription>
            </DrawerHeader>
            {densityOptions}
          </DrawerContent>
        </Drawer>
        <Popover>
          <PopoverTrigger
            render={<Button variant="outline" />}
            className="ms-auto hidden sm:inline-flex"
          >
            Table options
          </PopoverTrigger>
          <PopoverContent align="end" size="sm" showCloseButton>
            <PopoverTitle>Table options</PopoverTitle>
            {densityOptions}
          </PopoverContent>
        </Popover>
      </div>

      <DataTable
        table={table}
        label="Customers"
        size={compact ? "sm" : "default"}
        rowContextMenu={(row) => customerMenu(row.original, tableMeta)}
        rowMenuLabel="Customer actions"
        empty={
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconSearch />
              </EmptyMedia>
              <EmptyTitle>
                {customers.length ? "No customers found" : "No customers yet"}
              </EmptyTitle>
            </EmptyHeader>
            {customers.length > 0 && (
              <EmptyContent>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setQuery("")
                    setStatus("all")
                    resetPage()
                    searchRef.current?.focus()
                  }}
                >
                  Clear filters
                </Button>
              </EmptyContent>
            )}
          </Empty>
        }
        pagination={
          <DataTablePagination
            table={table}
            variant="numbered"
            showPageSize={false}
            navigationLabel="Customer pages"
          />
        }
      />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete customer?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} and their history will be removed. This
              can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              loadingLabel="Deleting"
              onClick={confirmDelete}
            >
              Delete customer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
