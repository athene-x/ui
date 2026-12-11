import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconDownload, IconPlus } from "@tabler/icons-react"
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
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"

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
  play: async ({ canvas }) => {
    const title = canvas.getByRole("heading", { level: 1, name: "Settings" })
    await expect(getComputedStyle(title).fontSize).toBe("24px")
    await expect(getComputedStyle(title).fontWeight).toBe("600")
  },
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
          <Button variant="outline" startIcon={<IconDownload />}>
            Export
          </Button>
          <Button startIcon={<IconPlus />}>Add customer</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  ),
  play: async ({ canvas }) => {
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
  },
}

export const WithBreadcrumb: Story = {
  render: () => (
    <div className="w-[40rem]">
      <PageHeader>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#customers">Customers</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Add customer</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <PageHeaderTitle>Add customer</PageHeaderTitle>
        <PageHeaderActions>
          <Button variant="outline">Cancel</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  ),
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation")
    const title = canvas.getByRole("heading", { name: "Add customer" })
    const cancel = canvas.getByRole("button", { name: "Cancel" })
    await expect(box(title).top).toBeGreaterThan(box(nav).bottom)
    await expect(Math.round(box(cancel).top)).toBe(Math.round(box(title).top))
    await expect(box(cancel).left).toBeGreaterThan(box(title).right)
  },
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
  play: async ({ canvas }) => {
    const header = canvas
      .getByRole("heading")
      .closest<HTMLElement>("[data-slot=page-header]")!
    const send = canvas.getByRole("button", { name: "Send invoice" })
    await expect(header.scrollWidth).toBe(header.clientWidth)
    await expect(box(send).right).toBeLessThanOrEqual(box(header).right + 0.5)
    await expect(box(send).width).toBeGreaterThan(0)
  },
}

export const NarrowWidth: Story = {
  render: () => (
    <div className="w-80">
      <PageHeader>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#customers">Customers</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Acme</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <PageHeaderTitle>Acme Holdings</PageHeaderTitle>
        <PageHeaderDescription>Customer since 2024.</PageHeaderDescription>
        <PageHeaderActions>
          <Button variant="outline">Edit</Button>
          <Button>New invoice</Button>
        </PageHeaderActions>
      </PageHeader>
    </div>
  ),
  play: async ({ canvas }) => {
    const title = canvas.getByRole("heading", { name: "Acme Holdings" })
    const description = canvas.getByText("Customer since 2024.")
    const edit = canvas.getByRole("button", { name: "Edit" })
    await expect(box(edit).top).toBeGreaterThan(box(description).bottom)
    await expect(Math.round(box(edit).left)).toBe(Math.round(box(title).left))
    await expect(
      title.closest<HTMLElement>("[data-slot=page-header]")!.scrollWidth
    ).toBe(320)
  },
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
  play: async ({ canvasElement, canvas }) => {
    const title = canvas.getByRole("heading", { level: 2, name: "Billing" })
    await expect(title).toHaveAttribute("data-slot", "page-header-title")
    await expect(getComputedStyle(title).fontSize).toBe("24px")
    await expect(canvasElement.querySelector("header")).toHaveAttribute(
      "data-slot",
      "page-header"
    )
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="grid gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="bg-background p-4">
          <PageHeader>
            <PageHeaderTitle render={<h2>{theme}</h2>} />
            <PageHeaderDescription>Workspace overview.</PageHeaderDescription>
          </PageHeader>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const fonts = canvas
      .getAllByRole("heading")
      .map((title) => getComputedStyle(title).fontFamily)
    await expect(new Set(fonts).size).toBe(3)
    const title = canvas.getByRole("heading", { name: "soft" })
    const description = canvas.getAllByText("Workspace overview.")[1]!
    await expect(getComputedStyle(title).color).not.toBe(
      getComputedStyle(description).color
    )
  },
}
