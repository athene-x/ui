import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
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
