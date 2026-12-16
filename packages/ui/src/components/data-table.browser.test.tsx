import {
  columnSizingFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createExpandedRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ExpandedState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type TableOptions,
} from "@tanstack/react-table"
import { screen, waitFor, within } from "@testing-library/dom"
import { useState } from "react"
import type * as React from "react"
import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { Checkbox } from "@athene-x/ui/components/checkbox"
import { ContextMenuItem } from "@athene-x/ui/components/context-menu"
import {
  DataTable,
  DataTablePagination,
  dataTableFeatures,
  pageRange,
  type DataTableColumnMeta,
} from "@athene-x/ui/components/data-table"

import { render } from "../internal/test"

// The main behaviour of the data table: a header sorts its column, the
// footer pages, checkboxes select rows, a clickable row opens by click or
// Enter, a right click opens the row's menu, numbered pagination jumps to a
// page, and a server feature set without selection (a list layer's) still
// types and renders. Edge cases were cut with the owner's
// scope (recipe section I).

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
  /** Line items, shown as child rows by a table with row expanding. */
  subRows?: Invoice[]
}

const helper = createColumnHelper<typeof features, Invoice>()
const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
})
const customers = ["Northpeak", "Bluefern", "Lumenworks", "Harborline", "Acme"]

const invoices: Invoice[] = Array.from({ length: 23 }, (_, index) => ({
  id: `INV-${String(index + 1).padStart(3, "0")}`,
  customer: customers[index % 5]!,
  amount: ((index * 7919) % 9000) + 100,
  status: (["paid", "due", "overdue"] as const)[index % 3]!,
}))

const columns = helper.columns([
  helper.accessor("id", { header: "Invoice", meta: { pinned: "start" } }),
  helper.accessor("customer", { header: "Customer" }),
  helper.accessor("amount", {
    header: "Amount",
    cell: ({ getValue }) => baht.format(getValue()),
    meta: { headerClassName: "text-end", cellClassName: "text-end" },
  }),
  helper.accessor("status", { header: "Status", enableSorting: false }),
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
  }),
  ...columns,
])

function InvoiceTable({
  data = invoices,
  pageSize = 5,
  tableColumns = columns,
  ...props
}: Partial<React.ComponentProps<typeof DataTable<typeof features, Invoice>>> & {
  data?: Invoice[]
  pageSize?: number
  tableColumns?: TableOptions<typeof features, Invoice>["columns"]
}) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  })
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const table = useTable({
    features,
    columns: tableColumns,
    data,
    getRowId: (row) => row.id,
    sortDescFirst: false,
    state: { sorting, pagination, rowSelection },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
  })
  return <DataTable label="Invoices" {...props} table={table} />
}

const bodyRows = (table: HTMLElement) =>
  within(table).getAllByRole("row").slice(1) as HTMLTableRowElement[]

test("a header's button sorts its column ascending, then descending, then not at all", async () => {
  const { canvas } = await render(<InvoiceTable />)

  const table = canvas.getByRole("table", { name: "Invoices" })
  const header = within(table).getByRole("columnheader", { name: /Amount/ })
  const sort = within(header).getByRole("button", { name: "Amount" })
  expect(header).toHaveAttribute("aria-sort", "none")
  expect(bodyRows(table)[0]).toMatchTextContent("INV-001")

  await userEvent.click(sort)
  expect(header).toHaveAttribute("aria-sort", "ascending")
  expect(bodyRows(table)[0]).toMatchTextContent("฿100")
  await userEvent.click(sort)
  expect(header).toHaveAttribute("aria-sort", "descending")
  await userEvent.click(sort)
  expect(header).toHaveAttribute("aria-sort", "none")
  expect(bodyRows(table)[0]).toMatchTextContent("INV-001")

  // A column with sorting turned off has no button.
  const status = within(table).getByRole("columnheader", { name: "Status" })
  expect(status).not.toHaveAttribute("aria-sort")
  expect(within(status).queryByRole("button")).toBeNull()
})

