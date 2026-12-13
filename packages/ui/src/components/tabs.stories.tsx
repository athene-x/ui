import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import { Direction } from "@athene-x/ui/components/direction"
import { Input } from "@athene-x/ui/components/input"
import {
  Tabs,
  TabsContent,
  TabsList,
  tabsListVariants,
  TabsTrigger,
} from "@athene-x/ui/components/tabs"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/Tabs",
  component: Tabs,
} satisfies Meta<typeof Tabs>

export default meta
type Story = StoryObj<typeof meta>

const Glyph = () => (
  <IconPlaceholder
    lucide="SearchIcon"
    tabler="IconSearch"
    hugeicons="SearchIcon"
    phosphor="MagnifyingGlassIcon"
    remixicon="RiSearchLine"
  />
)

export const ManualActivation: Story = {
  render: () => (
    <Tabs defaultValue="details">
      <TabsList aria-label="Customer">
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="invoices" disabled>
          Invoices
        </TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="details">Customer details</TabsContent>
      <TabsContent value="activity">Recent activity</TabsContent>
    </Tabs>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const details = canvas.getByRole("tab", { name: "Details" })
    const invoices = canvas.getByRole("tab", { name: "Invoices" })
    const activity = canvas.getByRole("tab", { name: "Activity" })
    await userEvent.tab()
    await expect(details).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(invoices).toHaveFocus()
    await expect(invoices).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{Enter}")
    await expect(details).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{ArrowRight}")
    await expect(activity).toHaveFocus()
    await expect(details).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{Enter}")
    await expect(activity).toHaveAttribute("aria-selected", "true")
    const panel = canvas.getByRole("tabpanel", { name: "Activity" })
    await expect(panel).toHaveTextContent("Recent activity")
    await expect(activity).toHaveAttribute("aria-controls", panel.id)
  }),
}

export const PersistentPanel: Story = {
  render: () => (
    <Tabs defaultValue="draft">
      <TabsList aria-label="Workspace">
        <TabsTrigger value="draft">Draft</TabsTrigger>
        <TabsTrigger value="history">History</TabsTrigger>
      </TabsList>
      <TabsContent value="draft" keepMounted>
        <Input aria-label="Draft name" />
      </TabsContent>
      <TabsContent value="history">No changes yet.</TabsContent>
    </Tabs>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Draft name" })
    await userEvent.type(input, "Handover")
    await userEvent.click(canvas.getByRole("tab", { name: "History" }))
    await waitFor(() => expect(input).not.toBeVisible())
    await userEvent.click(canvas.getByRole("tab", { name: "Draft" }))
    await expect(input).toHaveValue("Handover")
  }),
}

export const Vertical: Story = {
  render: () => (
    <Direction direction="rtl" className="w-72">
      <Tabs orientation="vertical" defaultValue="profile">
        <TabsList variant="line" aria-label="الحساب" activateOnFocus>
          <TabsTrigger value="profile">الملف الشخصي</TabsTrigger>
          <TabsTrigger value="privacy">الخصوصية</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">إعدادات الملف الشخصي</TabsContent>
        <TabsContent value="privacy">إعدادات الخصوصية</TabsContent>
      </Tabs>
    </Direction>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const list = canvas.getByRole("tablist")
    await expect(list).toHaveAttribute("aria-orientation", "vertical")
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await userEvent.tab()
    await userEvent.keyboard("{ArrowDown}")
    const privacy = canvas.getByRole("tab", { name: "الخصوصية" })
    await expect(privacy).toHaveFocus()
    await expect(privacy).toHaveAttribute("aria-selected", "true")
    await expect(getComputedStyle(privacy, "::after").width).toBe("2px")
  }),
}

export const Large: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {(["default", "lg"] as const).map((size) => (
        <Tabs key={size} defaultValue="profile">
          <TabsList size={size} aria-label={`Account ${size}`}>
            <TabsTrigger value="profile">
              <Glyph />
              Profile {size}
            </TabsTrigger>
            <TabsTrigger value="security">Security {size}</TabsTrigger>
          </TabsList>
          <TabsContent value="profile">Profile settings</TabsContent>
          <TabsContent value="security">Security settings</TabsContent>
        </Tabs>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [normal, large] = canvas.getAllByRole("tablist")
    const height = (element: Element) => element.getBoundingClientRect().height
    await expect(height(normal!)).toBe(32)
    await expect(height(large!)).toBe(36)
    const tab = canvas.getByRole("tab", { name: "Profile lg" })
    await expect(height(tab)).toBeGreaterThan(
      height(canvas.getByRole("tab", { name: "Profile default" }))
    )
    await expect(large).not.toHaveAttribute("data-size")
    await expect(large).not.toHaveAttribute("size")
    const icon = tab.querySelector("svg")!
    await expect(icon.getBoundingClientRect().width).toBe(16)
    await expect(getComputedStyle(icon).pointerEvents).toBe("none")
  }),
}

