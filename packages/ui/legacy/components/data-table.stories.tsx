import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  tableFeatures,
  useTable,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table"
import { useState } from "react"
import type * as React from "react"
import {
  expect,
  fn,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from "storybook/test"

import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import { Checkbox } from "@athene-x/ui/components/checkbox"
import {
  DataTable,
  DataTablePagination,
  dataTableFeatures,
  pageRange,
} from "@athene-x/ui/components/data-table"
import { DropdownMenuItem } from "@athene-x/ui/components/dropdown-menu"
import { Input } from "@athene-x/ui/components/input"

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

const meta = {
  title: "Components/DataTable",
  component: DataTable<typeof features, Invoice>,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof DataTable<typeof features, Invoice>>
export default meta
// Stories render their own table, so args are optional.
type Story = StoryObj<
  Partial<React.ComponentProps<typeof DataTable<typeof features, Invoice>>>
>

type Invoice = {
  id: string
  customer: string
  amount: number
  status: "paid" | "due" | "overdue"
}

const invoices: Invoice[] = Array.from({ length: 23 }, (_, index) => ({
  id: `INV-${String(index + 1).padStart(3, "0")}`,
  customer: [
    "Northpeak",
    "Bluefern",
    "Lumenworks",
    "Harborline",
    "บริษัท สยามพัฒนา จำกัด",
  ][index % 5]!,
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
  helper.accessor("status", {
    header: "Status",
    enableSorting: false,
    cell: ({ getValue }) => {
      const status = getValue()
      return (
        <Badge
          size="sm"
          variant={
            status === "paid"
              ? "success"
              : status === "overdue"
                ? "destructive"
                : "neutral"
          }
        >
          {status}
        </Badge>
      )
    },
  }),
])

const empty: Invoice[] = []

function InvoiceTable({
  data = invoices,
  pageSize = 5,
  ...props
}: Partial<React.ComponentProps<typeof DataTable<typeof features, Invoice>>> & {
  data?: Invoice[]
  pageSize?: number
}) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  })
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (row) => row.id,
    // Numbers would otherwise sort descending first.
    sortDescFirst: false,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  })
  return <DataTable {...props} table={table} label="Invoices" />
}

export const SortingAndPaging: Story = {
  render: () => <InvoiceTable />,
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const rows = () => within(table).getAllByRole("row").slice(1)
    await expect(rows()).toHaveLength(5)
    await expect(rows()[0]).toHaveTextContent("INV-001")
    const amountHeader = within(table).getByRole("columnheader", {
      name: /Amount/,
    })
    await expect(amountHeader).toHaveAttribute("aria-sort", "none")
    await expect(getComputedStyle(amountHeader).textAlign).toBe("end")
    const sortAmount = within(amountHeader).getByRole("button", {
      name: "Amount",
    })
    await userEvent.click(sortAmount)
    await expect(amountHeader).toHaveAttribute("aria-sort", "ascending")
    await expect(sortAmount).toHaveAttribute("data-sorted", "asc")
    await expect(rows()[0]).toHaveTextContent("฿100")
    await userEvent.click(sortAmount)
    await expect(amountHeader).toHaveAttribute("aria-sort", "descending")
    await userEvent.click(sortAmount)
    await expect(amountHeader).toHaveAttribute("aria-sort", "none")
    await expect(rows()[0]).toHaveTextContent("INV-001")
    const status = within(table).getByRole("columnheader", { name: "Status" })
    await expect(status).not.toHaveAttribute("aria-sort")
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
  },
}

export const NumberedPagination: Story = {
  render: function Example() {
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
            variant="numbered"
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
  },
  play: async ({ canvas }) => {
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
    await expect(within(nav).getAllByText("หน้าอื่น")).toHaveLength(2)
    await expect(within(nav).queryByRole("combobox")).toBeNull()
    await userEvent.click(within(nav).getByRole("button", { name: "หน้า 12" }))
    await expect(within(nav).getByText("หน้า 12 จาก 12")).toBeVisible()
    await expect(
      within(nav).getByRole("button", { name: "ถัดไป" })
    ).toBeDisabled()
    await userEvent.click(within(nav).getByRole("button", { name: "ก่อนหน้า" }))
    await expect(within(nav).getByText("หน้า 11 จาก 12")).toBeVisible()
  },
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
  play: async ({ canvas }) => {
    const [loading, emptyTable] = canvas.getAllByRole("table", {
      name: "Invoices",
    }) as [HTMLElement, HTMLElement]
    await expect(loading).toHaveAttribute("aria-busy", "true")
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
  },
}