test("the footer pages through the rows and changes how many a page shows", async () => {
  const { canvas } = await render(<InvoiceTable />)

  const table = canvas.getByRole("table", { name: "Invoices" })
  const nav = canvas.getByRole("navigation", { name: "Pagination" })
  const previous = within(nav).getByRole("button", { name: "Previous" })
  const next = within(nav).getByRole("button", { name: "Next" })
  expect(bodyRows(table)).toHaveLength(5)
  expect(within(nav).getByText("1–5 of 23")).toBeVisible()
  expect(previous).toHaveAttribute("aria-disabled", "true")

  await userEvent.click(next)
  expect(bodyRows(table)[0]).toMatchTextContent("INV-006")
  expect(within(nav).getByText("6–10 of 23")).toBeVisible()
  expect(previous).not.toHaveAttribute("aria-disabled")

  await userEvent.selectOptions(
    within(nav).getByRole("combobox", { name: "Rows per page" }),
    "20"
  )
  expect(bodyRows(table)).toHaveLength(20)
  expect(within(nav).getByText("1–20 of 23")).toBeVisible()
})

test("checkboxes select a row and then all of them, and a selected row is marked", async () => {
  const { canvas } = await render(
    <InvoiceTable
      tableColumns={selectColumns}
      data={invoices.slice(0, 4)}
      pagination={null}
    />
  )

  const table = canvas.getByRole("table", { name: "Invoices" })
  const row = within(table).getByRole("row", { name: /INV-002/ })
  expect(row).not.toHaveAttribute("data-state")
  await userEvent.click(
    within(row).getByRole("checkbox", { name: "Select INV-002" })
  )
  expect(row).toHaveAttribute("data-state", "selected")

  const all = within(table).getByRole("checkbox", { name: "Select all" })
  expect(all).toHaveAttribute("aria-checked", "mixed")
  await userEvent.click(all)
  expect(all).toHaveAttribute("aria-checked", "true")
  for (const each of bodyRows(table)) {
    expect(each).toHaveAttribute("data-state", "selected")
  }
})

test("a clickable row opens on click or Enter, and a control inside it does not open it", async () => {
  const opened = vi.fn()
  const { canvas } = await render(
    <div className="grid gap-6">
      <InvoiceTable
        tableColumns={selectColumns}
        data={invoices.slice(0, 3)}
        pagination={null}
        onRowClick={(row) => opened(row.original.id)}
      />
      <InvoiceTable
        label="Plain"
        data={invoices.slice(0, 1)}
        pagination={null}
      />
    </div>
  )

  const table = canvas.getByRole("table", { name: "Invoices" })
  const row = within(table).getByRole("row", { name: /INV-002/ })
  expect(row).toHaveAttribute("data-clickable")
  expect(getComputedStyle(row).cursor).toBe("pointer")
  await userEvent.click(within(row).getByText("INV-002"))
  expect(opened.mock.calls).toEqual([["INV-002"]])

  await userEvent.click(
    within(row).getByRole("checkbox", { name: "Select INV-002" })
  )
  expect(row).toHaveAttribute("data-state", "selected")
  expect(opened).toHaveBeenCalledOnce()

  // Reachable without a pointer.
  expect(row).toHaveAttribute("tabindex", "0")
  row.focus()
  await userEvent.keyboard("{Enter}")
  expect(opened).toHaveBeenCalledTimes(2)

  // The control: without onRowClick a row is neither clickable nor focusable.
  const plain = bodyRows(canvas.getByRole("table", { name: "Plain" }))[0]!
  expect(plain).not.toHaveAttribute("data-clickable")
  expect(plain).not.toHaveAttribute("tabindex")
})

test("a right click on a row opens its menu, whose item acts on that row", async () => {
  const archived = vi.fn()
  const { canvas } = await render(
    <InvoiceTable
      pagination={null}
      rowContextMenu={(row) => (
        <ContextMenuItem onClick={() => archived(row.original.id)}>
          Archive {row.original.id}
        </ContextMenuItem>
      )}
      rowMenuLabel="Invoice actions"
    />
  )

  const table = canvas.getByRole("table", { name: "Invoices" })
  const row = within(table).getByRole("row", { name: /INV-002/ })
  await userEvent.click(within(row).getByText("INV-002"), { button: "right" })
  const menu = await screen.findByRole("menu", { name: "Invoice actions" })
  await waitFor(() => expect(menu).toBeVisible())
  await waitFor(() =>
    expect(menu).toContainElement(document.activeElement as HTMLElement)
  )
  // The menu is portalled: the table body still holds only rows.
  expect(
    [...table.querySelector("tbody")!.children].every(
      (child) => child.tagName === "TR"
    )
  ).toBe(true)

  await userEvent.click(
    within(menu).getByRole("menuitem", { name: "Archive INV-002" })
  )
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
  expect(archived.mock.calls).toEqual([["INV-002"]])
})

