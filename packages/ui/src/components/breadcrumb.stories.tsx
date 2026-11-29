import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconHome, IconUsers } from "@tabler/icons-react"
import { expect, fn, userEvent } from "storybook/test"

import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@athene-x/ui/components/breadcrumb"
import { Direction } from "@athene-x/ui/components/direction"

const meta = {
  title: "Components/Breadcrumb",
  component: Breadcrumb,
} satisfies Meta<typeof Breadcrumb>

export default meta
type Story = StoryObj<typeof meta>

function CustomerTrail() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#home">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#customers">Customers</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Jane Cooper</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export const Default: Story = {
  render: () => <CustomerTrail />,
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Breadcrumb" })
    await expect(nav).toBeInTheDocument()
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3)

    const page = canvas.getByText("Jane Cooper")
    await expect(page).toHaveAttribute("aria-current", "page")
    await expect(page).not.toHaveAttribute("role")
    await expect(getComputedStyle(page).fontSize).toBe("14px")

    const home = canvas.getByRole("link", { name: "Home" })
    await expect(getComputedStyle(home).color).not.toBe(
      getComputedStyle(page).color
    )

    await userEvent.tab()
    await expect(home).toHaveFocus()
    await expect(getComputedStyle(home).boxShadow).not.toBe("none")
    await userEvent.tab()
    await expect(canvas.getByRole("link", { name: "Customers" })).toHaveFocus()
    await userEvent.tab()
    await expect(page).not.toHaveFocus()
  },
}

export const WithIcons: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#home" aria-label="Home">
            <IconHome />
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#customers">
            <IconUsers />
            Customers
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Jane Cooper</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  play: async ({ canvas, canvasElement }) => {
    const home = canvas.getByRole("link", { name: "Home" })
    const icons = home.querySelectorAll("svg")
    await expect(icons[0]!.getBoundingClientRect().width).toBe(16)
    const separator = canvasElement.querySelector(
      "[data-slot=breadcrumb-separator] svg"
    )!
    await expect(separator.getBoundingClientRect().width).toBe(14)
  },
}

export const CustomSeparator: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#settings">Settings</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator>/</BreadcrumbSeparator>
        <BreadcrumbItem>
          <BreadcrumbPage>Billing</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  play: async ({ canvas, canvasElement }) => {
    const separator = canvasElement.querySelector(
      "[data-slot=breadcrumb-separator]"
    )!
    await expect(separator).toHaveTextContent("/")
    await expect(separator).toHaveAttribute("aria-hidden", "true")
    await expect(canvas.getByRole("navigation")).toHaveTextContent(
      "Settings/Billing"
    )
  },
}

const showHidden = fn()

export const Collapsed: Story = {
  beforeEach: () => showHidden.mockClear(),
  render: () => (
    <div className="grid gap-4">
      <Breadcrumb aria-label="Static breadcrumb">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#home">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbEllipsis />
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Invoice 1042</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <Breadcrumb aria-label="Interactive breadcrumb">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#home">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbEllipsis
              // BreadcrumbEllipsis supplies the dots and the hidden label.
              // oxlint-disable-next-line jsx-a11y/control-has-associated-label
              render={<button type="button" onClick={showHidden} />}
            />
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Invoice 1042</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  ),
  play: async ({ canvas }) => {
    const [staticNav, interactiveNav] = canvas.getAllByRole("navigation")
    await expect(staticNav).toHaveTextContent("More pages")
    const dots = staticNav!.querySelector("[data-slot=breadcrumb-ellipsis]")!
    await expect(dots.tagName).toBe("SPAN")
    await expect(dots.getBoundingClientRect().width).toBe(24)

    const more = canvas.getByRole("button", { name: "More pages" })
    await expect(interactiveNav).toContainElement(more)
    await expect(more.getBoundingClientRect().width).toBe(24)
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    await expect(more).toHaveFocus()
    await expect(getComputedStyle(more).boxShadow).not.toBe("none")
    await userEvent.keyboard("{Enter}")
    await expect(showHidden).toHaveBeenCalledOnce()
  },
}

export const RenderLink: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink
            className="text-primary"
            // BreadcrumbLink supplies the link text as children.
            // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
            render={<a href="#router" data-router-link="" />}
          >
            Projects
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          {/* BreadcrumbPage supplies the heading text. */}
          {/* oxlint-disable-next-line jsx-a11y/heading-has-content */}
          <BreadcrumbPage render={<h1 className="text-base" />}>
            Website redesign
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Projects" })
    await expect(link).toHaveAttribute("data-router-link")
    await expect(link).toHaveAttribute("data-slot", "breadcrumb-link")
    await expect(link).toHaveClass("text-primary", "rounded-sm")

    const heading = canvas.getByRole("heading", { name: "Website redesign" })
    await expect(heading).toHaveAttribute("aria-current", "page")
    await expect(getComputedStyle(heading).fontSize).toBe("16px")
  },
}

export const LongContent: Story = {
  render: () => (
    <div className="w-56 max-w-full rounded-md border p-2">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#home">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="#org">
              Northwind Logistics International Holdings
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>
              INV-2026-11-30-000104283-REVISED-FINAL
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  ),
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation")
    const box = nav.parentElement!.getBoundingClientRect()
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth)

    const page = canvas.getByText(/INV-2026/)
    await expect(page.getBoundingClientRect().right).toBeLessThanOrEqual(
      box.right
    )
    await expect(page.getBoundingClientRect().height).toBeGreaterThan(20)
  },
}

export const Translated: Story = {
  render: () => (
    <Breadcrumb aria-label="เส้นทางนำทาง">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#home">หน้าแรก</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbEllipsis
            moreLabel="หน้าอื่น ๆ"
            // BreadcrumbEllipsis supplies the dots and the hidden label.
            // oxlint-disable-next-line jsx-a11y/control-has-associated-label
            render={<button type="button" />}
          />
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>ใบแจ้งหนี้</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("navigation", { name: "เส้นทางนำทาง" })
    ).toBeInTheDocument()
    await expect(
      canvas.getByRole("button", { name: "หน้าอื่น ๆ" })
    ).toBeInTheDocument()
    await expect(canvas.queryByText("More pages")).toBeNull()
  },
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl">
      <CustomerTrail />
    </Direction>
  ),
  play: async ({ canvas, canvasElement }) => {
    const home = canvas.getByRole("link", { name: "Home" })
    const page = canvas.getByText("Jane Cooper")
    await expect(home.getBoundingClientRect().left).toBeGreaterThan(
      page.getBoundingClientRect().right
    )
    const chevron = canvasElement.querySelector(
      "[data-slot=breadcrumb-separator] svg"
    )!
    await expect(getComputedStyle(chevron).scale).toBe("-1 1")
  },
}

export const Dark: Story = {
  globals: { theme: "dark" },
  render: () => <CustomerTrail />,
  play: async ({ canvas, canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const page = canvas.getByText("Jane Cooper")
    const home = canvas.getByRole("link", { name: "Home" })
    await expect(getComputedStyle(page).color).toBe(
      getComputedStyle(canvasElement.firstElementChild!).color
    )
    await expect(getComputedStyle(home).color).not.toBe(
      getComputedStyle(page).color
    )
  },
}
