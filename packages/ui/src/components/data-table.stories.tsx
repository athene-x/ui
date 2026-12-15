import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  columnSizingFeature,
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
import { useState } from "react"
import type * as React from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Checkbox } from "@athene-x/ui/components/checkbox"
import { ContextMenuItem } from "@athene-x/ui/components/context-menu"
import {
  DataTable,
  DataTablePagination,
  dataTableFeatures,
  pageRange,
  type DataTableColumnMeta,
} from "@athene-x/ui/components/data-table"
import { Input } from "@athene-x/ui/components/input"
import { Item, ItemContent, ItemTitle } from "@athene-x/ui/components/item"

import {
  box,
  inDark,
  parkPointer,
  referencePlay,
  releasePointer,
  settled,
  silenceWarnings,
} from "../internal/story"

const features = tableFeatures({
  ...dataTableFeatures,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
})
const helper = createColumnHelper<typeof features, Invoice>()
const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
})

type Invoice = {
  id: string
  customer: string
  amount: number
  status: "paid" | "due" | "overdue"
  /** Line items, shown as child rows by a table with row expanding. */
  subRows?: Invoice[]
}

const meta = {
  title: "Components/DataTable",
  component: DataTable<typeof features, Invoice>,
} satisfies Meta<typeof DataTable<typeof features, Invoice>>
export default meta
// Stories render their own table, so args are optional.
type Story = StoryObj<
  Partial<React.ComponentProps<typeof DataTable<typeof features, Invoice>>>
>

const customers = [
  "Northpeak",
  "Bluefern",
  "Lumenworks",
  "Harborline",
  "บริษัท สยามพัฒนา จำกัด",
]

function makeInvoices(count: number, digits = 3): Invoice[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `INV-${String(index + 1).padStart(digits, "0")}`,
    customer: customers[index % 5]!,
    amount: ((index * 7919) % 9000) + 100,
    status: (["paid", "due", "overdue"] as const)[index % 3]!,
  }))
}

const invoices = makeInvoices(23)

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
  // Plain text: a Badge's own colours fall below 4.5:1 on a selected row
  // in some styles (sera's secondary on muted).
  helper.accessor("status", {
    header: "Status",
    enableSorting: false,
    cell: ({ getValue }) => <span className="capitalize">{getValue()}</span>,
  }),
])

const empty: Invoice[] = []

type TableProps = Partial<
  React.ComponentProps<typeof DataTable<typeof features, Invoice>>
>

function InvoiceTable({
  data = invoices,
  pageSize = 5,
  selected = {},
  tableColumns = columns,
  ...props
}: TableProps & {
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

const bodyRows = (table: HTMLElement) =>
  within(table).getAllByRole("row").slice(1) as HTMLTableRowElement[]

export const SortingAndPaging: Story = {
  render: () => <InvoiceTable />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const rows = () => bodyRows(table)
    await expect(rows()).toHaveLength(5)
    await expect(rows()[0]).toHaveTextContent("INV-001")
    const amountHeader = within(table).getByRole("columnheader", {
      name: /Amount/,
    })
    await expect(amountHeader).toHaveAttribute("aria-sort", "none")
    await expect(amountHeader).toHaveAttribute("scope", "col")
    await expect(getComputedStyle(amountHeader).textAlign).toBe("end")
    const sortAmount = within(amountHeader).getByRole("button", {
      name: "Amount",
    })
    await expect(sortAmount).toHaveAttribute("type", "button")
    await userEvent.click(sortAmount)
    await expect(amountHeader).toHaveAttribute("aria-sort", "ascending")
    await expect(sortAmount).toHaveAttribute("data-sorted", "asc")
    await expect(rows()[0]).toHaveTextContent("฿100")
    await userEvent.click(sortAmount)
    await expect(amountHeader).toHaveAttribute("aria-sort", "descending")
    await userEvent.click(sortAmount)
    await expect(amountHeader).toHaveAttribute("aria-sort", "none")
    await expect(sortAmount).not.toHaveAttribute("data-sorted")
    await expect(rows()[0]).toHaveTextContent("INV-001")
    const status = within(table).getByRole("columnheader", { name: "Status" })
    await expect(status).not.toHaveAttribute("aria-sort")
    await expect(status).toHaveAttribute("scope", "col")
    await expect(within(status).queryByRole("button")).toBeNull()
    await expect(canvas.getByText("1–5 of 23")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    await expect(rows()[0]).toHaveTextContent("INV-006")
    await expect(canvas.getByText("6–10 of 23")).toBeVisible()
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Rows per page" }),
      "10"
    )
    await expect(rows()).toHaveLength(10)
  }),
}

export const LoadingAndEmpty: Story = {
  render: () => (
    <div className="grid gap-6">
      <InvoiceTable
        isLoading
        loadingLabel="กำลังโหลดใบแจ้งหนี้"
        pagination={null}
      />
      <InvoiceTable
        data={empty}
        emptyLabel="ไม่พบใบแจ้งหนี้"
        emptyDescription="ลองเปลี่ยนคำค้นหา"
        pagination={null}
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [loading, emptyTable] = canvas.getAllByRole("table", {
      name: "Invoices",
    }) as [HTMLElement, HTMLElement]
    await expect(loading).toHaveAttribute("aria-busy", "true")
    await expect(emptyTable).not.toHaveAttribute("aria-busy")
    await expect(
      within(loading).getByText("กำลังโหลดใบแจ้งหนี้")
    ).toBeInTheDocument()
    await expect(
      loading.querySelectorAll("[data-slot=skeleton]").length
    ).toBeGreaterThanOrEqual(4 * 5)
    await expect(loading.querySelectorAll("tbody tr")).toHaveLength(5)
    await expect(within(loading).getAllByRole("row")).toHaveLength(2)
    await expect(within(emptyTable).getByText("ไม่พบใบแจ้งหนี้")).toBeVisible()
    await expect(within(emptyTable).getByText("ลองเปลี่ยนคำค้นหา")).toBeVisible()
    const cell = within(emptyTable).getByText("ไม่พบใบแจ้งหนี้").closest("td")!
    await expect(cell).toHaveAttribute("colspan", "4")
    await expect(canvas.queryByRole("navigation")).toBeNull()
  }),
}

