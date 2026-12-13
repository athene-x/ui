import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { useState } from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import { Checkbox } from "@athene-x/ui/components/checkbox"
import { Input } from "@athene-x/ui/components/input"
import { ScrollArea } from "@athene-x/ui/components/scroll-area"
import { Skeleton } from "@athene-x/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@athene-x/ui/components/table"

import {
  expectSameSnapshot,
  inDark,
  parkPointer,
  referencePlay,
  releasePointer,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Table",
  component: Table,
} satisfies Meta<typeof Table>

export default meta
type Story = StoryObj<typeof meta>

const openInvoice = fn()

export const Invoices: Story = {
  beforeEach: () => openInvoice.mockClear(),
  render: (args) => (
    <Table {...args}>
      <TableCaption>Open invoices</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead scope="col" className="text-end">
            Amount
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableHead scope="row">
            <Button size="sm" variant="outline" onClick={openInvoice}>
              INV-001
            </Button>
          </TableHead>
          <TableCell className="text-end tabular-nums">฿120.00</TableCell>
        </TableRow>
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableHead scope="row">Total</TableHead>
          <TableCell className="text-end tabular-nums">฿120.00</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(
      canvas.getByRole("table", { name: "Open invoices" })
    ).toBeVisible()
    // No scope unless the caller passes one, as upstream.
    await expect(
      canvas.getByRole("columnheader", { name: "Invoice" })
    ).not.toHaveAttribute("scope")
    await expect(
      canvas.getByRole("columnheader", { name: "Amount" })
    ).toHaveAttribute("scope", "col")
    await expect(
      canvas.getByRole("rowheader", { name: "Total" })
    ).toHaveAttribute("scope", "row")
    const amount = canvas.getAllByRole("cell", { name: "฿120.00" })[0]!
    await expect(getComputedStyle(amount).paddingTop).toBe("8px")
    await expect(getComputedStyle(amount).textAlign).toBe("end")
    await userEvent.tab()
    const invoice = canvas.getByRole("button", { name: "INV-001" })
    await expect(invoice).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(openInvoice).toHaveBeenCalledOnce()
  }),
}

export const Empty: Story = {
  render: () => (
    <Table aria-label="Customers">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Company</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={2}>No customers found</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const message = canvas.getByRole("cell", { name: "No customers found" })
    await expect(message).toHaveAttribute("colspan", "2")
    await expect(message.getBoundingClientRect().width).toBe(
      canvas.getByRole("table").getBoundingClientRect().width
    )
  }),
}

const customers = [
  { name: "Acme Corp", plan: "Enterprise", seats: 1200, status: "Active" },
  { name: "Globex", plan: "Team", seats: 48, status: "Trial" },
  { name: "Initech", plan: "Starter", seats: 5, status: "Suspended" },
  { name: "Umbrella", plan: "Team", seats: 310, status: "Active" },
] as const

export const Striped: Story = {
  render: () => (
    <Table aria-label="Customers" appearance="striped">
      <TableHeader>
        <TableRow>
          <TableHead>Customer</TableHead>
          <TableHead>Plan</TableHead>
          <TableHead className="text-end">Seats</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => (
          <TableRow key={customer.name}>
            <TableCell>{customer.name}</TableCell>
            <TableCell>{customer.plan}</TableCell>
            <TableCell className="text-end tabular-nums">
              {customer.seats.toLocaleString("en")}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Customers" })
    await expect(table).toHaveAttribute("data-appearance", "striped")
    const rows = within(table.querySelector("tbody")!).getAllByRole("row")
    await expect(rows).toHaveLength(4)
    const [odd, even] = rows.map((row) => getComputedStyle(row).backgroundColor)
    await expect(odd).toBe("rgba(0, 0, 0, 0)")
    await expect(even).not.toBe(odd)
    await expect(getComputedStyle(rows[2]!).backgroundColor).toBe(odd)
    await expect(getComputedStyle(rows[3]!).backgroundColor).toBe(even)
    const seats = canvas.getByRole("cell", { name: "1,200" })
    await expect(getComputedStyle(seats).textAlign).toBe("end")
    await expect(getComputedStyle(seats).fontVariantNumeric).toBe(
      "tabular-nums"
    )
  }),
}

