"use client"

import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  tableFeatures,
  useTable,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type TableOptions,
} from "@tanstack/react-table"
import { useState } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { Checkbox } from "@athene-x/ui/components/checkbox"
import { ContextMenuItem } from "@athene-x/ui/components/context-menu"
import {
  DataTable,
  DataTablePagination,
  dataTableFeatures,
} from "@athene-x/ui/components/data-table"
import { Input } from "@athene-x/ui/components/input"

const features = tableFeatures({
  ...dataTableFeatures,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
})

type Invoice = {
  id: string
  customer: string
  amount: number
  status: "paid" | "due" | "overdue"
}

const helper = createColumnHelper<typeof features, Invoice>()
const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
})

const customers = [
  "Northpeak",
  "Bluefern",
  "Lumenworks",
  "Harborline",
  "บริษัท สยามพัฒนา จำกัด",
]

const invoices: Invoice[] = Array.from({ length: 23 }, (_, index) => ({
  id: `INV-${String(index + 1).padStart(3, "0")}`,
  customer: customers[index % 5]!,
  amount: ((index * 7919) % 9000) + 100,
  status: (["paid", "due", "overdue"] as const)[index % 3]!,
}))

const columns = helper.columns([
  helper.accessor("id", {
    header: "Invoice",
    meta: { pinned: "start", cellClassName: "font-medium" },
  }),
  helper.accessor("customer", { header: "Customer" }),
  helper.accessor("amount", {
    header: "Amount",
    cell: ({ getValue }) => baht.format(getValue()),
    meta: {
      headerClassName: "text-end",
      cellClassName: "text-end tabular-nums",
    },
  }),
  // Plain text: a Badge's own colours fall below 4.5:1 on a selected row in
  // some styles (sera's secondary on muted).
  helper.accessor("status", {
    header: "Status",
    enableSorting: false,
    cell: ({ getValue }) => <span className="capitalize">{getValue()}</span>,
  }),
])

const selectColumns = helper.columns([
  helper.display({
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all"
        checked={table.getIsAllRowsSelected()}
        // TanStack v9's getIsSomeRowsSelected is true when all are, too.
        indeterminate={
          table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()
        }
        onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${row.original.id}`}
        checked={row.getIsSelected()}
        onCheckedChange={(checked) => row.toggleSelected(checked)}
      />
    ),
    meta: { headerClassName: "w-10", cellClassName: "w-10" },
  }),
  ...columns,
])

const actionColumns = helper.columns([
  ...columns,
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: () => (
      <Button variant="ghost" size="sm">
        Open
      </Button>
    ),
    meta: { pinned: "end" },
  }),
])

/** A table of invoices that sorts, pages and selects in the browser. */
function InvoiceTable({
  data = invoices,
  pageSize = 5,
  selected = {},
  tableColumns = columns,
  ...props
}: Partial<React.ComponentProps<typeof DataTable<typeof features, Invoice>>> & {
  data?: Invoice[]
  pageSize?: number
  selected?: RowSelectionState
  tableColumns?: TableOptions<typeof features, Invoice>["columns"]
}) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  })
  const [rowSelection, setRowSelection] = useState<RowSelectionState>(selected)
  const table = useTable({
    features,
    columns: tableColumns,
    data,
    getRowId: (row) => row.id,
    // Numbers would otherwise sort descending first.
    sortDescFirst: false,
    state: { sorting, pagination, rowSelection },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
  })
  return <DataTable label="Invoices" {...props} table={table} />
}

// Sort by a column header, page with the footer.
export function Default() {
  return (
    <div className="w-[48rem]">
      <InvoiceTable />
    </div>
  )
}

export function SelectableRows() {
  return (
    <div className="w-[48rem]">
      <InvoiceTable
        tableColumns={selectColumns}
        selected={{ "INV-002": true }}
        pagination={null}
        data={invoices.slice(0, 4)}
      />
    </div>
  )
}

export function Small() {
  return (
    <div className="w-[48rem]">
      <InvoiceTable spacing="sm" />
    </div>
  )
}

export function Loading() {
  return (
    <div className="w-[48rem]">
      <InvoiceTable
        isLoading
        loadingLabel="Loading invoices"
        pagination={null}
      />
    </div>
  )
}

export function Empty() {
  return (
    <div className="w-[48rem]">
      <InvoiceTable
        data={[]}
        emptyLabel="No invoices found"
        emptyDescription="Try another search."
        pagination={null}
      />
    </div>
  )
}

// A search box above the table, rows that open on click, and a menu on
// right click.
export function ClickableRows() {
  const [search, setSearch] = useState("")
  const [opened, setOpened] = useState<string | null>(null)
  const needle = search.trim().toLowerCase()
  const filtered = needle
    ? invoices.filter((invoice) =>
        invoice.customer.toLowerCase().includes(needle)
      )
    : invoices
  return (
    <div className="grid w-[48rem] gap-3">
      <InvoiceTable
        data={filtered}
        toolbar={
          <Input
            aria-label="Search customers"
            placeholder="Search customers"
            className="max-w-xs"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        }
        onRowClick={(row) => setOpened(row.original.id)}
        rowContextMenu={(row) => (
          <>
            <ContextMenuItem onClick={() => setOpened(row.original.id)}>
              Open {row.original.id}
            </ContextMenuItem>
            <ContextMenuItem>Archive {row.original.id}</ContextMenuItem>
          </>
        )}
        rowMenuLabel="Invoice actions"
      />
      <output className="text-sm">
        {opened ? `Opened ${opened}` : "Click a row to open it."}
      </output>
    </div>
  )
}

// The first column stays put and the actions stay at the end while the
// rest scrolls sideways.
export function PinnedColumns() {
  return (
    <div className="w-[44rem]">
      <InvoiceTable
        tableColumns={actionColumns}
        tableClassName="min-w-[64rem]"
        pageSize={3}
        pagination={null}
      />
    </div>
  )
}

export function NumberedPagination() {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 4,
    pageSize: 2,
  })
  const table = useTable({
    features,
    columns,
    data: invoices,
    state: { pagination },
    onPaginationChange: setPagination,
  })
  return (
    <div className="w-[48rem]">
      <DataTable
        table={table}
        label="Invoices"
        pagination={
          <DataTablePagination
            table={table}
            appearance="numbered"
            showPageSize={false}
          />
        }
      />
    </div>
  )
}