export const PageSizeOutsideChoices: Story = {
  render: function Example() {
    const [pagination, setPagination] = useState<PaginationState>({
      pageIndex: 0,
      pageSize: 15,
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
        spacing="sm"
        pagination={
          <DataTablePagination
            table={table}
            pageSizeLabel="แถวต่อหน้า"
            formatTotal={({ from, to, total }) => `${from}-${to} / ${total}`}
          />
        }
      />
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Pagination" })
    const select = within(nav).getByRole("combobox", { name: "แถวต่อหน้า" })
    // The current size stays selectable, in order with the other choices.
    await expect(select).toHaveValue("15")
    await expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["10", "15", "20", "50", "100"])
    const previous = within(nav).getByRole("button", { name: "Previous" })
    const next = within(nav).getByRole("button", { name: "Next" })
    await expect(previous).toHaveAttribute("aria-disabled", "true")
    await expect(next).not.toHaveAttribute("aria-disabled")
    await expect(within(nav).getByText("1-15 / 23")).toBeVisible()
    await userEvent.click(next)
    await expect(within(nav).getByText("16-23 / 23")).toBeVisible()
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await expect(previous).not.toHaveAttribute("aria-disabled")
    await userEvent.selectOptions(select, "50")
    await expect(within(nav).getByText("1-23 / 23")).toBeVisible()
    await expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["10", "20", "50", "100"])
  }),
}

export const ServerDataShrinks: Story = {
  render: function Example() {
    const [total, setTotal] = useState(23)
    const [pagination, setPagination] = useState<PaginationState>({
      pageIndex: 4,
      pageSize: 5,
    })
    const table = useTable({
      features,
      columns,
      data: invoices.slice(15, 20),
      manualPagination: true,
      rowCount: total,
      state: { pagination },
      onPaginationChange: setPagination,
    })
    return (
      <div className="grid gap-3">
        <Button
          variant="outline"
          size="sm"
          className="justify-self-start"
          onClick={() => setTotal(20)}
        >
          Delete last page
        </Button>
        <DataTable table={table} label="Invoices" />
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Pagination" })
    await expect(within(nav).getByText("21–23 of 23")).toBeVisible()
    await userEvent.click(
      canvas.getByRole("button", { name: "Delete last page" })
    )
    // The page index still points past the end; the text follows the last page.
    await expect(within(nav).getByText("16–20 of 20")).toBeVisible()
    await expect(
      within(nav).getByRole("button", { name: "Next" })
    ).toHaveAttribute("aria-disabled", "true")
    const previous = within(nav).getByRole("button", { name: "Previous" })
    await expect(previous).not.toHaveAttribute("aria-disabled")
    // Previous goes back from the page shown, not from the index past the end.
    await userEvent.click(previous)
    await expect(within(nav).getByText("11–15 of 20")).toBeVisible()
    await expect(
      within(nav).getByRole("button", { name: "Next" })
    ).not.toHaveAttribute("aria-disabled")
    await userEvent.click(within(nav).getByRole("button", { name: "Next" }))
    await expect(within(nav).getByText("16–20 of 20")).toBeVisible()
  }),
}

