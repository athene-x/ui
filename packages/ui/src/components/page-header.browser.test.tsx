import { expect, test } from "vitest"

import { Button } from "@athene-x/ui/components/button"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"

import { box, render } from "../internal/test"

// The main behaviour of the page header: the title is the page's h1, the
// description sits under it, and the actions sit at the end of the title's
// row, or under the description when the header is narrow. Edge cases the
// stories had were cut with the owner's scope (recipe section I).

function Header() {
  return (
    <PageHeader>
      <PageHeaderTitle>Customers</PageHeaderTitle>
      <PageHeaderDescription>
        128 customers across all workspaces.
      </PageHeaderDescription>
      <PageHeaderActions>
        <Button variant="outline">Export</Button>
        <Button>Add customer</Button>
      </PageHeaderActions>
    </PageHeader>
  )
}

test("the title is an h1 with the description under it and the actions at the end of its row", async () => {
  const { canvas } = await render(
    <div className="w-[40rem]">
      <Header />
    </div>
  )

  const title = canvas.getByRole("heading", { level: 1, name: "Customers" })
  // nova: text-2xl font-medium.
  expect(getComputedStyle(title).fontSize).toBe("24px")
  const description = canvas.getByText(/128 customers/)
  expect(box(description).top).toBeGreaterThan(box(title).bottom - 1)
  const add = canvas.getByRole("button", { name: "Add customer" })
  const header = title.closest<HTMLElement>("[data-slot=page-header]")!
  expect(box(add).left).toBeGreaterThan(box(title).right)
  expect(Math.round(box(add).top)).toBe(Math.round(box(title).top))
  expect(Math.round(box(add).right)).toBe(Math.round(box(header).right))
})

test("in a narrow header the actions move under the description, at the start", async () => {
  const { canvas } = await render(
    <div className="w-80">
      <Header />
    </div>
  )

  const title = canvas.getByRole("heading", { name: "Customers" })
  const description = canvas.getByText(/128 customers/)
  const exportButton = canvas.getByRole("button", { name: "Export" })
  expect(box(exportButton).top).toBeGreaterThan(box(description).bottom)
  expect(Math.round(box(exportButton).left)).toBe(Math.round(box(title).left))
  const header = title.closest<HTMLElement>("[data-slot=page-header]")!
  expect(header.scrollWidth).toBe(320)
})

test("render gives the header and the title other elements, such as a section's h2", async () => {
  const { canvas, container } = await render(
    <PageHeader render={<header />}>
      <PageHeaderTitle render={<h2>Billing</h2>} />
    </PageHeader>
  )

  const title = canvas.getByRole("heading", { level: 2, name: "Billing" })
  expect(title).toHaveAttribute("data-slot", "page-header-title")
  expect(canvas.queryByRole("heading", { level: 1 })).toBeNull()
  expect(container.querySelector("header")).toHaveAttribute(
    "data-slot",
    "page-header"
  )
})