export const Compact: Story = {
  render: () => (
    <div className="flex flex-wrap gap-6">
      {(["default", "sm"] as const).map((spacing) => (
        <Table
          key={spacing}
          aria-label={`${spacing} density`}
          spacing={spacing === "sm" ? "sm" : undefined}
        >
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Plan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.slice(0, 2).map((customer) => (
              <TableRow key={customer.name}>
                <TableCell>{customer.name}</TableCell>
                <TableCell>{customer.plan}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const regular = canvas.getByRole("table", { name: "default density" })
    const compact = canvas.getByRole("table", { name: "sm density" })
    await expect(compact).toHaveAttribute("data-spacing", "sm")
    await expect(regular).not.toHaveAttribute("data-spacing")
    await expect(
      compact.querySelector("tbody tr")!.getBoundingClientRect().height
    ).toBeLessThan(
      regular.querySelector("tbody tr")!.getBoundingClientRect().height
    )
  }),
}

// Inside a horizontal ScrollArea the area's viewport scrolls: its content
// grows to the table's width, so Table's own container has nothing to scroll.
export const HorizontalOverflow: Story = {
  render: () => (
    <ScrollArea
      regionLabel="Shipments"
      orientation="horizontal"
      className="w-64 rounded-md border border-border"
    >
      <Table className="min-w-[32rem]">
        <TableHeader>
          <TableRow>
            <TableHead>Tracking</TableHead>
            <TableHead>Origin</TableHead>
            <TableHead>Destination</TableHead>
            <TableHead className="text-end">Weight</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="tabular-nums">TH-2048-9931</TableCell>
            <TableCell>Bangkok</TableCell>
            <TableCell>Chiang Mai</TableCell>
            <TableCell className="text-end tabular-nums">12.5 kg</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </ScrollArea>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const scroller = canvas.getByRole("region", { name: "Shipments" })
    const table = canvas.getByRole("table")
    await expect(scroller.getBoundingClientRect().width).toBe(254)
    await expect(table.getBoundingClientRect().width).toBe(512)
    await expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth)
    await expect(document.documentElement.scrollWidth).toBe(
      document.documentElement.clientWidth
    )
    const weight = canvas.getByRole("cell", { name: "12.5 kg" })
    await expect(weight.getBoundingClientRect().right).toBeGreaterThan(
      scroller.getBoundingClientRect().right
    )
    scroller.scrollLeft = scroller.scrollWidth
    await expect(weight.getBoundingClientRect().right).toBeLessThanOrEqual(
      scroller.getBoundingClientRect().right
    )
  }),
}

export const SelectableRows: Story = {
  beforeEach: () => releasePointer,
  render: function SelectableExample() {
    const [selected, setSelected] = useState<ReadonlySet<string>>(
      () => new Set(["Globex"])
    )
    const toggle = (name: string, checked: boolean) =>
      setSelected((current) => {
        const next = new Set(current)
        if (checked) next.add(name)
        else next.delete(name)
        return next
      })
    const all = selected.size === customers.length
    return (
      <Table aria-label="Select customers">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                aria-label="Select all customers"
                checked={all}
                indeterminate={selected.size > 0 && !all}
                onCheckedChange={(checked) =>
                  setSelected(
                    checked ? new Set(customers.map((c) => c.name)) : new Set()
                  )
                }
              />
            </TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>
              <span>Status</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => (
            <TableRow
              key={customer.name}
              data-state={selected.has(customer.name) ? "selected" : undefined}
              aria-selected={selected.has(customer.name)}
            >
              <TableCell>
                <Checkbox
                  aria-label={`Select ${customer.name}`}
                  checked={selected.has(customer.name)}
                  onCheckedChange={(checked) => toggle(customer.name, checked)}
                />
              </TableCell>
              {/* A cell, not a row header: sera's muted head text on a
                  selected row is 4.34:1, upstream's own colours. */}
              <TableCell>{customer.name}</TableCell>
              <TableCell>
                {/* Suspended is secondary: upstream's destructive badge is
                    4:1, under axe's 4.5:1. */}
                <Badge
                  variant={
                    customer.status === "Active"
                      ? "success"
                      : customer.status === "Trial"
                        ? "brand"
                        : "secondary"
                  }
                >
                  {customer.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const acme = canvas.getByRole("row", { name: /Acme Corp/ })
    const globex = canvas.getByRole("row", { name: /Globex/ })
    const background = (row: HTMLElement) =>
      getComputedStyle(row).backgroundColor
    // The row last clicked is under the pointer, which paints it with the
    // hover colour: rest the pointer on the header before reading colours.
    const rest = () => parkPointer(canvas.getByText("Status"))
    const all = canvas.getByRole("checkbox", { name: "Select all customers" })
    const plain = background(acme)
    await expect(plain).toBe("rgba(0, 0, 0, 0)")
    await expect(globex).toHaveAttribute("data-state", "selected")
    await expect(background(globex)).not.toBe(plain)
    await expect(all).toBePartiallyChecked()

    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select Acme Corp" })
    )
    await rest()
    await expect(acme).toHaveAttribute("data-state", "selected")
    await waitFor(() => expect(background(acme)).toBe(background(globex)))

    await userEvent.click(all)
    await expect(canvas.getAllByRole("row", { selected: true })).toHaveLength(4)
    await userEvent.click(all)
    await rest()
    await expect(canvas.queryAllByRole("row", { selected: true })).toHaveLength(
      0
    )
    await waitFor(() => expect(background(globex)).toBe(plain))

    const badge = within(acme).getByText("Active")
    await expect(badge).toHaveAttribute("data-variant", "success")
    const cell = badge.closest("td")!
    const cellBox = cell.getBoundingClientRect()
    const badgeBox = badge.getBoundingClientRect()
    await expect(
      Math.abs(
        badgeBox.top + badgeBox.height / 2 - (cellBox.top + cellBox.height / 2)
      )
    ).toBeLessThan(2)
  }),
}

export const Loading: Story = {
  render: () => (
    <Table aria-busy="true">
      <TableHeader>
        <TableRow>
          <TableHead>Customer</TableHead>
          <TableHead>Plan</TableHead>
          <TableHead className="text-end">Seats</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: 3 }, (_, index) => (
          <TableRow key={index}>
            <TableCell>
              <Skeleton className="h-4 w-28" />
            </TableCell>
            <TableCell>
              <Skeleton className="h-4 w-16" />
            </TableCell>
            <TableCell>
              <Skeleton className="ms-auto h-4 w-10" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableCaption>Loading customers…</TableCaption>
    </Table>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Loading customers…" })
    await expect(table).toHaveAttribute("aria-busy", "true")
    const rows = table.querySelectorAll("tbody tr")
    await expect(rows).toHaveLength(3)
    const heights = [...rows].map((row) => row.getBoundingClientRect().height)
    // Collapsed borders are shared between neighbouring rows, so heights only match within a pixel.
    await expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1.5)
    const caption = table.querySelector("caption")!
    await expect(getComputedStyle(caption).captionSide).toBe("bottom")
    await expect(caption.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      rows[2]!.getBoundingClientRect().bottom
    )
  }),
}

export const Translated: Story = {
  render: () => (
    <Table aria-describedby="invoice-note" spacing="sm">
      <TableCaption id="invoice-note">
        ใบแจ้งหนี้ค้างชำระ ณ วันที่ 30 พฤศจิกายน 2569
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>เลขที่</TableHead>
          <TableHead>ลูกค้า</TableHead>
          <TableHead scope="col" className="text-end">
            ยอดเงิน
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableHead scope="row">INV-0001</TableHead>
          <TableCell>บริษัท ต้นแบบ จำกัด</TableCell>
          <TableCell className="text-end tabular-nums">฿1,250.00</TableCell>
        </TableRow>
        <TableRow>
          <TableHead scope="row">INV-0002</TableHead>
          <TableCell>บริษัท พัฒนาไทย จำกัด</TableCell>
          <TableCell className="text-end tabular-nums">฿980.50</TableCell>
        </TableRow>
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableHead scope="row" colSpan={2}>
            รวมทั้งสิ้น
          </TableHead>
          <TableCell className="text-end tabular-nums">฿2,230.50</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const table = canvas.getByRole("table", {
      name: /ใบแจ้งหนี้ค้างชำระ/,
    })
    await expect(table).toHaveAccessibleDescription(/ใบแจ้งหนี้ค้างชำระ/)
    await expect(
      canvas.getByRole("columnheader", { name: "ยอดเงิน" })
    ).toHaveAttribute("scope", "col")
    const total = canvas.getByRole("rowheader", { name: "รวมทั้งสิ้น" })
    await expect(total).toHaveAttribute("colspan", "2")
    await expect(getComputedStyle(total).fontWeight).toBe("500")
    await expect(getComputedStyle(total.closest("tfoot")!).borderTopWidth).toBe(
      "1px"
    )
    for (const cell of canvas.getAllByRole("cell", { name: /^฿/ })) {
      await expect(getComputedStyle(cell).textAlign).toBe("end")
    }
    const amounts = canvas
      .getAllByRole("cell", { name: /^฿/ })
      .map((cell) => cell.getBoundingClientRect().right)
    await expect(new Set(amounts).size).toBe(1)
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-6">
      {(["plain", "striped"] as const).map((appearance) =>
        (["default", "sm"] as const).map((spacing) => (
          <Table
            key={`${appearance} ${spacing}`}
            appearance={appearance}
            spacing={spacing}
          >
            <TableCaption>
              {appearance}, {spacing}
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead className="text-end">Seats</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer, index) => (
                <TableRow
                  key={customer.name}
                  data-state={index === 3 ? "selected" : undefined}
                >
                  <TableCell>{customer.name}</TableCell>
                  <TableCell className="text-end">{customer.seats}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>Total</TableCell>
                <TableCell className="text-end">1563</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: table Table TableHeader TableBody TableFooter TableRow TableHead TableCell TableCaption
function UpstreamTable({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className="cn-table-container">
      <table
        data-slot="table"
        className={cn("cn-table", className)}
        {...props}
      />
    </div>
  )
}

function UpstreamTableHeader({
  className,
  ...props
}: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("cn-table-header", className)}
      {...props}
    />
  )
}

function UpstreamTableBody({
  className,
  ...props
}: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("cn-table-body", className)}
      {...props}
    />
  )
}

function UpstreamTableFooter({
  className,
  ...props
}: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("cn-table-footer", className)}
      {...props}
    />
  )
}

function UpstreamTableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn("cn-table-row has-aria-expanded:bg-muted/50", className)}
      {...props}
    />
  )
}