const selectColumns = helper.columns([
  helper.display({
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all"
        checked={table.getIsAllRowsSelected()}
        indeterminate={table.getIsSomeRowsSelected()}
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

export const SelectableRows: Story = {
  render: function Example() {
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
    const table = useTable({
      features,
      columns: selectColumns,
      data: invoices.slice(0, 4),
      getRowId: (row) => row.id,
      state: { rowSelection },
      onRowSelectionChange: setRowSelection,
    })
    return (
      <div className="grid gap-3">
        <DataTable
          table={table}
          label="Invoices"
          spacing="sm"
          pagination={null}
        />
        <output className="text-sm text-muted-foreground">
          {Object.keys(rowSelection).length} selected
        </output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const output = canvas.getByRole("status")
    const row = within(table).getByRole("row", { name: /INV-002/ })
    // nova's cn-table-cell-spacing-sm is p-1.5.
    await expect(
      getComputedStyle(within(row).getAllByRole("cell")[1]!).paddingTop
    ).toBe("6px")
    await expect(row).not.toHaveAttribute("data-state")
    await userEvent.click(
      within(row).getByRole("checkbox", { name: "Select INV-002" })
    )
    await expect(row).toHaveAttribute("data-state", "selected")
    await expect(output).toHaveTextContent("1 selected")
    const all = within(table).getByRole("checkbox", { name: "Select all" })
    await expect(all).toHaveAttribute("aria-checked", "mixed")
    await userEvent.click(all)
    await expect(output).toHaveTextContent("4 selected")
    await expect(
      bodyRows(table).every((r) => r.dataset.state === "selected")
    ).toBe(true)
  }),
}

const narrowColumns = helper.columns([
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

export const NarrowSpace: Story = {
  render: function Example() {
    const table = useTable({
      features,
      columns: narrowColumns,
      data: invoices.slice(0, 3),
    })
    return (
      <div className="w-72">
        <DataTable table={table} label="Invoices" pagination={null} />
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    // Table's own container scrolls, inside the frame.
    const scroll = table.parentElement!
    await expect(scroll).toHaveAttribute("data-slot", "table-container")
    const frame = canvasElement.querySelector("[data-slot=data-table-frame]")!
    await expect(box(frame).width).toBe(288)
    await expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth)
    // The hidden "Actions" header must not widen the page outside the frame.
    await expect(document.documentElement.scrollWidth).toBe(
      document.documentElement.clientWidth
    )
    const row = within(table).getByRole("row", { name: /INV-001/ })
    // One line of text per row: the table scrolls rather than wrapping.
    await expect(box(row).height).toBeLessThan(64)
    // Narrower than 42rem, the start column scrolls with the rest. It stays
    // positioned, so the sort button covers only its own header.
    const pinned = within(table).getByRole("columnheader", { name: /Invoice/ })
    await expect(getComputedStyle(pinned).position).toBe("relative")
    const customer = within(table).getByRole("columnheader", {
      name: /Customer/,
    })
    const target = box(customer)
    const hit = document.elementFromPoint(
      target.left + target.width / 2,
      target.top + target.height / 2
    )
    await expect(
      within(customer).getByRole("button", { name: "Customer" })
    ).toContainElement(hit as HTMLElement)
  }),
}

export const PinnedColumnWide: Story = {
  render: function Example() {
    const table = useTable({
      features,
      columns: narrowColumns,
      data: invoices.slice(0, 3),
    })
    return (
      <div className="w-[44rem]">
        <DataTable
          table={table}
          label="Invoices"
          pagination={null}
          tableClassName="min-w-[64rem]"
        />
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const scroll = table.parentElement!
    const frame = canvasElement.querySelector("[data-slot=data-table-frame]")!
    await expect(box(frame).width).toBe(704)
    await expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth)
    const pinned = within(table).getByRole("columnheader", { name: /Invoice/ })
    await expect(getComputedStyle(pinned).position).toBe("sticky")
    const before = box(pinned).left
    scroll.scrollLeft = 150
    await waitFor(() => expect(scroll.scrollLeft).toBeGreaterThan(0))
    await expect(box(pinned).left).toBe(before)
    const row = within(table).getByRole("row", { name: /INV-001/ })
    const [pinnedCell, otherCell] = within(row).getAllByRole("cell") as [
      HTMLElement,
      HTMLElement,
    ]
    await expect(getComputedStyle(pinnedCell).position).toBe("sticky")
    // Opaque, as the frame is, so the scrolled cells do not show through.
    await expect(getComputedStyle(pinnedCell).backgroundColor).toBe(
      getComputedStyle(frame).backgroundColor
    )
    await expect(getComputedStyle(otherCell).backgroundColor).not.toBe(
      getComputedStyle(frame).backgroundColor
    )
    // The end column stays on the right edge, scrolled or not.
    const actions = within(table).getByRole("columnheader", { name: "Actions" })
    await expect(getComputedStyle(actions).position).toBe("sticky")
    await expect(Math.abs(box(actions).right - box(scroll).right)).toBeLessThan(
      1
    )
    scroll.scrollLeft = 0
    await waitFor(() => expect(scroll.scrollLeft).toBe(0))
    await expect(Math.abs(box(actions).right - box(scroll).right)).toBeLessThan(
      1
    )
  }),
}

// Runs in every style, light here and dark below: the pinned cells of a
// hovered row take the row's hover colour, mixed opaque, which axe checks
// with the pointer parked on the row.
export const HoveredPinnedRow: Story = {
  beforeEach: () => releasePointer,
  render: function Example() {
    const table = useTable({
      features,
      columns: narrowColumns,
      data: invoices.slice(0, 3),
    })
    return (
      <div className="w-[44rem]">
        <DataTable
          table={table}
          label="Invoices"
          pagination={null}
          tableClassName="min-w-[64rem]"
        />
      </div>
    )
  },
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const row = within(table).getByRole("row", {
      name: /INV-002/,
    }) as HTMLTableRowElement
    const start = row.cells[0]!
    const end = row.cells[row.cells.length - 1]!
    const resting = getComputedStyle(start).backgroundColor
    await expect(getComputedStyle(end).backgroundColor).toBe(resting)
    if (!(await parkPointer(row))) return
    await waitFor(() =>
      expect(getComputedStyle(start).backgroundColor).not.toBe(resting)
    )
    await expect(getComputedStyle(end).backgroundColor).toBe(
      getComputedStyle(start).backgroundColor
    )
    await settled(row)
  },
}

export const HoveredPinnedRowDark = inDark(HoveredPinnedRow)

export const MissingPaginationFeatureWarns: Story = {
  beforeEach: silenceWarnings,
  render: function Example() {
    const table = useTable({
      features: tableFeatures({}),
      columns: [{ accessorKey: "id", header: "Invoice" }],
      data: invoices.slice(0, 2),
    })
    return <DataTable table={table} label="Invoices" />
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByRole("table", { name: "Invoices" })).toBeVisible()
    await expect(canvas.queryByRole("navigation")).toBeNull()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("rowPaginationFeature")
    )
  }),
}

