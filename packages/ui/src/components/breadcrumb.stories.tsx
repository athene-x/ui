import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import type * as React from "react"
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
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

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
  play: referencePlay(async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "breadcrumb" })
    await expect(nav).toBeInTheDocument()
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3)

    const page = canvas.getByText("Jane Cooper")
    await expect(page).toHaveAttribute("aria-current", "page")
    await expect(page).toHaveAttribute("role", "link")
    await expect(page).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(page).fontSize).toBe("14px")

    const home = canvas.getByRole("link", { name: "Home" })
    await expect(getComputedStyle(home).color).not.toBe(
      getComputedStyle(page).color
    )

    await userEvent.tab()
    await expect(home).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole("link", { name: "Customers" })).toHaveFocus()
    await userEvent.tab()
    await expect(page).not.toHaveFocus()
  }),
}

export const WithIcons: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#home" aria-label="Home">
            <IconPlaceholder
              lucide="SearchIcon"
              tabler="IconSearch"
              hugeicons="SearchIcon"
              phosphor="MagnifyingGlassIcon"
              remixicon="RiSearchLine"
            />
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#customers">
            <IconPlaceholder
              lucide="ChevronDownIcon"
              tabler="IconChevronDown"
              hugeicons="ArrowDown01Icon"
              phosphor="CaretDownIcon"
              remixicon="RiArrowDownSLine"
            />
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
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const home = canvas.getByRole("link", { name: "Home" })
    await expect(home.querySelector("svg")).not.toBeNull()
    const separator = canvasElement.querySelector(
      "[data-slot=breadcrumb-separator] svg"
    )!
    await expect(separator.getBoundingClientRect().width).toBe(14)
  }),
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
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const separator = canvasElement.querySelector(
      "[data-slot=breadcrumb-separator]"
    )!
    await expect(separator).toHaveTextContent("/")
    await expect(separator).toHaveAttribute("aria-hidden", "true")
    await expect(canvas.getByRole("navigation")).toHaveTextContent(
      "Settings/Billing"
    )
  }),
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
  play: referencePlay(async ({ canvas }) => {
    const [staticNav, interactiveNav] = canvas.getAllByRole("navigation")
    await expect(staticNav).toHaveTextContent("More")
    const dots = staticNav!.querySelector("[data-slot=breadcrumb-ellipsis]")!
    await expect(dots.tagName).toBe("SPAN")
    await expect(dots).toHaveAttribute("aria-hidden", "true")
    await expect(dots).toHaveAttribute("role", "presentation")

    const more = canvas.getByRole("button", { name: "More" })
    await expect(interactiveNav).toContainElement(more)
    await expect(more).not.toHaveAttribute("aria-hidden")
    await expect(more).not.toHaveAttribute("role")
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    await expect(more).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(showHidden).toHaveBeenCalledOnce()
  }),
}