export const LargeRightToLeft: Story = {
  render: () => (
    <Direction direction="rtl" className="w-72">
      <Tabs defaultValue="profile">
        <TabsList size="lg" aria-label="الحساب">
          <TabsTrigger value="profile">الملف الشخصي</TabsTrigger>
          <TabsTrigger value="privacy">الخصوصية</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">إعدادات الملف الشخصي</TabsContent>
        <TabsContent value="privacy">إعدادات الخصوصية</TabsContent>
      </Tabs>
    </Direction>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const list = canvas.getByRole("tablist")
    await expect(list.getBoundingClientRect().height).toBe(36)
    const [first, second] = canvas.getAllByRole("tab")
    await expect(first!.getBoundingClientRect().left).toBeGreaterThan(
      second!.getBoundingClientRect().left
    )
  }),
}

const steps = ["cart", "shipping", "payment"] as const

const onValueChange = fn()

export const Controlled: Story = {
  beforeEach: () => {
    onValueChange.mockClear()
    return spyOnConsole()
  },
  render: function ControlledTabs() {
    const [step, setStep] = useState<(typeof steps)[number]>("cart")
    const next = steps[steps.indexOf(step) + 1]
    return (
      <Tabs
        value={step}
        onValueChange={(value) => {
          setStep(value as (typeof steps)[number])
          onValueChange(value)
        }}
      >
        <TabsList aria-label="Checkout">
          <TabsTrigger value="cart">Cart</TabsTrigger>
          <TabsTrigger value="shipping">Shipping</TabsTrigger>
          <TabsTrigger value="payment">Payment</TabsTrigger>
        </TabsList>
        {steps.map((value) => (
          <TabsContent
            key={value}
            value={value}
            className="flex flex-col gap-3"
          >
            <p>Step: {value}</p>
            <Button
              className="self-start"
              disabled={!next}
              onClick={() => next && setStep(next)}
            >
              Continue
            </Button>
          </TabsContent>
        ))}
      </Tabs>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const shipping = canvas.getByRole("tab", { name: "Shipping" })
    await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
    await expect(shipping).toHaveAttribute("aria-selected", "true")
    await expect(
      await canvas.findByRole("tabpanel", { name: "Shipping" })
    ).toHaveTextContent("Step: shipping")
    await waitFor(() => expect(canvas.getAllByRole("tabpanel")).toHaveLength(1))
    await expect(onValueChange).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole("tab", { name: "Payment" }))
    await expect(onValueChange).toHaveBeenCalledWith("payment")
    await waitFor(() => expect(canvas.getAllByRole("tabpanel")).toHaveLength(1))
    await expect(
      canvas.getByRole("button", { name: "Continue" })
    ).toBeDisabled()
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

export const KeyboardNavigation: Story = {
  render: () => (
    <Tabs defaultValue="inbox">
      <TabsList aria-label="Mail" activateOnFocus>
        <TabsTrigger value="inbox">Inbox</TabsTrigger>
        <TabsTrigger value="sent">Sent</TabsTrigger>
        <TabsTrigger value="archive">Archive</TabsTrigger>
      </TabsList>
      <TabsContent value="inbox">No new mail.</TabsContent>
      <TabsContent value="sent">Nothing sent today.</TabsContent>
      <TabsContent value="archive">Archive is empty.</TabsContent>
    </Tabs>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const inbox = canvas.getByRole("tab", { name: "Inbox" })
    const sent = canvas.getByRole("tab", { name: "Sent" })
    const archive = canvas.getByRole("tab", { name: "Archive" })
    await userEvent.tab()
    await expect(inbox).toHaveFocus()
    await expect(getComputedStyle(inbox).boxShadow).not.toBe("none")
    await userEvent.keyboard("{ArrowLeft}")
    await expect(archive).toHaveFocus()
    await expect(archive).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{Home}")
    await expect(inbox).toHaveFocus()
    await expect(inbox).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{End}")
    await expect(archive).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(inbox).toHaveFocus()
    await expect(sent).toHaveAttribute("aria-selected", "false")
    // One tab stop for the list, then the panel so its text is reachable.
    await userEvent.tab()
    const panel = canvas.getByRole("tabpanel", { name: "Inbox" })
    await expect(panel).toHaveFocus()
    await expect(panel).toHaveAttribute("tabindex", "0")
    await userEvent.tab({ shift: true })
    await expect(inbox).toHaveFocus()
  }),
}

export const DisabledFallback: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Tabs>
        <TabsList aria-label="Report">
          <TabsTrigger value="summary" disabled>
            Summary
          </TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>
        <TabsContent value="summary">Summary is unavailable.</TabsContent>
        <TabsContent value="details">Detailed report</TabsContent>
      </Tabs>
      <Tabs defaultValue={null}>
        <TabsList aria-label="Filters">
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="closed">Closed</TabsTrigger>
        </TabsList>
        <TabsContent value="open">Open items</TabsContent>
        <TabsContent value="closed">Closed items</TabsContent>
      </Tabs>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const summary = canvas.getByRole("tab", { name: "Summary" })
    const details = canvas.getByRole("tab", { name: "Details" })
    await expect(summary).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(summary).opacity).toBe("0.5")
    // A pointer does not reach it (user-event refuses the click), so the
    // keyboard is what could select it.
    await expect(getComputedStyle(summary).pointerEvents).toBe("none")
    await expect(userEvent.click(summary)).rejects.toThrow("pointer-events")
    await expect(details).toHaveAttribute("aria-selected", "true")
    await expect(canvas.getAllByRole("tabpanel")).toHaveLength(1)
    summary.focus()
    await expect(summary).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(details).toHaveAttribute("aria-selected", "true")
    const open = canvas.getByRole("tab", { name: "Open" })
    const closed = canvas.getByRole("tab", { name: "Closed" })
    await expect(open).toHaveAttribute("aria-selected", "false")
    await expect(closed).toHaveAttribute("aria-selected", "false")
    await userEvent.click(closed)
    await expect(closed).toHaveAttribute("aria-selected", "true")
    await expect(canvas.getAllByRole("tabpanel")).toHaveLength(2)
  }),
}

