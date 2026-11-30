import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, within } from "storybook/test"

import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import { Checkbox } from "@athene-x/ui/components/checkbox"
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
          <TableHead className="text-end">Amount</TableHead>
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
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("table", { name: "Open invoices" })
    ).toBeVisible()
    await expect(
      canvas.getByRole("columnheader", { name: "Invoice" })
    ).toHaveAttribute("scope", "col")
    await expect(
      canvas.getByRole("rowheader", { name: "Total" })
    ).toHaveAttribute("scope", "row")
    const amount = canvas.getAllByRole("cell", { name: "฿120.00" })[0]!
    await expect(getComputedStyle(amount).paddingTop).toBe("12px")
    await expect(getComputedStyle(amount).textAlign).toBe("end")
    await userEvent.tab()
    const invoice = canvas.getByRole("button", { name: "INV-001" })
    await expect(invoice).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(openInvoice).toHaveBeenCalledOnce()
  },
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
  play: async ({ canvas }) => {
    const message = canvas.getByRole("cell", { name: "No customers found" })
    await expect(message).toHaveAttribute("colspan", "2")
    await expect(message.getBoundingClientRect().width).toBe(
      canvas.getByRole("table").getBoundingClientRect().width
    )
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-40 bg-background p-2 text-foreground"
        >
          <Table aria-label={theme} variant="striped" size="sm">
            <TableHeader>
              <TableRow>
                <TableHead>ลูกค้า</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>บริษัทต้นแบบกรุงเทพมหานคร</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>บริษัทพัฒนา</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const tables = canvas.getAllByRole("table")
    await expect(
      tables.map(
        (table) =>
          getComputedStyle(table.querySelector("thead")!).borderBottomWidth
      )
    ).toEqual(["2px", "1px", "1px"])
    for (const table of tables) {
      const [first, second] = table.querySelectorAll("tbody tr")
      await expect(getComputedStyle(first!).backgroundColor).not.toBe(
        getComputedStyle(second!).backgroundColor
      )
      await expect(
        getComputedStyle(first!.querySelector("td")!).paddingTop
      ).toBe("4px")
      await expect(table.scrollWidth).toBe(table.clientWidth)
    }
  },
}

const customers = [
  { name: "Acme Corp", plan: "Enterprise", seats: 1200, status: "Active" },
  { name: "Globex", plan: "Team", seats: 48, status: "Trial" },
  { name: "Initech", plan: "Starter", seats: 5, status: "Suspended" },
  { name: "Umbrella", plan: "Team", seats: 310, status: "Active" },
] as const

export const Striped: Story = {
  render: () => (
    <Table aria-label="Customers" variant="striped">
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
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Customers" })
    await expect(table).toHaveAttribute("data-variant", "striped")
    await expect(table).toHaveAttribute("data-size", "default")
    const rows = within(table.querySelector("tbody")!).getAllByRole("row")
    await expect(rows).toHaveLength(4)
    const [odd, even] = rows.map((row) => getComputedStyle(row).backgroundColor)
    await expect(odd).toBe("rgba(0, 0, 0, 0)")
    await expect(even).not.toBe(odd)
    await expect(getComputedStyle(rows[2]!).backgroundColor).toBe(odd)
    await expect(getComputedStyle(rows[3]!).backgroundColor).toBe(even)
    await expect(getComputedStyle(rows[1]!).borderTopWidth).toBe("1px")
    await expect(getComputedStyle(rows[0]!).borderTopWidth).toBe("0px")
    const seats = canvas.getByRole("cell", { name: "1,200" })
    await expect(getComputedStyle(seats).textAlign).toBe("end")
    await expect(getComputedStyle(seats).fontVariantNumeric).toBe(
      "tabular-nums"
    )
  },
}