function NumberedTable() {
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
    <DataTable
      table={table}
      label="Invoices"
      pagination={
        <DataTablePagination
          table={table}
          appearance="numbered"
          showTotal={false}
          showPageSize={false}
        />
      }
    />
  )
}

test("numbered pagination marks the current page, jumps to a page and shows gaps as more pages", async () => {
  expect(pageRange(5, 12)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 12])
  expect(pageRange(1, 5)).toEqual([1, 2, "ellipsis", 5])
  expect(pageRange(3, 5)).toEqual([1, 2, 3, 4, 5])

  const { canvas } = await render(<NumberedTable />)

  const nav = canvas.getByRole("navigation", { name: "Pagination" })
  expect(within(nav).getByText("Page 5 of 12")).toBeVisible()
  expect(within(nav).getByRole("button", { name: "Page 5" })).toHaveAttribute(
    "aria-current",
    "page"
  )
  expect(
    within(nav).getByRole("button", { name: "Page 4" })
  ).not.toHaveAttribute("aria-current")
  // The gaps are read: upstream's ellipsis is aria-hidden by default.
  const gaps = within(nav).getAllByText("More pages")
  expect(gaps).toHaveLength(2)
  for (const gap of gaps) expect(gap.closest("[aria-hidden=true]")).toBeNull()

  await userEvent.click(within(nav).getByRole("button", { name: "Page 12" }))
  expect(within(nav).getByText("Page 12 of 12")).toBeVisible()
  expect(within(nav).getByRole("button", { name: "Next" })).toHaveAttribute(
    "aria-disabled",
    "true"
  )
  await userEvent.click(within(nav).getByRole("button", { name: "Previous" }))
  expect(within(nav).getByText("Page 11 of 12")).toBeVisible()
})

// The feature set of a list layer over server data: sorting, pagination,
// expanding and column sizing, and no selection. Built from TanStack alone,
// without dataTableFeatures, so it shows DataTable takes any feature set.
const listFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  rowExpandingFeature,
  columnSizingFeature,
  columnMeta: {} as DataTableColumnMeta,
  expandedRowModel: createExpandedRowModel(),
})
const listHelper = createColumnHelper<typeof listFeatures, Invoice>()
const listColumns = listHelper.columns([
  listHelper.accessor("id", { header: "Invoice", meta: { pinned: "start" } }),
  listHelper.accessor("customer", { header: "Customer" }),
  listHelper.accessor("amount", {
    header: "Amount",
    cell: ({ getValue }) => baht.format(getValue()),
    meta: { headerClassName: "text-end", cellClassName: "text-end" },
  }),
])

const withLines: Invoice[] = invoices.slice(0, 5).map((invoice, index) =>
  index === 0
    ? {
        ...invoice,
        subRows: ["A", "B"].map((line) => ({
          ...invoice,
          id: `${invoice.id}-${line}`,
          amount: invoice.amount / 2,
        })),
      }
    : invoice
)

function ServerList() {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 5,
  })
  const [expanded, setExpanded] = useState<ExpandedState>({ "INV-001": true })
  const table = useTable({
    features: listFeatures,
    columns: listColumns,
    data: withLines,
    getRowId: (row) => row.id,
    getSubRows: (row) => row.subRows,
    manualSorting: true,
    sortDescFirst: false,
    manualPagination: true,
    rowCount: 40,
    state: { sorting, pagination, expanded },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onExpandedChange: setExpanded,
  })
  return (
    <DataTable<typeof listFeatures, Invoice>
      table={table}
      label="Server invoices"
    />
  )
}