export const InCard: Story = {
  render: () => (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Order 1042</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="items">
          <TabsList aria-label="Order" className="w-full">
            <TabsTrigger value="items">
              Items
              <Badge>3</Badge>
            </TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>
          <TabsContent value="items">
            <ul className="list-disc ps-5">
              <li>Keyboard</li>
              <li>Mouse</li>
            </ul>
          </TabsContent>
          <TabsContent value="notes">Leave at the front desk.</TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const items = canvas.getByRole("tab", { name: "Items 3" })
    const notes = canvas.getByRole("tab", { name: "Notes" })
    const list = canvas.getByRole("tablist")
    const root = list.closest<HTMLElement>("[data-slot=tabs]")!
    await expect(list.getBoundingClientRect().width).toBe(
      root.getBoundingClientRect().width
    )
    await expect(items.getBoundingClientRect().width).toBeCloseTo(
      notes.getBoundingClientRect().width,
      0
    )
    await expect(
      canvas.getByRole("tabpanel", { name: "Items 3" }).getBoundingClientRect()
        .width
    ).toBe(root.getBoundingClientRect().width)
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="flex w-96 flex-col gap-4">
      {(["horizontal", "vertical"] as const).flatMap((orientation) =>
        (["default", "line"] as const).flatMap((variant) =>
          (["default", "lg"] as const).map((size) => (
            <Tabs
              key={`${orientation}-${variant}-${size}`}
              orientation={orientation}
              defaultValue="a"
            >
              <TabsList
                variant={variant}
                size={size}
                aria-label={`${orientation} ${variant} ${size}`}
              >
                <TabsTrigger value="a">
                  <Glyph />
                  {variant} {size}
                </TabsTrigger>
                <TabsTrigger value="b">Other</TabsTrigger>
              </TabsList>
              <TabsContent value="a">Panel</TabsContent>
              <TabsContent value="b">Other panel</TabsContent>
            </Tabs>
          ))
        )
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: tabs Tabs tabsListVariants TabsList TabsTrigger TabsContent
function UpstreamTabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "cn-tabs group/tabs flex data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const upstreamTabsListVariants = cva(
  "cn-tabs-list group/tabs-list inline-flex w-fit items-center justify-center text-muted-foreground group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col",
  {
    variants: {
      variant: {
        default: "cn-tabs-list-variant-default bg-muted",
        line: "cn-tabs-list-variant-line gap-1 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function UpstreamTabsList({
  className,
  variant = "default",
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof upstreamTabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(upstreamTabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function UpstreamTabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "cn-tabs-trigger relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent",
        "data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground",
        "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function UpstreamTabsContent({
  className,
  ...props
}: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("cn-tabs-content flex-1 outline-none", className)}
      {...props}
    />
  )
}
// end upstream-replica

const OURS = {
  Root: Tabs,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
}
const THEIRS = {
  Root: UpstreamTabs,
  List: UpstreamTabsList,
  Trigger: UpstreamTabsTrigger,
  Content: UpstreamTabsContent,
}

/** Attributes per element, with the generated ids left out. */
const attributes = (root: HTMLElement) =>
  [...root.querySelectorAll("*")].map((part) =>
    Object.fromEntries(
      [...part.attributes].map(({ name, value }) => [
        name,
        ["id", "aria-controls", "aria-labelledby"].includes(name) ? "" : value,
      ])
    )
  )

/**
 * Upstream's props only: both list variants, icons, a disabled tab, a full
 * width list and the vertical tabs, which differ by the orientation Base UI
 * now receives.
 */
export const TabsMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="grid w-96 gap-4"
        >
          {(["default", "line"] as const).map((variant) => (
            <parts.Root key={variant} defaultValue="a">
              <parts.List variant={variant} aria-label={`${variant} ${index}`}>
                <parts.Trigger value="a">
                  <Glyph />
                  First
                </parts.Trigger>
                <parts.Trigger value="b" disabled>
                  Second
                </parts.Trigger>
              </parts.List>
              <parts.Content value="a">Panel</parts.Content>
            </parts.Root>
          ))}
          <parts.Root defaultValue="a">
            <parts.List className="w-full" aria-label={`full ${index}`}>
              <parts.Trigger value="a">First</parts.Trigger>
              <parts.Trigger value="b">Second</parts.Trigger>
            </parts.List>
          </parts.Root>
          <parts.Root
            data-testid="vertical"
            orientation="vertical"
            defaultValue="a"
          >
            <parts.List aria-label={`vertical ${index}`}>
              <parts.Trigger value="a">First</parts.Trigger>
              <parts.Trigger value="b">Second</parts.Trigger>
            </parts.List>
            <parts.Content value="a">Panel</parts.Content>
          </parts.Root>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const mine = attributes(ours)
    const upstreams = attributes(theirs)
    await expect(mine.length).toBe(upstreams.length)
    const differing = mine.flatMap((part, at) => {
      const other = upstreams[at]!
      return Object.keys({ ...part, ...other })
        .filter((name) => name !== "aria-label" && part[name] !== other[name])
        .map((name) => `${part["data-slot"]} ${name}=${part[name]}`)
    })
    // Only the vertical tabs differ, only by what Base UI sets from
    // `orientation`.
    // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
    await expect(differing.sort()).toEqual([
      "tabs-content data-orientation=vertical",
      "tabs-list aria-orientation=vertical",
      "tabs-list data-orientation=vertical",
      "tabs-trigger data-orientation=vertical",
      "tabs-trigger data-orientation=vertical",
    ])
  },
}

/**
 * In every style, `size="lg"` is one spacing unit higher than upstream's list
 * in both variants, a vertical list keeps its height, and a caller's height
 * under the same variant wins.
 */
export const TabsSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-96 gap-2">
      {(["default", "line"] as const).map((variant) => (
        <div key={variant} className="grid gap-2">
          {(
            [
              ["replica", UpstreamTabsList, {}],
              ["bare", TabsList, {}],
              ["default", TabsList, { size: "default" }],
              ["lg", TabsList, { size: "lg" }],
              [
                "caller",
                TabsList,
                { size: "lg", className: "group-data-horizontal/tabs:h-14" },
              ],
            ] as const
          ).map(([id, List, props]) => (
            <Tabs key={id} defaultValue="a">
              <List
                {...props}
                variant={variant}
                data-testid={`${variant}-${id}`}
                aria-label={`${variant} ${id}`}
              >
                <TabsTrigger value="a">{id}</TabsTrigger>
              </List>
            </Tabs>
          ))}
        </div>
      ))}
      {([undefined, "lg"] as const).map((size) => (
        <Tabs key={String(size)} orientation="vertical" defaultValue="a">
          <TabsList
            size={size}
            data-testid={`vertical-${size}`}
            aria-label={`vertical ${size}`}
          >
            <TabsTrigger value="a">First</TabsTrigger>
            <TabsTrigger value="b">Second</TabsTrigger>
          </TabsList>
        </Tabs>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const height = (id: string) =>
      canvas.getByTestId(id).getBoundingClientRect().height
    for (const variant of ["default", "line"]) {
      const replica = height(`${variant}-replica`)
      await expect(replica).toBeGreaterThan(0)
      await expect(height(`${variant}-bare`)).toBe(replica)
      await expect(height(`${variant}-default`)).toBe(replica)
      await expect(height(`${variant}-lg`)).toBe(replica + 4)
      await expect(height(`${variant}-caller`)).toBe(56)
    }
    await expect(height("vertical-lg")).toBe(height("vertical-undefined"))
    await expect(tabsListVariants()).toBe(upstreamTabsListVariants())
    await expect(tabsListVariants({ size: "lg" })).not.toBe(tabsListVariants())
  },
}