export const ServerSorting: Story = {
  render: function Example() {
    const [sorting, setSorting] = useState<SortingState>([])
    const table = useTable({
      features,
      columns,
      data: invoices.slice(0, 5),
      getRowId: (row) => row.id,
      // The server sorts; the table only keeps the state.
      manualSorting: true,
      sortDescFirst: false,
      state: { sorting },
      onSortingChange: setSorting,
    })
    return (
      <div className="grid gap-3">
        <DataTable table={table} label="Invoices" pagination={null} />
        <output className="text-sm text-muted-foreground">
          {JSON.stringify(sorting)}
        </output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const output = canvas.getByRole("status")
    await expect(output).toHaveTextContent("[]")
    const header = within(table).getByRole("columnheader", { name: /Amount/ })
    await userEvent.click(
      within(header).getByRole("button", { name: "Amount" })
    )
    await expect(output).toHaveTextContent('[{"id":"amount","desc":false}]')
    await expect(header).toHaveAttribute("aria-sort", "ascending")
    // Not sorted here: the first row is still the first one given.
    await expect(bodyRows(table)[0]).toHaveTextContent("INV-001")
  }),
}

// The feature set of a list layer over server data: sorting, pagination,
// expanding and column sizing, and no selection.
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
  listHelper.accessor("id", {
    header: "Invoice",
    meta: { pinned: "start", cellClassName: "font-medium" },
  }),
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

export const ListTableFeatures: Story = {
  render: function Example() {
    const [sorting, setSorting] = useState<SortingState>([])
    const [pagination, setPagination] = useState<PaginationState>({
      pageIndex: 0,
      pageSize: 5,
    })
    const [expanded, setExpanded] = useState<ExpandedState>({
      "INV-001": true,
    })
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
      <div className="grid gap-6">
        <DataTable<typeof listFeatures, Invoice>
          table={table}
          label="Server invoices"
        />
        {/* The control: a table with selection marks its selected row. */}
        <InvoiceTable
          label="Selected invoices"
          data={invoices.slice(0, 2)}
          selected={{ "INV-002": true }}
          pagination={null}
        />
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Server invoices" })
    const rows = bodyRows(table)
    await expect(rows.map((row) => row.cells[0]!.textContent)).toEqual([
      "INV-001",
      "INV-001-A",
      "INV-001-B",
      "INV-002",
      "INV-003",
      "INV-004",
      "INV-005",
    ])
    await expect(table.querySelectorAll("tr[data-state]")).toHaveLength(0)
    const control = canvas.getByRole("table", { name: "Selected invoices" })
    await expect(control.querySelectorAll("tr[data-state]")).toHaveLength(1)
    await expect(canvas.getByText("1–5 of 40")).toBeVisible()
    const header = within(table).getByRole("columnheader", { name: /Amount/ })
    await userEvent.click(
      within(header).getByRole("button", { name: "Amount" })
    )
    await expect(header).toHaveAttribute("aria-sort", "ascending")
  }),
}

// Amounts whose smallest is not on the first row.
const thousand = makeInvoices(1000, 4).map((invoice, index) => ({
  ...invoice,
  amount: ((index * 7919 + 4513) % 99_991) + 100,
}))
const smallest = Math.min(...thousand.map((invoice) => invoice.amount))

export const ManyRows: Story = {
  render: () => <InvoiceTable data={thousand} pageSize={100} />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    await expect(table.querySelectorAll("tbody tr")).toHaveLength(100)
    await expect(canvas.getByText("1–100 of 1000")).toBeVisible()
    const amountOf = (row: HTMLTableRowElement) => row.cells[2]!.textContent
    await expect(amountOf(bodyRows(table)[0]!)).not.toBe(baht.format(smallest))
    const header = within(table).getByRole("columnheader", { name: /Amount/ })
    await userEvent.click(
      within(header).getByRole("button", { name: "Amount" })
    )
    await expect(amountOf(bodyRows(table)[0]!)).toBe(baht.format(smallest))
    await expect(table.querySelectorAll("tbody tr")).toHaveLength(100)
  }),
}

function NumberedTable({ pageIndex = 4 }: { pageIndex?: number }) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex,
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
          previousLabel="ก่อนหน้า"
          nextLabel="ถัดไป"
          moreLabel="หน้าอื่น"
          formatPage={(page, count) => `หน้า ${page} จาก ${count}`}
          formatPageLabel={(page) => `หน้า ${page}`}
        />
      }
    />
  )
}

export const NumberedPagination: Story = {
  render: () => <NumberedTable />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(pageRange(5, 12)).toEqual([
      1,
      "ellipsis",
      4,
      5,
      6,
      "ellipsis",
      12,
    ])
    await expect(pageRange(1, 5)).toEqual([1, 2, "ellipsis", 5])
    await expect(pageRange(3, 5)).toEqual([1, 2, 3, 4, 5])
    await expect(pageRange(1, 1)).toEqual([1])
    await expect(pageRange(2, 0)).toEqual([])
    const nav = canvas.getByRole("navigation", { name: "Pagination" })
    await expect(within(nav).getByText("หน้า 5 จาก 12")).toBeVisible()
    const current = within(nav).getByRole("button", { name: "หน้า 5" })
    await expect(current).toHaveAttribute("aria-current", "page")
    await expect(
      within(nav).getByRole("button", { name: "หน้า 4" })
    ).not.toHaveAttribute("aria-current")
    // The gaps are read: upstream's ellipsis is aria-hidden by default.
    const gaps = within(nav).getAllByText("หน้าอื่น")
    await expect(gaps).toHaveLength(2)
    for (const gap of gaps) {
      await expect(gap.closest("[aria-hidden=true]")).toBeNull()
    }
    await expect(within(nav).queryByRole("combobox")).toBeNull()
    await userEvent.click(within(nav).getByRole("button", { name: "หน้า 12" }))
    await expect(within(nav).getByText("หน้า 12 จาก 12")).toBeVisible()
    await expect(
      within(nav).getByRole("button", { name: "ถัดไป" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(within(nav).getByRole("button", { name: "ก่อนหน้า" }))
    await expect(within(nav).getByText("หน้า 11 จาก 12")).toBeVisible()
    await expect(
      within(nav).getByRole("button", { name: "ถัดไป" })
    ).not.toHaveAttribute("aria-disabled")
  }),
}

// Runs in every style: twelve numbered pages in a narrow column wrap inside
// the navigation instead of widening it or the page.
export const PaginationNarrow: Story = {
  render: () => (
    <div className="w-72">
      <NumberedTable />
    </div>
  ),
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Pagination" })
    await expect(box(nav).width).toBe(288)
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth)
    await expect(document.documentElement.scrollWidth).toBe(
      document.documentElement.clientWidth
    )
    for (const name of ["ก่อนหน้า", "ถัดไป", "หน้า 1", "หน้า 12"]) {
      const button = within(nav).getByRole("button", { name })
      await expect(button).toBeVisible()
      await expect(box(button).left).toBeGreaterThanOrEqual(box(nav).left)
      await expect(box(button).right).toBeLessThanOrEqual(box(nav).right)
    }
  },
}