test("a list layer's feature set without selection shows child rows, the server's total and its sort state", async () => {
  const { canvas } = await render(<ServerList />)

  const table = canvas.getByRole("table", { name: "Server invoices" })
  expect(bodyRows(table).map((row) => row.cells[0]!.textContent)).toEqual([
    "INV-001",
    "INV-001-A",
    "INV-001-B",
    "INV-002",
    "INV-003",
    "INV-004",
    "INV-005",
  ])
  // Without selection no row is marked selected.
  expect(table.querySelectorAll("tr[data-state]")).toHaveLength(0)
  expect(canvas.getByText("1–5 of 40")).toBeVisible()

  const header = within(table).getByRole("columnheader", { name: /Amount/ })
  await userEvent.click(within(header).getByRole("button", { name: "Amount" }))
  expect(header).toHaveAttribute("aria-sort", "ascending")
  // The server sorts: the rows stay in the order given.
  expect(bodyRows(table)[0]!.cells[0]).toHaveTextContent("INV-001")
})

const visibilityFeatures = tableFeatures({
  rowPaginationFeature,
  columnVisibilityFeature,
  columnMeta: {} as DataTableColumnMeta,
})
const visibilityHelper = createColumnHelper<
  typeof visibilityFeatures,
  Invoice
>()
const visibilityColumns = visibilityHelper.columns([
  visibilityHelper.accessor("id", { header: "Invoice" }),
  visibilityHelper.accessor("customer", { header: "Customer" }),
  visibilityHelper.accessor("status", { header: "Status" }),
])

function UnknownCountList() {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 2,
    pageSize: 5,
  })
  const table = useTable({
    features: visibilityFeatures,
    columns: visibilityColumns,
    // The server sends one page at a time and doesn't say how many there are.
    data: invoices.slice(10, 15),
    getRowId: (row) => row.id,
    manualPagination: true,
    pageCount: -1,
    state: { pagination, columnVisibility: { customer: false } },
    onPaginationChange: setPagination,
  })
  return (
    <DataTable<typeof visibilityFeatures, Invoice>
      table={table}
      label="Unknown count"
    />
  )
}

test("a hidden column leaves the rows too, and an unknown page count shows the page, not a total", async () => {
  const { canvas } = await render(<UnknownCountList />)

  const table = canvas.getByRole("table", { name: "Unknown count" })
  const headers = within(table).getAllByRole("columnheader")
  expect(headers.map((header) => header.textContent)).toEqual([
    "Invoice",
    "Status",
  ])
  for (const row of bodyRows(table)) expect(row.cells).toHaveLength(2)
  expect(within(table).queryByText("Bluefern")).toBeNull()

  const nav = canvas.getByRole("navigation", { name: "Pagination" })
  expect(within(nav).getByText("Page 3")).toBeVisible()
  expect(within(nav).queryByText(/ of /)).toBeNull()
})

const twoPinnedColumns = helper.columns([
  helper.accessor("id", { header: "Invoice", meta: { pinned: "start" } }),
  helper.accessor("customer", {
    header: "Customer",
    meta: { pinned: "start" },
  }),
  helper.accessor("amount", { header: "Amount" }),
  helper.accessor("status", { header: "Status", meta: { pinned: "end" } }),
])

test("columns pinned to the same side sit one after the other, not on top of each other", async () => {
  const { canvas } = await render(
    <div className="w-[48rem]">
      <InvoiceTable tableColumns={twoPinnedColumns} pagination={null} />
    </div>
  )
  const table = canvas.getByRole("table", { name: "Invoices" })
  const [invoice, customer, , status] =
    within(table).getAllByRole("columnheader")
  await waitFor(() =>
    expect(getComputedStyle(customer!).insetInlineStart).toBe(
      `${invoice!.offsetWidth}px`
    )
  )
  expect(getComputedStyle(invoice!).insetInlineStart).toBe("0px")
  expect(getComputedStyle(status!).insetInlineEnd).toBe("0px")
  const [firstCell, secondCell] = within(bodyRows(table)[0]!).getAllByRole(
    "cell"
  )
  expect(getComputedStyle(secondCell!).insetInlineStart).toBe(
    `${firstCell!.offsetWidth}px`
  )
})