function UpstreamTableHead({
  className,
  ...props
}: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn("cn-table-head", className)}
      {...props}
    />
  )
}

function UpstreamTableCell({
  className,
  ...props
}: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn("cn-table-cell", className)}
      {...props}
    />
  )
}

function UpstreamTableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("cn-table-caption", className)}
      {...props}
    />
  )
}
// end upstream-replica

const OURS = {
  Root: Table,
  Header: TableHeader,
  Body: TableBody,
  Footer: TableFooter,
  Head: TableHead,
  Row: TableRow,
  Cell: TableCell,
  Caption: TableCaption,
}

const THEIRS: typeof OURS = {
  Root: UpstreamTable,
  Header: UpstreamTableHeader,
  Body: UpstreamTableBody,
  Footer: UpstreamTableFooter,
  Head: UpstreamTableHead,
  Row: UpstreamTableRow,
  Cell: UpstreamTableCell,
  Caption: UpstreamTableCaption,
}

/**
 * In every style, upstream props only are upstream's table, with the
 * placements its examples use, and so are the parts outside a `Table`.
 */
export const TableMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[OURS, THEIRS].map((parts, index) => {
        const side = index ? "theirs" : "ours"
        return (
          // The transform makes this side the containing block of the
          // checkboxes' fixed hidden inputs, so both sides place them alike.
          <div
            key={side}
            data-testid={side}
            className="grid w-96 transform-gpu gap-4"
          >
            <parts.Root>
              <parts.Caption>Invoices</parts.Caption>
              <parts.Header>
                <parts.Row>
                  <parts.Head className="w-8">
                    <Checkbox aria-label={`Select all, ${side}`} />
                  </parts.Head>
                  <parts.Head>Name</parts.Head>
                  <parts.Head className="text-right">Amount</parts.Head>
                </parts.Row>
              </parts.Header>
              <parts.Body>
                <parts.Row data-state="selected">
                  <parts.Cell>
                    <Checkbox aria-label={`Select one, ${side}`} checked />
                  </parts.Cell>
                  <parts.Cell className="font-medium">Sarah</parts.Cell>
                  <parts.Cell className="text-right">$250</parts.Cell>
                </parts.Row>
                <parts.Row>
                  <parts.Cell />
                  <parts.Cell>
                    <Input
                      aria-label={`Note, ${side}`}
                      defaultValue="Note"
                      className="h-8 w-24"
                    />
                  </parts.Cell>
                  <parts.Cell className="text-right">
                    <Button size="sm" variant="ghost" aria-expanded="true">
                      More
                    </Button>
                  </parts.Cell>
                </parts.Row>
              </parts.Body>
              <parts.Footer>
                <parts.Row>
                  <parts.Cell colSpan={2}>Total</parts.Cell>
                  <parts.Cell className="text-right">$250</parts.Cell>
                </parts.Row>
              </parts.Footer>
            </parts.Root>
            <table className="w-full">
              <parts.Caption>Outside a Table</parts.Caption>
              <parts.Header>
                <parts.Row>
                  <parts.Head>Key</parts.Head>
                </parts.Row>
              </parts.Header>
              <parts.Body>
                {["one", "two"].map((key) => (
                  <parts.Row key={key}>
                    <parts.Cell>{key}</parts.Cell>
                  </parts.Row>
                ))}
              </parts.Body>
              <parts.Footer>
                <parts.Row>
                  <parts.Cell>end</parts.Cell>
                </parts.Row>
              </parts.Footer>
            </table>
          </div>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot^=table]")].map((part) =>
        [...part.attributes].map(({ name, value }) => `${name}=${value}`)
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}

function Sample({
  parts = OURS,
  testid,
  cellClassName,
  headClassName,
  ...props
}: React.ComponentProps<typeof Table> & {
  parts?: typeof OURS
  testid: string
  cellClassName?: string
  headClassName?: string
}) {
  return (
    <parts.Root data-testid={testid} {...props}>
      <parts.Header>
        <parts.Row>
          <parts.Head className={headClassName}>Head</parts.Head>
          <parts.Head>
            <Checkbox aria-label={`Head box, ${testid}`} />
          </parts.Head>
        </parts.Row>
      </parts.Header>
      <parts.Body>
        <parts.Row>
          <parts.Cell className={cellClassName}>Cell</parts.Cell>
          <parts.Cell>
            <Checkbox aria-label={`Cell box, ${testid}`} />
          </parts.Cell>
        </parts.Row>
      </parts.Body>
    </parts.Root>
  )
}

/**
 * In every style, `spacing="sm"` is one step under upstream's cell padding,
 * head padding and head height, no prop is upstream's, a plain table inside
 * a compact one is upstream's too, and the caller's classes win.
 */
export const TableSpacingInEveryStyle: Story = {
  render: () => (
    <div className="grid w-72 gap-2">
      <Sample testid="replica" parts={THEIRS} />
      <Sample testid="bare" />
      <Sample testid="named" appearance="plain" spacing="default" />
      <Sample testid="sm" spacing="sm" />
      <Sample
        testid="caller"
        spacing="sm"
        cellClassName="p-4"
        headClassName="h-20 px-4"
      />
      <Table spacing="sm" aria-label="Outer">
        <TableBody>
          <TableRow>
            <TableCell>
              <Sample testid="nested" />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
  play: async ({ canvas }) => {
    const look = (id: string) => {
      const [head, headBox, cell, cellBox] = [
        ...canvas.getByTestId(id).querySelectorAll<HTMLElement>("th, td"),
      ].map((part) => ({
        style: getComputedStyle(part),
        height: part.getBoundingClientRect().height,
      }))
      return {
        cell: cell!.style.padding,
        head: head!.style.paddingLeft,
        height: Math.round(head!.height),
        // A cell with a checkbox keeps upstream's zero end padding.
        headBoxEnd: headBox!.style.paddingRight,
        cellBoxEnd: cellBox!.style.paddingRight,
      }
    }
    const replica = look("replica")
    // One step under the style's own values (decision D1).
    const step = { "8px": "6px", "12px": "8px" } as Record<string, string>
    await expect(step[replica.cell]).toBeDefined()
    await expect(step[replica.head]).toBeDefined()
    await expect(replica.cellBoxEnd).toBe("0px")
    await expect(look("bare")).toEqual(replica)
    await expect(look("named")).toEqual(replica)
    await expect(look("sm")).toEqual({
      ...replica,
      cell: step[replica.cell],
      head: step[replica.head],
      height: replica.height - 8,
    })
    await expect(look("nested")).toEqual(replica)
    await expect(look("caller")).toMatchObject({
      cell: "16px",
      head: "16px",
      height: replica.height + (80 - (replica.height > 44 ? 48 : 40)),
    })
    await expect(canvas.getByTestId("bare")).not.toHaveAttribute("data-spacing")
    await expect(canvas.getByTestId("named")).toHaveAttribute(
      "data-spacing",
      "default"
    )
    await expect(canvas.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
  },
}

const ROWS = [
  { id: "odd" },
  { id: "even" },
  { id: "odd-caller", className: "bg-primary text-primary-foreground" },
  { id: "even-selected", selected: true },
  { id: "odd-selected", selected: true },
  { id: "even-caller", className: "bg-primary text-primary-foreground" },
]

/**
 * In every style, `striped` tints the even body rows, and a row's selected
 * colour, hover colour and the caller's background each win over the tint.
 */
export const TableStripesInEveryStyle: Story = {
  beforeEach: () => releasePointer,
  render: () => (
    <div className="grid w-64 gap-2">
      {([undefined, "plain", "striped"] as const).map((appearance) => (
        <Table
          key={appearance ?? "bare"}
          data-testid={appearance ?? "bare"}
          appearance={appearance}
        >
          <TableBody>
            {ROWS.map((row) => (
              <TableRow
                key={row.id}
                data-testid={row.id}
                data-state={row.selected ? "selected" : undefined}
                className={row.className}
              >
                <TableCell>{row.id}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ))}
      <div data-testid="tint" className="bg-muted/30">
        tint
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const row = (table: string, id: string) =>
      within(canvas.getByTestId(table)).getByTestId(id)
    const background = (element: Element) =>
      getComputedStyle(element).backgroundColor
    for (const id of ["bare", "plain"]) {
      await expect(canvas.getByTestId(id)).not.toHaveAttribute(
        "data-appearance"
      )
    }
    await expect(canvas.getByTestId("striped")).toHaveAttribute(
      "data-appearance",
      "striped"
    )
    const tint = background(canvas.getByTestId("tint"))
    const none = "rgba(0, 0, 0, 0)"
    await expect(tint).not.toBe(none)
    await expect(background(row("bare", "even"))).toBe(none)
    await expect(background(row("plain", "even"))).toBe(none)
    await expect(background(row("striped", "even"))).toBe(tint)
    await expect(background(row("striped", "odd"))).toBe(none)
    // Selected and the caller's colour are the same on a tinted row.
    const selected = background(row("striped", "odd-selected"))
    await expect(selected).not.toBe(tint)
    await expect(background(row("striped", "even-selected"))).toBe(selected)
    const caller = background(row("striped", "odd-caller"))
    await expect(caller).not.toBe(tint)
    await expect(background(row("striped", "even-caller"))).toBe(caller)
    // So is hover, read after the row's colour transition.
    if (await parkPointer(row("striped", "odd"))) {
      let hovered = none
      await waitFor(async () => {
        await expect(row("striped", "odd").getAnimations()).toHaveLength(0)
        hovered = background(row("striped", "odd"))
        await expect(hovered).not.toBe(none)
      })
      await expect(hovered).not.toBe(tint)
      await parkPointer(row("striped", "even"))
      await waitFor(() =>
        expect(background(row("striped", "even"))).toBe(hovered)
      )
      await releasePointer()
      await waitFor(() => expect(background(row("striped", "even"))).toBe(tint))
    }
  },
}