function ServerPages({ label, count }: { label: string; count?: number }) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 2,
    pageSize: 5,
  })
  const table = useTable({
    features,
    columns,
    data: invoices.slice(0, 5),
    manualPagination: true,
    // -1: the server does not tell how many pages there are.
    pageCount: count ?? -1,
    state: { pagination },
    onPaginationChange: setPagination,
  })
  return (
    <DataTable
      table={table}
      label={label}
      pagination={
        <DataTablePagination
          table={table}
          appearance="numbered"
          showTotal={false}
          showPageSize={false}
          navigationLabel={`${label} pages`}
        />
      }
    />
  )
}

export const UnknownPageCount: Story = {
  render: () => (
    <div className="grid gap-6">
      <ServerPages label="Unknown" />
      {/* The control: a known count shows its total and its page numbers. */}
      <ServerPages label="Known" count={6} />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const unknown = canvas.getByRole("navigation", { name: "Unknown pages" })
    const known = canvas.getByRole("navigation", { name: "Known pages" })
    await expect(within(known).getByText("Page 3 of 6")).toBeVisible()
    await expect(
      within(known).getByRole("button", { name: "Page 3" })
    ).toHaveAttribute("aria-current", "page")
    // Without a count there is no total and no page numbers to show.
    await expect(within(unknown).getByText("Page 3")).toBeVisible()
    await expect(within(unknown).queryByText(/ of /)).toBeNull()
    await expect(
      within(unknown).queryByRole("button", { name: "Page 3" })
    ).toBeNull()
    const next = within(unknown).getByRole("button", { name: "Next" })
    await expect(next).not.toHaveAttribute("aria-disabled")
    await userEvent.click(next)
    await expect(within(unknown).getByText("Page 4")).toBeVisible()
    await userEvent.click(
      within(unknown).getByRole("button", { name: "Previous" })
    )
    await expect(within(unknown).getByText("Page 3")).toBeVisible()
  }),
}

function archiveItem(id: string, onArchive: (id: string) => void) {
  return (
    <ContextMenuItem onClick={() => onArchive(id)}>
      Archive {id}
    </ContextMenuItem>
  )
}

export const ToolbarRowActions: Story = {
  render: function Example() {
    const [search, setSearch] = useState("")
    const [opened, setOpened] = useState<string | null>(null)
    const [archived, setArchived] = useState<string | null>(null)
    const needle = search.trim().toLowerCase()
    const filtered = needle
      ? invoices.filter((invoice) =>
          invoice.customer.toLowerCase().includes(needle)
        )
      : invoices
    return (
      <div className="grid gap-3">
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
          rowContextMenu={(row) => archiveItem(row.original.id, setArchived)}
          rowClassName={(row) =>
            row.original.status === "overdue" ? "bg-destructive/5" : undefined
          }
          rowMenuLabel="Invoice actions"
        />
        <output className="text-sm text-muted-foreground">
          {opened ? `Opened ${opened}` : "Nothing opened"}
          {archived ? ` · Archived ${archived}` : ""}
        </output>
        {/* The control for the colour rowClassName gives. */}
        <div data-testid="overdue" className="bg-destructive/5">
          Overdue
        </div>
        {/* The control for the row menu's user-select. */}
        <InvoiceTable
          label="Plain"
          data={invoices.slice(0, 1)}
          pagination={null}
        />
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const output = canvas.getByRole("status")
    const row = within(table).getByRole("row", { name: /INV-003/ })
    await expect(row).toHaveAttribute("data-clickable")
    await expect(row).toHaveAttribute("data-slot", "table-row")
    await expect(getComputedStyle(row).cursor).toBe("pointer")
    const overdue = getComputedStyle(canvas.getByTestId("overdue"))
    await expect(getComputedStyle(row).backgroundColor).toBe(
      overdue.backgroundColor
    )
    await expect(
      getComputedStyle(within(table).getByRole("row", { name: /INV-001/ }))
        .backgroundColor
    ).not.toBe(overdue.backgroundColor)
    await userEvent.click(within(row).getByText("INV-003"))
    await expect(output).toHaveTextContent("Opened INV-003")
    // Another row: its right click opens the menu, not the row.
    const other = within(table).getByRole("row", { name: /INV-002/ })
    // Upstream's ContextMenuTrigger makes the row's text unselectable.
    await expect(getComputedStyle(other).userSelect).toBe("none")
    const plain = bodyRows(canvas.getByRole("table", { name: "Plain" }))[0]!
    await expect(getComputedStyle(plain).userSelect).not.toBe("none")
    const cell = within(other).getByText("INV-002")
    const { left, top } = cell.getBoundingClientRect()
    await userEvent.pointer({
      keys: "[MouseRight]",
      target: cell,
      coords: { clientX: left + 10, clientY: top + 10 },
    })
    const menu = await screen.findByRole("menu", { name: "Invoice actions" })
    await waitFor(() => expect(menu).toBeVisible())
    await waitFor(() =>
      expect(menu).toContainElement(document.activeElement as HTMLElement)
    )
    // The menu is portalled: the table body still holds only rows.
    const body = table.querySelector("tbody")!
    await expect(
      [...body.children].every((child) => child.tagName === "TR")
    ).toBe(true)
    await userEvent.click(
      within(menu).getByRole("menuitem", { name: "Archive INV-002" })
    )
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
    await expect(output).toHaveTextContent("Opened INV-003 · Archived INV-002")
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Search customers" }),
      "สยาม"
    )
    const rows = bodyRows(table)
    await expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) await expect(r).toHaveTextContent("สยามพัฒนา")
    await expect(canvas.getByText(/of 4$/)).toBeVisible()
  }),
}

