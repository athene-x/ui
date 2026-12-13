import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@athene-x/ui/components/empty"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Empty",
  component: Empty,
} satisfies Meta<typeof Empty>

export default meta
type Story = StoryObj<typeof meta>

const addCustomer = fn()

const Glyph = () => (
  <IconPlaceholder
    lucide="SearchIcon"
    tabler="IconSearch"
    hugeicons="SearchIcon"
    phosphor="MagnifyingGlassIcon"
    remixicon="RiSearchLine"
  />
)

const slot = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot=${name}]`)!

export const WithAction: Story = {
  beforeEach: () => {
    addCustomer.mockClear()
  },
  render: (args) => (
    <Empty {...args}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Glyph />
        </EmptyMedia>
        <EmptyTitle render={<h2>No customers yet</h2>} />
        <EmptyDescription>Add a customer to get started.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={addCustomer}>Add customer</Button>
      </EmptyContent>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const heading = canvas.getByRole("heading", { name: "No customers yet" })
    await expect(heading).toHaveAttribute("data-slot", "empty-title")
    const action = canvas.getByRole("button", { name: "Add customer" })
    const media = slot(canvasElement, "empty-icon")
    await expect(media).toHaveAttribute("data-variant", "icon")
    await expect(media).not.toHaveAttribute("aria-hidden")
    await expect(media.getBoundingClientRect().width).toBe(32)
    const panel = slot(canvasElement, "empty")
    await expect(getComputedStyle(panel).paddingLeft).toBe("24px")
    await userEvent.tab()
    await expect(action).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(addCustomer).toHaveBeenCalledOnce()
  }),
}

export const Compact: Story = {
  args: { spacing: "sm" },
  render: (args) => (
    <Empty {...args}>
      <EmptyTitle>No matches</EmptyTitle>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const panel = canvas.getByText("No matches").parentElement!
    await expect(getComputedStyle(panel).paddingLeft).toBe("16px")
    await expect(panel).toHaveAttribute("data-spacing", "sm")
    await expect(panel).not.toHaveAttribute("data-appearance")
    await expect(panel).not.toHaveAttribute("spacing")
    await expect(
      canvasElement.querySelectorAll("[data-slot^=empty-]")
    ).toHaveLength(1)
  }),
}

export const Outline: Story = {
  args: { appearance: "outline" },
  render: (args) => (
    <Empty {...args} className="w-80">
      <EmptyHeader>
        <EmptyTitle>No files</EmptyTitle>
        <EmptyDescription>Drop files here to upload them.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const panel = slot(canvasElement, "empty")
    await expect(panel).toHaveAttribute("data-appearance", "outline")
    await expect(panel).not.toHaveAttribute("appearance")
    const style = getComputedStyle(panel)
    await expect(style.borderTopWidth).toBe("1px")
    await expect(style.borderTopStyle).toBe("dashed")
    await expect(style.padding).toBe("24px")
    await expect(style.textAlign).toBe("center")
    const title = canvas.getByText("No files").getBoundingClientRect()
    const box = panel.getBoundingClientRect()
    await expect(
      Math.abs(title.left + title.width / 2 - (box.left + box.width / 2))
    ).toBeLessThanOrEqual(1)
    await expect(
      getComputedStyle(canvas.getByText(/Drop files/)).color
    ).not.toBe(getComputedStyle(canvas.getByText("No files")).color)
  }),
}

export const WithLink: Story = {
  render: () => (
    <Empty className="w-80">
      <EmptyHeader>
        <EmptyTitle>ยังไม่มีรายงาน</EmptyTitle>
        <EmptyDescription>
          รายงานจะปรากฏที่นี่เมื่อสร้างเสร็จ <a href="#docs">อ่านวิธีสร้างรายงาน</a>
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    await expect(
      canvasElement.querySelector("[data-slot=empty-icon]")
    ).toBeNull()
    const link = canvas.getByRole("link", { name: "อ่านวิธีสร้างรายงาน" })
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline")
    await userEvent.tab()
    await expect(link).toHaveFocus()
  }),
}

export const WithImage: Story = {
  render: () => (
    <Empty className="w-64">
      <EmptyHeader>
        <EmptyMedia>
          <img
            alt=""
            width={320}
            height={120}
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='120'%3E%3Crect width='320' height='120' fill='%23cbd5e1'/%3E%3C/svg%3E"
            className="h-auto max-w-full rounded-md"
          />
        </EmptyMedia>
        <EmptyTitle>No photos</EmptyTitle>
        <EmptyDescription>Photos you upload show up here.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const media = slot(canvasElement, "empty-icon")
    const panel = slot(canvasElement, "empty")
    await expect(media).toHaveAttribute("data-variant", "default")
    await expect(canvas.queryByRole("img")).toBeNull()
    // The default media has no fixed box: the image sets the size.
    await expect(media.getBoundingClientRect().width).toBeGreaterThan(40)
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(
      canvas.getByText("No photos").getBoundingClientRect().top -
        media.getBoundingClientRect().bottom
    ).toBeGreaterThan(0)
  }),
}

export const MultipleActions: Story = {
  render: () => (
    <Empty appearance="outline" spacing="sm" className="w-56">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Glyph />
        </EmptyMedia>
        <EmptyTitle>ยังไม่มีสมาชิกในทีม</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm">เชิญสมาชิกใหม่</Button>
        <Button size="sm" variant="outline">
          นำเข้าจากไฟล์ CSV
        </Button>
      </EmptyContent>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const invite = canvas.getByRole("button", { name: "เชิญสมาชิกใหม่" })
    const importCsv = canvas.getByRole("button", { name: "นำเข้าจากไฟล์ CSV" })
    const panel = slot(canvasElement, "empty")
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(importCsv.getBoundingClientRect().top).toBeGreaterThan(
      invite.getBoundingClientRect().bottom
    )
    const box = panel.getBoundingClientRect()
    for (const action of [invite, importCsv]) {
      const rect = action.getBoundingClientRect()
      await expect(
        Math.abs(rect.left + rect.width / 2 - (box.left + box.width / 2))
      ).toBeLessThanOrEqual(1)
    }
    await userEvent.tab()
    await expect(invite).toHaveFocus()
    await userEvent.tab()
    await expect(importCsv).toHaveFocus()
  }),
}

export const InsideCard: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Recent orders</CardTitle>
      </CardHeader>
      <CardContent>
        <Empty spacing="sm">
          <EmptyHeader>
            <EmptyTitle>No orders this week</EmptyTitle>
            <EmptyDescription>
              Orders appear here as soon as customers check out.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const panel = slot(canvasElement, "empty")
    // Without `appearance` there is no second frame inside the card.
    await expect(getComputedStyle(panel).borderTopWidth).toBe("0px")
    await expect(getComputedStyle(panel).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    const content = slot(canvasElement, "card-content")
    await expect(panel.getBoundingClientRect().width).toBe(
      content.clientWidth -
        parseFloat(getComputedStyle(content).paddingLeft) -
        parseFloat(getComputedStyle(content).paddingRight)
    )
  }),
}

export const LongContent: Story = {
  render: () => (
    <Empty appearance="outline" className="w-40">
      <EmptyHeader>
        <EmptyTitle>ไม่พบลูกค้า</EmptyTitle>
        <EmptyDescription>
          ไม่พบลูกค้าที่ตรงกับเงื่อนไขการค้นหาและตัวกรองที่เลือกไว้ในขณะนี้
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm">ล้างตัวกรองทั้งหมด</Button>
      </EmptyContent>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const panel = slot(canvasElement, "empty")
    const description = canvas.getByText(/ตัวกรองที่เลือกไว้/)
    await expect(panel.getBoundingClientRect().width).toBe(160)
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(description.getBoundingClientRect().height).toBeGreaterThan(
      parseFloat(getComputedStyle(description).lineHeight) * 2
    )
    await expect(
      canvas.getByRole("button").getBoundingClientRect().right
    ).toBeLessThanOrEqual(panel.getBoundingClientRect().right)
  }),
}

export const LoadError: Story = {
  beforeEach: () => {
    addCustomer.mockClear()
  },
  render: () => (
    <Empty appearance="outline" className="w-80">
      <EmptyHeader>
        <EmptyMedia
          variant="icon"
          className="bg-destructive/10 text-destructive"
        >
          <Glyph />
        </EmptyMedia>
        <EmptyTitle>Couldn't load customers</EmptyTitle>
        <EmptyDescription>
          Check your connection and try again.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={addCustomer}>
          Try again
        </Button>
      </EmptyContent>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const media = slot(canvasElement, "empty-icon")
    const neutral = getComputedStyle(canvas.getByText(/Couldn't load/)).color
    await expect(getComputedStyle(media).color).not.toBe(neutral)
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }))
    await expect(addCustomer).toHaveBeenCalledOnce()
  }),
}

// The render element's own props win over the part's, and classes merge.
export const RenderEveryPart: Story = {
  render: () => (
    <Empty
      appearance="outline"
      title="from the part"
      render={
        <section
          aria-labelledby="empty-title"
          title="from render"
          className="mt-2"
        />
      }
      className="w-80"
    >
      <EmptyHeader render={<hgroup />}>
        <EmptyMedia variant="icon" render={<figure />}>
          <Glyph />
        </EmptyMedia>
        <EmptyTitle
          render={
            <h2 id="empty-title" className="uppercase">
              Nothing here
            </h2>
          }
        />
        <EmptyDescription render={<p />}>
          Items you star appear here.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent render={<nav aria-label="Suggestions" />}>
        <a href="#browse">Browse items</a>
      </EmptyContent>
    </Empty>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const region = canvas.getByRole("region", { name: "Nothing here" })
    await expect(region.tagName).toBe("SECTION")
    await expect(region).toHaveAttribute("data-slot", "empty")
    await expect(region).toHaveAttribute("data-appearance", "outline")
    await expect(region).toHaveAttribute("title", "from render")
    await expect(region).toHaveClass("mt-2", "w-80", "text-center")
    await expect(region).not.toHaveAttribute("render")
    await expect(region.querySelector("hgroup")).toHaveAttribute(
      "data-slot",
      "empty-header"
    )
    const media = slot(canvasElement, "empty-icon")
    await expect(media.tagName).toBe("FIGURE")
    await expect(media).toHaveAttribute("data-variant", "icon")
    const title = canvas.getByRole("heading", { level: 2 })
    await expect(title).toHaveAttribute("data-slot", "empty-title")
    await expect(getComputedStyle(title).textTransform).toBe("uppercase")
    await expect(canvas.getByText(/Items you star/).tagName).toBe("P")
    await expect(
      canvas.getByRole("navigation", { name: "Suggestions" })
    ).toHaveAttribute("data-slot", "empty-content")
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      {(["plain", "outline"] as const).map((appearance) =>
        (["default", "sm"] as const).map((spacing) => (
          <Empty
            key={`${appearance}-${spacing}`}
            appearance={appearance}
            spacing={spacing}
          >
            <EmptyHeader>
              <EmptyMedia>
                <Glyph />
              </EmptyMedia>
              <EmptyMedia variant="icon">
                <Glyph />
              </EmptyMedia>
              <EmptyTitle>
                {appearance} {spacing}
              </EmptyTitle>
              <EmptyDescription>
                Description with <a href="#more">a link</a>.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>Content</EmptyContent>
          </Empty>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: empty Empty EmptyHeader emptyMediaVariants EmptyMedia EmptyTitle EmptyDescription EmptyContent
function UpstreamEmpty({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty"
      className={cn(
        "cn-empty flex w-full min-w-0 flex-1 flex-col items-center justify-center text-center text-balance",
        className
      )}
      {...props}
    />
  )
}

function UpstreamEmptyHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-header"
      className={cn(
        "cn-empty-header flex max-w-sm flex-col items-center",
        className
      )}
      {...props}
    />
  )
}

const upstreamEmptyMediaVariants = cva(
  "cn-empty-media flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "cn-empty-media-default",
        icon: "cn-empty-media-icon",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function UpstreamEmptyMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof upstreamEmptyMediaVariants>) {
  return (
    <div
      data-slot="empty-icon"
      data-variant={variant}
      className={cn(upstreamEmptyMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

function UpstreamEmptyTitle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-title"
      className={cn("cn-empty-title cn-font-heading", className)}
      {...props}
    />
  )
}

function UpstreamEmptyDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <div
      data-slot="empty-description"
      className={cn(
        "cn-empty-description text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
}

function UpstreamEmptyContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-content"
      className={cn(
        "cn-empty-content flex w-full max-w-sm min-w-0 flex-col items-center text-balance",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const OURS = {
  Root: Empty,
  Header: EmptyHeader,
  Media: EmptyMedia,
  Title: EmptyTitle,
  Description: EmptyDescription,
  Content: EmptyContent,
}
const THEIRS: typeof OURS = {
  Root: UpstreamEmpty,
  Header: UpstreamEmptyHeader,
  Media: UpstreamEmptyMedia,
  Title: UpstreamEmptyTitle,
  Description: UpstreamEmptyDescription,
  Content: UpstreamEmptyContent,
}

/** With upstream's props only, the DOM and look are upstream's. */
export const EmptyMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="grid w-80 gap-2"
        >
          {(["default", "icon"] as const).map((variant) => (
            <parts.Root key={variant} className="border">
              <parts.Header>
                <parts.Media variant={variant}>
                  <Glyph />
                </parts.Media>
                <parts.Title>No results</parts.Title>
                <parts.Description>
                  Try <a href="#again">again</a>.
                </parts.Description>
              </parts.Header>
              <parts.Content>
                <Button size="sm">Clear</Button>
              </parts.Content>
            </parts.Root>
          ))}
          <parts.Root>
            <parts.Media>
              <Glyph />
            </parts.Media>
          </parts.Root>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot]")].map((part) =>
        [...part.attributes].map(({ name, value }) => `${name}=${value}`)
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}

/**
 * In every style, `spacing="sm"` is one step under upstream's padding,
 * `outline` adds the border only, no prop is upstream's, and the caller's
 * classes beat both.
 */
export const EmptySpacingInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <UpstreamEmpty data-testid="replica">replica</UpstreamEmpty>
      <Empty data-testid="bare">bare</Empty>
      <Empty data-testid="named" appearance="plain" spacing="default">
        named
      </Empty>
      <Empty data-testid="sm" spacing="sm">
        sm
      </Empty>
      <Empty data-testid="outline" appearance="outline">
        outline
      </Empty>
      <Empty data-testid="both" appearance="outline" spacing="sm">
        both
      </Empty>
      <Empty
        data-testid="caller"
        appearance="outline"
        spacing="sm"
        className="border-0 p-0"
      >
        caller
      </Empty>
    </div>
  ),
  play: async ({ canvas }) => {
    const look = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return {
        padding: style.padding,
        border: style.borderTopWidth,
        radius: style.borderTopLeftRadius,
      }
    }
    const replica = look("replica")
    // One step under the style's own padding (decision D1).
    const sm = { "24px": "16px", "48px": "32px" }[replica.padding]!
    await expect(sm).toBeDefined()
    await expect(replica.border).toBe("0px")
    await expect(look("bare")).toEqual(replica)
    await expect(look("named")).toEqual(replica)
    await expect(look("sm")).toEqual({ ...replica, padding: sm })
    await expect(look("outline")).toEqual({ ...replica, border: "1px" })
    await expect(look("both")).toEqual({
      ...replica,
      padding: sm,
      border: "1px",
    })
    await expect(look("caller")).toEqual({ ...replica, padding: "0px" })
    await expect(
      getComputedStyle(canvas.getByTestId("outline")).borderTopStyle
    ).toBe("dashed")
    await expect(canvas.getByTestId("bare")).not.toHaveAttribute(
      "data-appearance"
    )
    await expect(canvas.getByTestId("named")).not.toHaveAttribute(
      "data-appearance"
    )
    await expect(canvas.getByTestId("outline")).toHaveAttribute(
      "data-appearance",
      "outline"
    )
  },
}