export const RenderLink: Story = {
  render: () => (
    <Breadcrumb render={<div role="navigation" />}>
      <BreadcrumbList render={<div role="list" />}>
        <BreadcrumbItem render={<div role="listitem" />}>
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
        <BreadcrumbItem render={<div role="listitem" />}>
          <BreadcrumbPage render={<strong className="text-base" />}>
            Website redesign
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  play: referencePlay(async ({ canvas }) => {
    for (const [element, slot] of [
      [canvas.getByRole("navigation", { name: "breadcrumb" }), "breadcrumb"],
      [canvas.getByRole("list"), "breadcrumb-list"],
      ...canvas
        .getAllByRole("listitem")
        .map((item) => [item, "breadcrumb-item"] as const),
    ] as const) {
      await expect(element.tagName).toBe("DIV")
      await expect(element).toHaveAttribute("data-slot", slot)
    }
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2)

    const link = canvas.getByRole("link", { name: "Projects" })
    await expect(link).toHaveAttribute("data-router-link")
    await expect(link).toHaveAttribute("data-slot", "breadcrumb-link")
    await expect(link).toHaveClass("text-primary", "transition-colors")

    const page = canvas.getByText("Website redesign")
    await expect(page.tagName).toBe("STRONG")
    await expect(page).toHaveAttribute("data-slot", "breadcrumb-page")
    await expect(page).toHaveAttribute("aria-current", "page")
    await expect(page).toHaveClass("text-base", "text-foreground")
  }),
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
  play: referencePlay(async ({ canvas }) => {
    const nav = canvas.getByRole("navigation")
    const box = nav.parentElement!.getBoundingClientRect()
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth)

    const page = canvas.getByText(/INV-2026/)
    await expect(page.getBoundingClientRect().right).toBeLessThanOrEqual(
      box.right
    )
    await expect(page.getBoundingClientRect().height).toBeGreaterThan(20)
  }),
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
  play: referencePlay(async ({ canvas }) => {
    await expect(
      canvas.getByRole("navigation", { name: "เส้นทางนำทาง" })
    ).toBeInTheDocument()
    await expect(
      canvas.getByRole("button", { name: "หน้าอื่น ๆ" })
    ).toBeInTheDocument()
    await expect(canvas.queryByText("More")).toBeNull()
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl">
      <CustomerTrail />
    </Direction>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const home = canvas.getByRole("link", { name: "Home" })
    const page = canvas.getByText("Jane Cooper")
    await expect(home.getBoundingClientRect().left).toBeGreaterThan(
      page.getBoundingClientRect().right
    )
    const chevron = canvasElement.querySelector(
      "[data-slot=breadcrumb-separator] svg"
    )!
    await expect(chevron).toHaveClass("cn-rtl-flip")
  }),
}

export const Dark: Story = {
  globals: { theme: "dark" },
  render: () => <CustomerTrail />,
  play: referencePlay(async ({ canvas, canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const page = canvas.getByText("Jane Cooper")
    const home = canvas.getByRole("link", { name: "Home" })
    await expect(getComputedStyle(page).color).toBe(
      getComputedStyle(canvasElement.firstElementChild!).color
    )
    await expect(getComputedStyle(home).color).not.toBe(
      getComputedStyle(page).color
    )
  }),
}

// Upstream's parts, copied from its breadcrumb.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: breadcrumb Breadcrumb BreadcrumbList BreadcrumbItem BreadcrumbLink BreadcrumbPage BreadcrumbSeparator BreadcrumbEllipsis
function UpstreamBreadcrumb({
  className,
  ...props
}: React.ComponentProps<"nav">) {
  return (
    <nav
      aria-label="breadcrumb"
      data-slot="breadcrumb"
      className={cn("cn-breadcrumb", className)}
      {...props}
    />
  )
}

function UpstreamBreadcrumbList({
  className,
  ...props
}: React.ComponentProps<"ol">) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        "cn-breadcrumb-list flex flex-wrap items-center wrap-break-word",
        className
      )}
      {...props}
    />
  )
}

function UpstreamBreadcrumbItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn("cn-breadcrumb-item inline-flex items-center", className)}
      {...props}
    />
  )
}

function UpstreamBreadcrumbLink({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn("cn-breadcrumb-link", className),
      },
      props
    ),
    render,
    state: {
      slot: "breadcrumb-link",
    },
  })
}

function UpstreamBreadcrumbPage({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn("cn-breadcrumb-page", className)}
      {...props}
    />
  )
}

function UpstreamBreadcrumbSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn("cn-breadcrumb-separator", className)}
      {...props}
    >
      {children ?? (
        <IconPlaceholder
          lucide="ChevronRightIcon"
          tabler="IconChevronRight"
          hugeicons="ArrowRight01Icon"
          phosphor="CaretRightIcon"
          remixicon="RiArrowRightSLine"
          className="cn-rtl-flip"
        />
      )}
    </li>
  )
}

function UpstreamBreadcrumbEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn(
        "cn-breadcrumb-ellipsis flex items-center justify-center",
        className
      )}
      {...props}
    >
      <IconPlaceholder
        lucide="MoreHorizontalIcon"
        tabler="IconDots"
        hugeicons="MoreHorizontalCircle01Icon"
        phosphor="DotsThreeIcon"
        remixicon="RiMoreLine"
      />
      <span className="sr-only">More</span>
    </span>
  )
}
// end upstream-replica

const ourParts = {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
}
const upstreamParts: typeof ourParts = {
  Breadcrumb: UpstreamBreadcrumb,
  BreadcrumbList: UpstreamBreadcrumbList,
  BreadcrumbItem: UpstreamBreadcrumbItem,
  BreadcrumbLink: UpstreamBreadcrumbLink,
  BreadcrumbPage: UpstreamBreadcrumbPage,
  BreadcrumbSeparator: UpstreamBreadcrumbSeparator,
  BreadcrumbEllipsis: UpstreamBreadcrumbEllipsis,
}

function Trail({ parts: p, side }: { parts: typeof ourParts; side: string }) {
  return (
    // `relative`: the insets of the sr-only text are then measured from each
    // copy rather than from the page.
    <div data-testid={side} className="relative w-80">
      <p.Breadcrumb aria-label={`${side} trail`}>
        <p.BreadcrumbList>
          <p.BreadcrumbItem>
            <p.BreadcrumbLink href="#home">Home</p.BreadcrumbLink>
          </p.BreadcrumbItem>
          <p.BreadcrumbSeparator />
          <p.BreadcrumbItem>
            <p.BreadcrumbEllipsis />
          </p.BreadcrumbItem>
          <p.BreadcrumbSeparator>/</p.BreadcrumbSeparator>
          <p.BreadcrumbItem className="gap-3">
            <p.BreadcrumbLink
              className="font-medium"
              // BreadcrumbLink supplies the link text as children.
              // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
              render={<a href="#router" />}
            >
              Router
            </p.BreadcrumbLink>
          </p.BreadcrumbItem>
          <p.BreadcrumbSeparator />
          <p.BreadcrumbItem>
            <p.BreadcrumbPage>Invoice</p.BreadcrumbPage>
          </p.BreadcrumbItem>
        </p.BreadcrumbList>
      </p.Breadcrumb>
    </div>
  )
}

/** Each element's tag, class and attribute names, in document order. */
function shape(root: HTMLElement) {
  return [root, ...root.querySelectorAll("*")].map((element) => [
    element.tagName,
    element.getAttribute("class"),
    new Set(element.getAttributeNames()),
  ])
}

/**
 * Runs in every style. With upstream's props only, every part renders as
 * upstream's: the same elements, class and attribute names, computed style
 * and box.
 */
export const BreadcrumbMatchesUpstream: Story = {
  render: () => (
    <div className="grid gap-3">
      <Trail parts={ourParts} side="ours" />
      <Trail parts={upstreamParts} side="upstream" />
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("upstream")
    await expect(shape(ours)).toEqual(shape(theirs))
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
  },
}

/** Every part, with `render` and a translated `moreLabel`. */
export const Matrix: Story = {
  render: () => (
    <div className="grid gap-3">
      <Trail parts={ourParts} side="default" />
      <Breadcrumb
        aria-label="rendered trail"
        render={<div role="navigation" />}
      >
        <BreadcrumbList render={<div role="list" />}>
          <BreadcrumbItem render={<div role="listitem" />}>
            <BreadcrumbEllipsis
              moreLabel="More pages"
              // BreadcrumbEllipsis supplies the dots and the hidden label.
              // oxlint-disable-next-line jsx-a11y/control-has-associated-label
              render={<button type="button" />}
            />
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem render={<div role="listitem" />}>
            <BreadcrumbPage render={<strong />}>Invoice</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