const rowOpened = fn()

export const RowClickWithControls: Story = {
  beforeEach: () => rowOpened.mockClear(),
  render: function Example() {
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
    const table = useTable({
      features,
      columns: selectColumns,
      data: invoices.slice(0, 3),
      getRowId: (row) => row.id,
      state: { rowSelection },
      onRowSelectionChange: setRowSelection,
    })
    return (
      <div className="grid gap-6">
        <DataTable
          table={table}
          label="Invoices"
          pagination={null}
          onRowClick={(row, event) => rowOpened(row.original.id, event.type)}
        />
        {/* The control: without onRowClick a row is not focusable. */}
        <InvoiceTable
          label="Plain"
          data={invoices.slice(0, 1)}
          pagination={null}
        />
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const row = within(table).getByRole("row", { name: /INV-002/ })
    // A control inside the row does its own thing, not the row's.
    await userEvent.click(
      within(row).getByRole("checkbox", { name: "Select INV-002" })
    )
    await expect(row).toHaveAttribute("data-state", "selected")
    await expect(rowOpened).not.toHaveBeenCalled()

    // The row can be reached and opened without a pointer.
    await expect(row).toHaveAttribute("tabindex", "0")
    const plain = bodyRows(canvas.getByRole("table", { name: "Plain" }))[0]!
    await expect(plain).not.toHaveAttribute("tabindex")
    await expect(plain).not.toHaveAttribute("data-clickable")
    row.focus()
    await expect(row).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(rowOpened.mock.calls).toEqual([["INV-002", "click"]])
    await userEvent.tab()
    await expect(
      within(row).getByRole("checkbox", { name: "Select INV-002" })
    ).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(rowOpened).toHaveBeenCalledOnce()
    await userEvent.click(within(row).getByText("INV-002"))
    await expect(rowOpened).toHaveBeenCalledTimes(2)
  }),
}

const submitted = fn()

export const InsideForm: Story = {
  beforeEach: () => submitted.mockClear(),
  render: () => (
    <form
      aria-label="Invoices form"
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        submitted()
      }}
    >
      <InvoiceTable tableColumns={selectColumns} />
      <Button type="submit" className="justify-self-start">
        Save
      </Button>
    </form>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const form = canvas.getByRole("form", { name: "Invoices form" })
    const table = canvas.getByRole("table", { name: "Invoices" })
    await userEvent.click(within(table).getByRole("button", { name: "Amount" }))
    await expect(
      within(table).getByRole("columnheader", { name: /Amount/ })
    ).toHaveAttribute("aria-sort", "ascending")
    await userEvent.click(
      within(table).getByRole("checkbox", { name: "Select all" })
    )
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    await expect(canvas.getByText("6–10 of 23")).toBeVisible()
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Rows per page" }),
      "20"
    )
    await expect(bodyRows(table)).toHaveLength(20)
    await expect(submitted).not.toHaveBeenCalled()
    await expect([...new FormData(form as HTMLFormElement).keys()]).toEqual([])
    // The control: the form's own submit button does submit.
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    await expect(submitted).toHaveBeenCalledOnce()
  }),
}

export const RightToLeft: Story = {
  render: function Example() {
    const table = useTable({
      features,
      columns: narrowColumns,
      data: invoices.slice(0, 3),
    })
    return (
      <div dir="rtl" className="w-[44rem]">
        <DataTable
          table={table}
          label="Invoices"
          pagination={null}
          tableClassName="min-w-[64rem]"
        />
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const scroll = table.parentElement!
    const pinned = within(table).getByRole("columnheader", { name: /Invoice/ })
    // The start column is pinned on the right.
    await expect(Math.abs(box(pinned).right - box(scroll).right)).toBeLessThan(
      1
    )
    scroll.scrollLeft = -150
    await waitFor(() => expect(scroll.scrollLeft).toBeLessThan(0))
    await expect(Math.abs(box(pinned).right - box(scroll).right)).toBeLessThan(
      1
    )
    const sort = within(pinned).getByRole("button", { name: "Invoice" })
    await expect(getComputedStyle(sort).textAlign).toBe("start")
    await expect(box(sort).right).toBeLessThanOrEqual(box(pinned).right)
    // The end column is pinned on the left, scrolled or not.
    const actions = within(table).getByRole("columnheader", { name: "Actions" })
    await expect(Math.abs(box(actions).left - box(scroll).left)).toBeLessThan(1)
    scroll.scrollLeft = 0
    await waitFor(() => expect(scroll.scrollLeft).toBe(0))
    await expect(Math.abs(box(actions).left - box(scroll).left)).toBeLessThan(1)
  }),
}

