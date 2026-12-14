import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@athene-x/ui/components/breadcrumb"
import { Button } from "@athene-x/ui/components/button"
import { CardDescription, CardTitle } from "@athene-x/ui/components/card"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import { inDark, referencePlay } from "../internal/story"

const meta = {
  title: "Components/PageHeader",
  component: PageHeader,
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

function box(element: Element) {
  return element.getBoundingClientRect()
}

export const TitleOnly: Story = {
  render: () => (
    <PageHeader>
      <PageHeaderTitle>Settings</PageHeaderTitle>
    </PageHeader>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const title = canvas.getByRole("heading", { level: 1, name: "Settings" })
    await expect(getComputedStyle(title).fontSize).toBe("24px")
    await expect(getComputedStyle(title).fontWeight).toBe("500")
  }),
}

export const WithActions: Story = {
  render: () => (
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
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const title = canvas.getByRole("heading", { name: "Customers" })
    const description = canvas.getByText(/128 customers/)
    const add = canvas.getByRole("button", { name: "Add customer" })
    await expect(getComputedStyle(description).fontSize).toBe("14px")
    await expect(box(description).top).toBeGreaterThan(box(title).bottom - 1)
    await expect(box(add).left).toBeGreaterThan(box(title).right)
    await expect(Math.round(box(add).top)).toBe(Math.round(box(title).top))
    await expect(Math.round(box(add).right)).toBe(
      Math.round(
        box(canvas.getByText(/128/).closest("[data-slot=page-header]")!).right
      )
    )
  }),
}

function Crumbs({ page, label }: { page: string; label?: string }) {
  return (
    <Breadcrumb aria-label={label}>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#customers">Customers</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{page}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export const WithBreadcrumb: Story = {
  render: () => (
    <div className="w-[40rem]">
      <PageHeader>
        <Crumbs page="Add customer" />
        <PageHeaderTitle>Add customer</PageHeaderTitle>
        <PageHeaderActions>
          <Button variant="outline">Cancel</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const nav = canvas.getByRole("navigation")
    const title = canvas.getByRole("heading", { name: "Add customer" })
    const cancel = canvas.getByRole("button", { name: "Cancel" })
    await expect(box(title).top).toBeGreaterThan(box(nav).bottom)
    await expect(Math.round(box(cancel).top)).toBe(Math.round(box(title).top))
    await expect(box(cancel).left).toBeGreaterThan(box(title).right)
  }),
}

export const LongContent: Story = {
  render: () => (
    <div className="w-[36rem]">
      <PageHeader>
        <PageHeaderTitle>
          ใบแจ้งหนี้ประจำเดือนพฤศจิกายนสำหรับบริษัทลูกค้าที่มีชื่อยาวมากเป็นพิเศษ
          INV-2026-11-000123456789012345678901234567890
        </PageHeaderTitle>
        <PageHeaderDescription>
          Issued to Acme Holdings (Thailand) Company Limited, Bangkok branch,
          for services delivered between 1 and 30 November 2026.
        </PageHeaderDescription>
        <PageHeaderActions>
          <Button>Send invoice</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const header = canvas
      .getByRole("heading")
      .closest<HTMLElement>("[data-slot=page-header]")!
    const send = canvas.getByRole("button", { name: "Send invoice" })
    await expect(header.scrollWidth).toBe(header.clientWidth)
    await expect(box(send).right).toBeLessThanOrEqual(box(header).right + 0.5)
    await expect(box(send).width).toBeGreaterThan(0)
  }),
}

export const NarrowWidth: Story = {
  render: () => (
    <div className="w-80">
      <PageHeader>
        <Crumbs page="Acme" />
        <PageHeaderTitle>Acme Holdings</PageHeaderTitle>
        <PageHeaderDescription>Customer since 2024.</PageHeaderDescription>
        <PageHeaderActions>
          <Button variant="outline">Edit</Button>
          <Button>New invoice</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const title = canvas.getByRole("heading", { name: "Acme Holdings" })
    const description = canvas.getByText("Customer since 2024.")
    const edit = canvas.getByRole("button", { name: "Edit" })
    await expect(box(edit).top).toBeGreaterThan(box(description).bottom)
    await expect(Math.round(box(edit).left)).toBe(Math.round(box(title).left))
    await expect(
      title.closest<HTMLElement>("[data-slot=page-header]")!.scrollWidth
    ).toBe(320)
  }),
}