function archiveItem(id: string, onArchive: (id: string) => void) {
  return (
    <DropdownMenuItem onClick={() => onArchive(id)}>
      Archive {id}
    </DropdownMenuItem>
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
              onValueChange={setSearch}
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
      </div>
    )
  },
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const output = canvas.getByRole("status")
    const row = within(table).getByRole("row", { name: /INV-003/ })
    await expect(row).toHaveAttribute("data-clickable")
    await expect(getComputedStyle(row).cursor).toBe("pointer")
    await expect(getComputedStyle(row).backgroundColor).not.toBe(
      getComputedStyle(within(table).getByRole("row", { name: /INV-001/ }))
        .backgroundColor
    )
    await userEvent.click(within(row).getByText("INV-003"))
    await expect(output).toHaveTextContent("Opened INV-003")
    const cell = within(row).getByText("INV-003")
    const { left, top } = cell.getBoundingClientRect()
    await userEvent.pointer({
      keys: "[MouseRight]",
      target: cell,
      coords: { clientX: left + 10, clientY: top + 10 },
    })
    const menu = await screen.findByRole("menu", { name: "Invoice actions" })
    await userEvent.click(
      within(menu).getByRole("menuitem", { name: "Archive INV-003" })
    )
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
    await expect(output).toHaveTextContent("Archived INV-003")
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Search customers" }),
      "สยาม"
    )
    const rows = within(table).getAllByRole("row").slice(1)
    await expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) await expect(r).toHaveTextContent("สยามพัฒนา")
    await expect(canvas.getByText(/of 4$/)).toBeVisible()
  },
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
        size="sm"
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
  play: async ({ canvas }) => {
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
    await expect(previous).toBeDisabled()
    await expect(within(nav).getByText("1-15 / 23")).toBeVisible()
    await userEvent.click(next)
    await expect(within(nav).getByText("16-23 / 23")).toBeVisible()
    await expect(next).toBeDisabled()
    await expect(previous).toBeEnabled()
    await userEvent.selectOptions(select, "50")
    await expect(within(nav).getByText("1-23 / 23")).toBeVisible()
    await expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["10", "20", "50", "100"])
  },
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
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Pagination" })
    await expect(within(nav).getByText("21–23 of 23")).toBeVisible()
    await userEvent.click(
      canvas.getByRole("button", { name: "Delete last page" })
    )
    // The page index still points past the end; the text follows the last page.
    await expect(within(nav).getByText("16–20 of 20")).toBeVisible()
    await expect(
      within(nav).getByRole("button", { name: "Next" })
    ).toBeDisabled()
    await expect(
      within(nav).getByRole("button", { name: "Previous" })
    ).toBeEnabled()
  },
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
        <DataTable table={table} label="Invoices" size="sm" pagination={null} />
        <output className="text-sm text-muted-foreground">
          {Object.keys(rowSelection).length} selected
        </output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const output = canvas.getByRole("status")
    const row = within(table).getByRole("row", { name: /INV-002/ })
    await expect(
      getComputedStyle(within(row).getAllByRole("cell")[1]!).paddingTop
    ).toBe("4px")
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
      within(table)
        .getAllByRole("row")
        .slice(1)
        .every((r) => r.dataset.state === "selected")
    ).toBe(true)
  },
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
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const scroll = table.parentElement!
    await expect(scroll.getBoundingClientRect().width).toBe(288)
    await expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth)
    // The hidden "Actions" header must not widen the page outside the frame.
    await expect(document.documentElement.scrollWidth).toBe(
      document.documentElement.clientWidth
    )
    const row = within(table).getByRole("row", { name: /INV-001/ })
    // One line of text per row: the table scrolls rather than wrapping.
    await expect(row.getBoundingClientRect().height).toBeLessThan(64)
    const pinned = within(table).getByRole("columnheader", { name: /Invoice/ })
    await expect(getComputedStyle(pinned).position).toBe("static")
  },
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
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const scroll = table.parentElement!
    await expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth)
    const pinned = within(table).getByRole("columnheader", { name: /Invoice/ })
    await expect(getComputedStyle(pinned).position).toBe("sticky")
    const before = pinned.getBoundingClientRect().left
    scroll.scrollLeft = 150
    await waitFor(() => expect(scroll.scrollLeft).toBeGreaterThan(0))
    await expect(pinned.getBoundingClientRect().left).toBe(before)
    const row = within(table).getByRole("row", { name: /INV-001/ })
    const pinnedCell = within(row).getAllByRole("cell")[0]!
    await expect(getComputedStyle(pinnedCell).position).toBe("sticky")
    await expect(getComputedStyle(pinnedCell).backgroundColor).toBe(
      getComputedStyle(scroll).backgroundColor
    )
  },
}

export const MissingPaginationFeatureWarns: Story = {
  render: function Example() {
    const table = useTable({
      features: tableFeatures({}),
      columns: [{ accessorKey: "id", header: "Invoice" }],
      data: invoices.slice(0, 2),
    })
    return <DataTable table={table} label="Invoices" />
  },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table", { name: "Invoices" })).toBeVisible()
    await expect(canvas.queryByRole("navigation")).toBeNull()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("rowPaginationFeature")
    )
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <InvoiceTable pageSize={3} toolbar={<Button size="sm">ส่งออก</Button>} />
  ),
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Invoices" })
    const frame = table.parentElement!
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(frame).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    const header = within(table).getByRole("columnheader", { name: /Customer/ })
    const sort = within(header).getByRole("button")
    await userEvent.click(sort)
    await expect(header).toHaveAttribute("aria-sort", "ascending")
    // The button fills the header cell; the header's own border adds up to 1px.
    await expect(
      Math.abs(
        sort.getBoundingClientRect().height -
          header.getBoundingClientRect().height
      )
    ).toBeLessThanOrEqual(1)
    await expect(canvas.getByRole("button", { name: "ส่งออก" })).toBeVisible()
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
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
      <DataTable
        table={table}
        label="Invoices"
        pagination={null}
        onRowClick={(row, event) => rowOpened(row.original.id, event.type)}
      />
    )
  },
  play: async ({ canvas }) => {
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
  },
}