// Runs in every style: the frame has Item's outline corner and border.
export const DataTableFrameFollowsStyle: Story = {
  render: () => (
    <div className="grid w-[40rem] gap-4">
      <InvoiceTable pageSize={3} pagination={null} />
      <Item variant="outline">
        <ItemContent>
          <ItemTitle>Item</ItemTitle>
        </ItemContent>
      </Item>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const frame = getComputedStyle(
      canvasElement.querySelector("[data-slot=data-table-frame]")!
    )
    const item = getComputedStyle(
      canvasElement.querySelector("[data-slot=item]")!
    )
    await expect(frame.borderTopLeftRadius).toBe(item.borderTopLeftRadius)
    await expect(frame.borderBottomRightRadius).toBe(
      item.borderBottomRightRadius
    )
    await expect(frame.borderTopWidth).toBe("1px")
    await expect(frame.borderTopColor).toBe(item.borderTopColor)
    await expect(frame.overflow).toBe("hidden")
  },
}

// The sortable headers are inner ones: the frame's rounded corners clip the
// outer corners of the first and the last header cell.
const sortColumns = helper.columns([
  helper.accessor("status", { header: "Status", enableSorting: false }),
  helper.accessor("id", { header: "Invoice", meta: { pinned: "start" } }),
  helper.accessor("customer", { header: "Customer" }),
  helper.accessor("amount", { header: "Amount", enableSorting: false }),
])