export const HeadingLevel: Story = {
  render: () => (
    <PageHeader render={<header />}>
      <PageHeaderTitle render={<h2>Billing</h2>} />
      <PageHeaderDescription render={<div />}>
        Plan and payment details.
      </PageHeaderDescription>
    </PageHeader>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement, canvas }) => {
    const title = canvas.getByRole("heading", { level: 2, name: "Billing" })
    await expect(title).toHaveAttribute("data-slot", "page-header-title")
    await expect(getComputedStyle(title).fontSize).toBe("24px")
    await expect(canvasElement.querySelector("header")).toHaveAttribute(
      "data-slot",
      "page-header"
    )
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" className="grid gap-8">
      {["w-[40rem]", "w-80"].map((width) => (
        <div key={width} className={width}>
          <PageHeader>
            <PageHeaderTitle>الفواتير</PageHeaderTitle>
            <PageHeaderDescription>كل الفواتير.</PageHeaderDescription>
            <PageHeaderActions>
              <Button>إضافة</Button>
            </PageHeaderActions>
          </PageHeader>
        </div>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [wide, narrow] = canvas.getAllByRole("heading")
    const [wideAdd, narrowAdd] = canvas.getAllByRole("button")
    const header = wide!.closest("[data-slot=page-header]")!
    // Wide: the actions are at the inline end, left of the title.
    await expect(box(wideAdd!).right).toBeLessThan(box(wide!).left)
    await expect(Math.round(box(wideAdd!).left)).toBe(
      Math.round(box(header).left)
    )
    // Narrow: under the description, at the inline start with the title.
    await expect(box(narrowAdd!).top).toBeGreaterThan(box(narrow!).bottom)
    await expect(Math.round(box(narrowAdd!).right)).toBe(
      Math.round(box(narrow!).right)
    )
  }),
}

export const Nested: Story = {
  render: () => (
    <div className="w-[40rem]">
      <PageHeader>
        <Crumbs page="Acme" />
        <PageHeaderTitle>Acme</PageHeaderTitle>
        <div className="col-span-full">
          <PageHeader>
            <PageHeaderTitle render={<h2>Invoices</h2>} />
            <PageHeaderActions>
              <Button>New invoice</Button>
            </PageHeaderActions>
          </PageHeader>
        </div>
      </PageHeader>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const title = canvas.getByRole("heading", { name: "Invoices" })
    const add = canvas.getByRole("button", { name: "New invoice" })
    const actions = add.closest("[data-slot=page-header-actions]")!
    // Row 2 is the outer header's, which has a breadcrumb.
    await expect(getComputedStyle(actions).gridRowStart).toBe("1")
    await expect(Math.round(box(add).top)).toBe(Math.round(box(title).top))
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-[40rem] gap-8">
      <PageHeader>
        <Crumbs page="Acme" />
        <PageHeaderTitle>Acme Holdings</PageHeaderTitle>
        <PageHeaderDescription>Customer since 2024.</PageHeaderDescription>
        <PageHeaderActions>
          <Button variant="outline">Edit</Button>
          <Button>New invoice</Button>
        </PageHeaderActions>
      </PageHeader>
      <PageHeader>
        <PageHeaderTitle render={<h2>Settings</h2>} />
      </PageHeader>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// Runs in every style: the look of each is its own card's.
export const PageHeaderFollowsStyle: Story = {
  render: () => (
    <div className="grid gap-4">
      <PageHeader>
        <PageHeaderTitle>Billing</PageHeaderTitle>
        <PageHeaderDescription>Plan and payment.</PageHeaderDescription>
      </PageHeader>
      <CardTitle>Card billing</CardTitle>
      <CardDescription>Card plan.</CardDescription>
    </div>
  ),
  play: async ({ canvas }) => {
    const title = getComputedStyle(canvas.getByRole("heading"))
    const card = getComputedStyle(canvas.getByText("Card billing"))
    await expect(title.fontWeight).toBe(card.fontWeight)
    await expect(title.textTransform).toBe(card.textTransform)
    await expect(title.fontFamily).toBe(card.fontFamily)
    // Tracking is in em and our title is larger, so compare it per font size.
    const tracking = (style: CSSStyleDeclaration) =>
      (parseFloat(style.letterSpacing) || 0) / parseFloat(style.fontSize)
    await expect(tracking(title)).toBeCloseTo(tracking(card), 3)

    const ours = getComputedStyle(canvas.getByText("Plan and payment."))
    const theirs = getComputedStyle(canvas.getByText("Card plan."))
    await expect(ours.fontSize).toBe(theirs.fontSize)
    await expect(ours.lineHeight).toBe(theirs.lineHeight)
    await expect(ours.color).toBe(theirs.color)
  },
}

// Runs in every style: a caller's class wins over our rules and over the
// classes the root puts on its children. The second header has no classes of
// the caller's, to show that there is something to win over; the last two are
// below the breakpoint, where the caller's class takes the same variant.
export const PageHeaderClassNameWins: Story = {
  render: () => (
    <div className="w-[40rem]">
      <PageHeader className="grid-cols-1">
        <Breadcrumb className="col-span-1 mb-0">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Acme</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <PageHeaderTitle className="text-base font-light tracking-normal normal-case">
          Billing
        </PageHeaderTitle>
        <PageHeaderDescription className="text-lg text-primary">
          Plan and payment.
        </PageHeaderDescription>
        <PageHeaderActions className="col-start-1 row-start-4">
          <Button>Save</Button>
        </PageHeaderActions>
      </PageHeader>
      <PageHeader>
        <Crumbs page="Default" label="Default breadcrumb" />
        <PageHeaderTitle render={<h2>Defaults</h2>} />
      </PageHeader>
      {["", "@max-md/page-header:row-start-4"].map((className) => (
        <div key={className} className="w-80">
          <PageHeader>
            <PageHeaderTitle render={<h2>Narrow</h2>} />
            <PageHeaderActions className={className}>
              <Button>{className ? "Moved" : "Unmoved"}</Button>
            </PageHeaderActions>
          </PageHeader>
        </div>
      ))}
      <span className="text-primary">reference</span>
    </div>
  ),
  play: async ({ canvas }) => {
    const [nav, defaultNav] = canvas
      .getAllByRole("navigation")
      .map((element) => getComputedStyle(element))
    await expect(defaultNav!.marginBottom).toBe("8px")
    await expect(defaultNav!.gridColumnEnd).toBe("-1")
    await expect(nav!.marginBottom).toBe("0px")
    await expect(nav!.gridColumnEnd).toBe("span 1")

    const rowStart = (name: string) =>
      getComputedStyle(
        canvas
          .getByRole("button", { name })
          .closest("[data-slot=page-header-actions]")!
      ).gridRowStart
    await expect(rowStart("Unmoved")).toBe("auto")
    await expect(rowStart("Moved")).toBe("4")

    const title = getComputedStyle(
      canvas.getByRole("heading", { name: "Billing" })
    )
    await expect(title.fontSize).toBe("16px")
    await expect(title.fontWeight).toBe("300")
    await expect(title.letterSpacing).toBe("normal")
    await expect(title.textTransform).toBe("none")

    const description = getComputedStyle(canvas.getByText("Plan and payment."))
    await expect(description.fontSize).toBe("18px")
    await expect(description.color).toBe(
      getComputedStyle(canvas.getByText("reference")).color
    )

    const save = canvas.getByRole("button", { name: "Save" })
    const actions = save.closest("[data-slot=page-header-actions]")!
    await expect(getComputedStyle(actions).gridRowStart).toBe("4")
    const header = actions.closest("[data-slot=page-header]")!
    // One column: without the caller's class there would be two.
    await expect(
      getComputedStyle(header).gridTemplateColumns.split(" ")
    ).toHaveLength(1)
  },
}