export const Compact: Story = {
  render: () => (
    <div className="flex flex-wrap gap-6">
      {(["default", "sm"] as const).map((size) => (
        <Table key={size} aria-label={`${size} density`} size={size}>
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
  play: async ({ canvas }) => {
    const regular = canvas.getByRole("table", { name: "default density" })
    const compact = canvas.getByRole("table", { name: "sm density" })
    await expect(compact).toHaveAttribute("data-size", "sm")
    for (const [table, padding] of [
      [regular, "12px"],
      [compact, "4px"],
    ] as const) {
      for (const cell of table.querySelectorAll("th, td")) {
        await expect(getComputedStyle(cell).paddingTop).toBe(padding)
        await expect(getComputedStyle(cell).paddingBottom).toBe(padding)
        await expect(getComputedStyle(cell).paddingLeft).toBe("12px")
        await expect(getComputedStyle(cell).fontSize).toBe("14px")
      }
    }
    await expect(
      compact.querySelector("tbody tr")!.getBoundingClientRect().height
    ).toBeLessThan(
      regular.querySelector("tbody tr")!.getBoundingClientRect().height
    )
  },
}

export const StickyHeader: Story = {
  render: () => (
    <ScrollArea
      label="Audit log"
      className="h-40 w-80 rounded-md border border-border"
    >
      <Table>
        <TableHeader className="sticky top-0">
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Event</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 30 }, (_, index) => (
            <TableRow key={index}>
              <TableCell className="tabular-nums">
                09:{String(index).padStart(2, "0")}
              </TableCell>
              <TableCell>Contact {index + 1} updated</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ScrollArea>
  ),
  play: async ({ canvas }) => {
    const scroller = canvas.getByRole("region", { name: "Audit log" })
    const header = canvas.getByRole("table").querySelector("thead")!
    await expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
    await expect(getComputedStyle(header).position).toBe("sticky")
    scroller.scrollTop = 200
    await expect(header.getBoundingClientRect().top).toBe(
      scroller.getBoundingClientRect().top
    )
    // An opaque header is what keeps scrolled rows from showing through.
    await expect(getComputedStyle(header).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
    const first = canvas.getByRole("cell", { name: "09:00" })
    await expect(first.getBoundingClientRect().bottom).toBeLessThan(
      header.getBoundingClientRect().bottom
    )
    await userEvent.tab()
    await expect(scroller).toHaveFocus()
    await expect(getComputedStyle(scroller).boxShadow).not.toBe("none")
  },
}

export const HorizontalOverflow: Story = {
  render: () => (
    <ScrollArea
      label="Shipments"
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
  play: async ({ canvas }) => {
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
  },
}

export const LongContent: Story = {
  render: () => (
    <Table aria-label="Notes" className="w-56">
      <TableHeader>
        <TableRow>
          <TableHead>Key</TableHead>
          <TableHead>Note</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>URL</TableCell>
          <TableCell>
            https://example.com/customers/0000000000000000000000000000/invoices
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Missing</TableCell>
          <TableCell />
        </TableRow>
      </TableBody>
    </Table>
  ),
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Notes" })
    await expect(table.getBoundingClientRect().width).toBe(224)
    await expect(table.scrollWidth).toBe(table.clientWidth)
    const url = canvas.getByRole("cell", { name: /example\.com/ })
    await expect(getComputedStyle(url).overflowWrap).toBe("anywhere")
    await expect(url.getBoundingClientRect().height).toBeGreaterThan(40)
    await expect(url.getBoundingClientRect().right).toBeLessThanOrEqual(
      table.getBoundingClientRect().right
    )
    const [, empty] = canvas
      .getByRole("row", { name: /Missing/ })
      .querySelectorAll("td")
    await expect(empty!.getBoundingClientRect().height).toBeGreaterThan(0)
    await expect(getComputedStyle(empty!).verticalAlign).toBe("middle")
  },
}

export const SelectableRows: Story = {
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
            <TableHead>Status</TableHead>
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
              <TableHead scope="row" className="font-normal">
                {customer.name}
              </TableHead>
              <TableCell>
                <Badge
                  variant={
                    customer.status === "Active"
                      ? "success"
                      : customer.status === "Trial"
                        ? "brand"
                        : "destructive"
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
  play: async ({ canvas }) => {
    const acme = canvas.getByRole("row", { name: /Acme Corp/ })
    const globex = canvas.getByRole("row", { name: /Globex/ })
    const plain = getComputedStyle(acme).backgroundColor
    await expect(plain).toBe("rgba(0, 0, 0, 0)")
    await expect(globex).toHaveAttribute("data-state", "selected")
    await expect(getComputedStyle(globex).backgroundColor).not.toBe(plain)
    await expect(
      canvas.getByRole("checkbox", { name: "Select all customers" })
    ).toBePartiallyChecked()

    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select Acme Corp" })
    )
    await expect(acme).toHaveAttribute("data-state", "selected")
    await expect(getComputedStyle(acme).backgroundColor).toBe(
      getComputedStyle(globex).backgroundColor
    )

    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select all customers" })
    )
    await expect(canvas.getAllByRole("row", { selected: true })).toHaveLength(4)
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select all customers" })
    )
    await expect(canvas.queryAllByRole("row", { selected: true })).toHaveLength(
      0
    )
    await expect(getComputedStyle(globex).backgroundColor).toBe(plain)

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
  },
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
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table", { name: "Loading customers…" })
    await expect(table).toHaveAttribute("aria-busy", "true")
    const rows = table.querySelectorAll("tbody tr")
    await expect(rows).toHaveLength(3)
    const heights = [...rows].map((row) => row.getBoundingClientRect().height)
    // Collapsed borders are shared between neighbouring rows, so heights only match within a pixel.
    await expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1.5)
    await expect(Math.min(...heights)).toBeGreaterThanOrEqual(40)
    const caption = table.querySelector("caption")!
    await expect(getComputedStyle(caption).captionSide).toBe("bottom")
    await expect(caption.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      rows[2]!.getBoundingClientRect().bottom
    )
  },
}

export const Translated: Story = {
  render: () => (
    <Table aria-describedby="invoice-note" size="sm">
      <TableCaption id="invoice-note">
        ใบแจ้งหนี้ค้างชำระ ณ วันที่ 30 พฤศจิกายน 2569
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>เลขที่ใบแจ้งหนี้</TableHead>
          <TableHead>ลูกค้า</TableHead>
          <TableHead className="text-end">ยอดเงิน</TableHead>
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
          <TableCell>บริษัท พัฒนาซอฟต์แวร์ไทย จำกัด (มหาชน)</TableCell>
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
  play: async ({ canvas }) => {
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
  },
}