// Runs in every style: the sort button reads as the header text it replaces
// and its click target is the whole header cell, at both spacings.
export const DataTableSortFollowsHead: Story = {
  render: () => (
    <div className="grid w-[48rem] gap-6">
      {(["default", "sm"] as const).map((spacing) => (
        <InvoiceTable
          key={spacing}
          label={`Spacing ${spacing}`}
          spacing={spacing}
          pageSize={2}
          pagination={null}
          tableColumns={sortColumns}
        />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const spacing of ["default", "sm"]) {
      const table = canvas.getByRole("table", { name: `Spacing ${spacing}` })
      const plain = getComputedStyle(
        within(table).getByRole("columnheader", { name: "Status" })
      )
      for (const name of ["Invoice", "Customer"]) {
        const head = within(table).getByRole("columnheader", {
          name: new RegExp(name),
        })
        const sort = within(head).getByRole("button", { name })
        const style = getComputedStyle(sort)
        await expect(style.fontSize).toBe(plain.fontSize)
        await expect(style.fontWeight).toBe(plain.fontWeight)
        await expect(style.textTransform).toBe(plain.textTransform)
        await expect(style.letterSpacing).toBe(plain.letterSpacing)
        const { left, right, top, bottom } = box(head)
        for (const [x, y] of [
          [left + 2, top + 2],
          [right - 2, top + 2],
          [left + 2, bottom - 2],
          [right - 2, bottom - 2],
        ] as const) {
          await expect(sort).toContainElement(
            document.elementFromPoint(x, y) as HTMLElement
          )
        }
      }
    }
    const table = canvas.getByRole("table", { name: "Spacing default" })
    const [first, second] = within(table).getAllByRole("button") as [
      HTMLElement,
      HTMLElement,
    ]
    const ring = (element: HTMLElement) =>
      getComputedStyle(element, "::before").boxShadow
    const resting = ring(first)
    await userEvent.tab()
    await expect(first).toHaveFocus()
    await waitFor(() => expect(ring(first)).not.toBe(resting))
    // The control: the button without focus keeps the resting look.
    await expect(ring(second)).toBe(resting)
  },
}

const ownColumns = helper.columns([
  helper.accessor("id", {
    header: "Invoice",
    meta: {
      pinned: "start",
      headerClassName: "z-20 @max-2xl/data-table:sticky",
      cellClassName: "bg-amber-100 text-black",
    },
  }),
  helper.accessor("customer", { header: "Customer" }),
])

const plainColumns = helper.columns([
  helper.accessor("id", { header: "Invoice", meta: { pinned: "start" } }),
  helper.accessor("customer", { header: "Customer" }),
])

// Runs in every style: a caller's classes win over ours on the root, the
// table, the header and the cells, a pinned cell's background included in a
// selected row. Each case has a sibling without the class.
export const DataTableClassNameWins: Story = {
  render: () => (
    <div className="grid w-[48rem] gap-6">
      <InvoiceTable
        label="plain"
        data={invoices.slice(0, 2)}
        selected={{ "INV-002": true }}
        pagination={null}
        tableColumns={plainColumns}
      />
      <InvoiceTable
        label="own"
        data={invoices.slice(0, 2)}
        selected={{ "INV-002": true }}
        pagination={null}
        className="gap-8"
        tableClassName="min-w-[50rem]"
        toolbar={<span>Toolbar</span>}
        tableColumns={ownColumns}
        rowClassName={() => "bg-amber-100 text-black"}
      />
      <span data-testid="amber" className="bg-amber-100">
        Amber
      </span>
      {/* Narrow: the start column is released, unless a class of the same
          variant keeps it. */}
      <div className="grid w-72 gap-6">
        <InvoiceTable
          label="plain narrow"
          data={invoices.slice(0, 1)}
          pagination={null}
          tableColumns={plainColumns}
        />
        <InvoiceTable
          label="own narrow"
          data={invoices.slice(0, 1)}
          pagination={null}
          tableColumns={ownColumns}
        />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const parts = (name: string) => {
      const table = canvas.getByRole("table", { name })
      const [first, second] = bodyRows(table) as [
        HTMLTableRowElement,
        HTMLTableRowElement | undefined,
      ]
      return {
        root: getComputedStyle(table.closest("[data-slot=data-table]")!),
        table: getComputedStyle(table),
        head: getComputedStyle(
          within(table).getByRole("columnheader", { name: /Invoice/ })
        ),
        cell: getComputedStyle(first.cells[0]!),
        selected: second && getComputedStyle(second.cells[0]!),
        row: getComputedStyle(first),
        selectedRow: second && getComputedStyle(second),
      }
    }
    const plain = parts("plain")
    const own = parts("own")
    const amber = getComputedStyle(canvas.getByTestId("amber")).backgroundColor
    await expect(plain.root.rowGap).toBe("16px")
    await expect(own.root.rowGap).toBe("32px")
    await expect(plain.table.minWidth).toBe("max-content")
    await expect(own.table.minWidth).toBe("800px")
    await expect(plain.head.zIndex).toBe("10")
    await expect(own.head.zIndex).toBe("20")
    await expect(own.cell.backgroundColor).toBe(amber)
    await expect(plain.cell.backgroundColor).not.toBe(amber)
    // A selected row's pinned cell takes the row's colour, unless yours wins.
    await expect(own.selected?.backgroundColor).toBe(amber)
    await expect(plain.selected?.backgroundColor).not.toBe(
      plain.cell.backgroundColor
    )
    // rowClassName colours a row that is not selected; a selected row keeps
    // TableRow's selected colour.
    await expect(own.row.backgroundColor).toBe(amber)
    await expect(plain.row.backgroundColor).not.toBe(amber)
    await expect(own.selectedRow?.backgroundColor).toBe(
      plain.selectedRow?.backgroundColor
    )
    await expect(own.selectedRow?.backgroundColor).not.toBe(amber)
    await expect(parts("plain narrow").head.position).toBe("relative")
    await expect(parts("own narrow").head.position).toBe("sticky")
  },
}

function MatrixTable({
  name,
  ...props
}: React.ComponentProps<typeof InvoiceTable> & { name: string }) {
  return <InvoiceTable label={name} {...props} />
}

function PaginationCase(props: {
  name: string
  custom?: boolean
  showTotal?: boolean
  showPageSize?: boolean
  appearance?: "simple" | "numbered"
}) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 1,
    pageSize: 4,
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
      label={props.name}
      spacing="sm"
      pagination={
        <DataTablePagination
          table={table}
          showTotal={props.showTotal}
          showPageSize={props.showPageSize}
          appearance={props.appearance}
          {...(props.custom
            ? {
                className: "justify-end",
                pageSizes: [4, 8],
                navigationLabel: `${props.name} pages`,
                pageSizeLabel: "แถวต่อหน้า",
                previousLabel: "ก่อนหน้า",
                nextLabel: "ถัดไป",
                formatTotal: ({ from, to, total }) =>
                  `${from} ถึง ${to} จาก ${total}`,
                formatPage: (page, count) => `หน้า ${page} จาก ${count}`,
                moreLabel: "หน้าอื่น",
                formatPageLabel: (page) => `หน้า ${page}`,
              }
            : { navigationLabel: `${props.name} pages` })}
        />
      }
    />
  )
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-[48rem] gap-8">
      {(["default", "sm"] as const).map((spacing) => (
        <div key={spacing} className="grid gap-8">
          <MatrixTable
            name={`Rows ${spacing}`}
            spacing={spacing}
            tableColumns={selectColumns}
            selected={{ "INV-002": true }}
            // One default navigation: two would share its name.
            pagination={spacing === "default" ? undefined : null}
            toolbar={
              <Input aria-label={`Search ${spacing}`} defaultValue="North" />
            }
          />
          <MatrixTable
            name={`Loading ${spacing}`}
            spacing={spacing}
            isLoading
            pagination={null}
          />
          <MatrixTable
            name={`Loading labelled ${spacing}`}
            spacing={spacing}
            isLoading
            loadingLabel="กำลังโหลด"
            pageSize={2}
            pagination={null}
          />
          <MatrixTable
            name={`Empty ${spacing}`}
            spacing={spacing}
            data={empty}
            pagination={null}
          />
          <MatrixTable
            name={`Empty described ${spacing}`}
            spacing={spacing}
            data={empty}
            emptyLabel="ไม่พบใบแจ้งหนี้"
            emptyDescription="ลองเปลี่ยนคำค้นหา"
            pagination={null}
          />
          <MatrixTable
            name={`Empty custom ${spacing}`}
            spacing={spacing}
            data={empty}
            empty={<p className="text-center">Nothing yet</p>}
            pagination={<p>Custom footer</p>}
          />
        </div>
      ))}
      {/* Both pinned sides, scrolled sideways, a selected row included. */}
      <MatrixTable
        name="Pinned"
        tableColumns={narrowColumns}
        tableClassName="min-w-[64rem]"
        selected={{ "INV-002": true }}
        pageSize={3}
        pagination={null}
      />
      <PaginationCase name="Pagination default" />
      <PaginationCase name="Pagination custom" custom />
      <PaginationCase
        name="Pagination page count"
        showTotal={false}
        showPageSize={false}
      />
      <PaginationCase name="Pagination numbered" appearance="numbered" />
      <PaginationCase
        name="Pagination numbered custom"
        appearance="numbered"
        custom
      />
      {/* Clickable rows with a menu, one coloured by rowClassName. */}
      <MatrixTable
        name="Clickable"
        pageSize={3}
        pagination={null}
        onRowClick={() => {}}
        rowContextMenu={(row) => (
          <ContextMenuItem>Archive {row.original.id}</ContextMenuItem>
        )}
        rowMenuLabel="Invoice actions"
        rowClassName={(row) =>
          row.original.status === "overdue" ? "bg-destructive/5" : undefined
        }
      />
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
