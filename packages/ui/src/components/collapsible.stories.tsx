import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"
import { Input } from "@athene-x/ui/components/input"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  silenceWarnings,
  snapshot,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/Collapsible",
  component: Collapsible,
} satisfies Meta<typeof Collapsible>

export default meta
type Story = StoryObj<typeof meta>

const slot = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot=${name}]`)!

const chevronOf = (trigger: HTMLElement) =>
  trigger.querySelector<SVGElement>(
    ":scope > [data-slot=collapsible-trigger-indicator]"
  )

export const Disclosure: Story = {
  args: { appearance: "outline" },
  render: (args) => (
    <Collapsible {...args} className="w-52 max-w-full">
      <CollapsibleTrigger showIndicator>Contact details</CollapsibleTrigger>
      <CollapsibleContent>
        <Button variant="outline">Edit contact</Button>
      </CollapsibleContent>
    </Collapsible>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Contact details" })
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).not.toHaveAttribute("showIndicator")
    await expect(chevronOf(trigger)).toHaveAttribute("aria-hidden", "true")
    await expect(
      canvas.queryByRole("button", { name: "Edit contact" })
    ).toBeNull()
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const button = await canvas.findByRole("button", { name: "Edit contact" })
    const panel = button.closest("[data-slot=collapsible-content]")!
    await expect(trigger).toHaveAttribute("aria-controls", panel.id)
    await userEvent.tab()
    await expect(button).toHaveFocus()
    await userEvent.click(trigger)
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Edit contact" })).toBeNull()
    )
  }),
}

export const PersistentPanel: Story = {
  render: () => (
    <Collapsible defaultOpen>
      <CollapsibleTrigger render={<Button variant="outline" />}>
        Notes
      </CollapsibleTrigger>
      <CollapsibleContent keepMounted>
        <Input aria-label="Note title" />
      </CollapsibleContent>
    </Collapsible>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Notes" })
    const input = canvas.getByRole("textbox", { name: "Note title" })
    await userEvent.type(input, "Handover")
    await userEvent.click(trigger)
    await waitFor(() => expect(input).not.toBeVisible())
    await userEvent.click(trigger)
    await expect(input).toHaveValue("Handover")
  }),
}

const onOpenChange = fn()

export const Controlled: Story = {
  beforeEach: () => {
    onOpenChange.mockClear()
    return spyOnConsole()
  },
  render: function ControlledCollapsible() {
    const [open, setOpen] = useState(false)
    return (
      <div className="flex w-64 flex-col gap-3">
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Hide filters" : "Show filters"}
        </Button>
        <Collapsible
          appearance="outline"
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            onOpenChange(next)
          }}
        >
          <CollapsibleTrigger showIndicator>Filters</CollapsibleTrigger>
          <CollapsibleContent>Status, owner and due date.</CollapsibleContent>
        </Collapsible>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Filters" })
    const chevron = chevronOf(trigger)!
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(getComputedStyle(chevron).rotate).toBe("none")
    await userEvent.click(canvas.getByRole("button", { name: "Show filters" }))
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(onOpenChange).not.toHaveBeenCalled()
    await waitFor(() => expect(getComputedStyle(chevron).rotate).toBe("180deg"))
    const panel = trigger.nextElementSibling as HTMLElement
    await expect(panel).toHaveAttribute("data-slot", "collapsible-content")
    await userEvent.click(trigger)
    await expect(onOpenChange).toHaveBeenCalledWith(false)
    await expect(
      canvas.getByRole("button", { name: "Show filters" })
    ).toBeVisible()
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

export const InCard: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Shipping address</CardTitle>
      </CardHeader>
      <CardContent>
        <p>123 Example Road, Bangkok 10110</p>
        <Collapsible className="mt-2">
          <CollapsibleTrigger showIndicator>
            Delivery instructions
          </CollapsibleTrigger>
          <CollapsibleContent>
            Leave the parcel with the building reception.
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", {
      name: "Delivery instructions",
    })
    const root = trigger.closest<HTMLElement>("[data-slot=collapsible]")!
    // The indicator makes the trigger a row as wide as its root.
    await expect(trigger.getBoundingClientRect().width).toBe(
      root.getBoundingClientRect().width
    )
    await userEvent.click(trigger)
    const panel = trigger.nextElementSibling as HTMLElement
    await expect(panel.getBoundingClientRect().width).toBe(
      root.getBoundingClientRect().width
    )
  }),
}

const longLabel =
  "เงื่อนไขการคืนสินค้าและการขอเงินคืนสำหรับคำสั่งซื้อที่ชำระผ่านบัตรเครดิตและการโอนเงิน"
const longBody =
  "สินค้าต้องอยู่ในสภาพสมบูรณ์พร้อมบรรจุภัณฑ์เดิม ส่งคืนภายในสิบสี่วันนับจากวันที่ได้รับ เงินคืนจะเข้าบัญชีภายในเจ็ดวันทำการ รหัสอ้างอิง RMA-00000000000000000000000000001"

export const LongContent: Story = {
  render: () => (
    <div className="w-52">
      <Collapsible appearance="outline" defaultOpen>
        <CollapsibleTrigger showIndicator>{longLabel}</CollapsibleTrigger>
        <CollapsibleContent className="wrap-anywhere">
          {longBody}
        </CollapsibleContent>
      </Collapsible>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: longLabel })
    const root = trigger.closest<HTMLElement>("[data-slot=collapsible]")!
    const chevron = chevronOf(trigger)!
    await expect(root.getBoundingClientRect().width).toBe(208)
    await expect(root.scrollWidth).toBe(root.clientWidth)
    await expect(trigger.getBoundingClientRect().height).toBeGreaterThan(36)
    await expect(trigger.scrollWidth).toBe(trigger.clientWidth)
    await expect(chevron.getBoundingClientRect().width).toBe(16)
    await expect(chevron.getBoundingClientRect().right).toBeLessThanOrEqual(
      root.getBoundingClientRect().right
    )
  }),
}

export const HiddenUntilFound: Story = {
  render: () => (
    <Collapsible className="w-64">
      <CollapsibleTrigger showIndicator>Changelog</CollapsibleTrigger>
      <CollapsibleContent hiddenUntilFound>
        Version 2.1 adds dark mode.
      </CollapsibleContent>
    </Collapsible>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Changelog" })
    const panel = trigger.nextElementSibling as HTMLElement
    await expect(panel).toHaveAttribute("hidden", "until-found")
    await expect(panel).not.toBeVisible()
    await expect(trigger).not.toHaveAttribute("aria-controls")
    await userEvent.click(trigger)
    await expect(panel).not.toHaveAttribute("hidden")
    await expect(trigger).toHaveAttribute("aria-controls", panel.id)
    await waitFor(() => expect(panel).toBeVisible())
    await userEvent.click(trigger)
    await waitFor(() => expect(panel).toHaveAttribute("hidden", "until-found"))
    await expect(panel).toBeInTheDocument()
  }),
}

export const MisusedKeepMounted: Story = {
  beforeEach: silenceWarnings,
  render: () => (
    <Collapsible className="w-64">
      <CollapsibleTrigger showIndicator>Terms</CollapsibleTrigger>
      <CollapsibleContent hiddenUntilFound keepMounted={false}>
        The service is provided as is.
      </CollapsibleContent>
    </Collapsible>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("keepMounted={false}")
      )
    )
    await expect(slot(canvasElement, "collapsible-content")).toHaveAttribute(
      "hidden",
      "until-found"
    )
  }),
}

export const DisabledClosed: Story = {
  args: { disabled: true, appearance: "outline" },
  render: (args) => (
    <Collapsible {...args} className="w-64">
      <CollapsibleTrigger showIndicator>Archived items</CollapsibleTrigger>
      <CollapsibleContent>Nothing has been archived.</CollapsibleContent>
    </Collapsible>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Archived items" })
    await expect(trigger).toHaveAttribute("data-disabled")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(trigger)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  }),
}

export const Nested: Story = {
  render: () => (
    <Collapsible appearance="outline" className="w-64">
      <CollapsibleTrigger showIndicator>Advanced</CollapsibleTrigger>
      <CollapsibleContent>
        <p>Rarely needed settings.</p>
        <Collapsible>
          <CollapsibleTrigger showIndicator>Developer</CollapsibleTrigger>
          <CollapsibleContent>Enable verbose logging.</CollapsibleContent>
        </Collapsible>
      </CollapsibleContent>
    </Collapsible>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const outer = canvas.getByRole("button", { name: "Advanced" })
    await userEvent.click(outer)
    const inner = await canvas.findByRole("button", { name: "Developer" })
    const outerPanel = outer.nextElementSibling as HTMLElement
    // The open outer one turns its own chevron only.
    await waitFor(() =>
      expect(getComputedStyle(chevronOf(outer)!).rotate).toBe("180deg")
    )
    await expect(getComputedStyle(chevronOf(inner)!).rotate).toBe("none")
    const closedHeight = outerPanel.getBoundingClientRect().height
    await userEvent.click(inner)
    await expect(inner).toHaveAttribute("aria-expanded", "true")
    const innerPanel = inner.nextElementSibling as HTMLElement
    // The outer panel grows with the inner one instead of clipping it.
    await waitFor(() =>
      expect(outerPanel.getBoundingClientRect().height).toBeGreaterThan(
        closedHeight
      )
    )
    await expect(innerPanel.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      outerPanel.getBoundingClientRect().bottom
    )
    await userEvent.click(outer)
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Developer" })).toBeNull()
    )
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" className="w-64">
      <Collapsible>
        <CollapsibleTrigger showIndicator>
          <span>تفاصيل</span>
        </CollapsibleTrigger>
        <CollapsibleContent>محتوى</CollapsibleContent>
      </Collapsible>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "تفاصيل" })
    const label = trigger.firstElementChild!.getBoundingClientRect()
    const chevron = chevronOf(trigger)!.getBoundingClientRect()
    await expect(chevron.right).toBeLessThanOrEqual(label.left)
    await expect(label.right).toBe(trigger.getBoundingClientRect().right)
  }),
}

/**
 * The `render` element's own children win, so there is no chevron; the
 * trigger's children get one, in a row a `className` on the element does not
 * override.
 */
export const RenderWithOwnChildren: Story = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger
        showIndicator
        render={<Button variant="outline">Own label</Button>}
      />
      <CollapsibleTrigger
        showIndicator
        render={<Button variant="outline" className="justify-start" />}
      >
        Label
      </CollapsibleTrigger>
      <CollapsibleContent>Content.</CollapsibleContent>
    </Collapsible>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const own = canvas.getByRole("button", { name: "Own label" })
    const given = canvas.getByRole("button", { name: "Label" })
    await expect(chevronOf(own)).toBeNull()
    await expect(chevronOf(given)).not.toBeNull()
    const row = getComputedStyle(given)
    await expect(row.display).toBe("flex")
    await expect(row.justifyContent).toBe("space-between")
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-72 gap-4">
      {(["plain", "outline"] as const).flatMap((appearance) =>
        [true, false].map((open) => (
          <Collapsible
            key={`${appearance}-${open}`}
            appearance={appearance}
            defaultOpen={open}
          >
            <CollapsibleTrigger showIndicator>
              {appearance} {open ? "open" : "closed"}
            </CollapsibleTrigger>
            <CollapsibleContent>Content of the panel.</CollapsibleContent>
          </Collapsible>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: collapsible Collapsible CollapsibleTrigger CollapsibleContent
function UpstreamCollapsible({ ...props }: CollapsiblePrimitive.Root.Props) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />
}

function UpstreamCollapsibleTrigger({
  ...props
}: CollapsiblePrimitive.Trigger.Props) {
  return (
    <CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" {...props} />
  )
}

function UpstreamCollapsibleContent({
  ...props
}: CollapsiblePrimitive.Panel.Props) {
  return (
    <CollapsiblePrimitive.Panel data-slot="collapsible-content" {...props} />
  )
}
// end upstream-replica

const OURS = {
  Root: Collapsible,
  Trigger: CollapsibleTrigger,
  Content: CollapsibleContent,
}
const THEIRS = {
  Root: UpstreamCollapsible,
  Trigger: UpstreamCollapsibleTrigger,
  Content: UpstreamCollapsibleContent,
}

/**
 * Upstream's props only, closed and open, with a Button as the trigger as in
 * upstream's examples: the same look and the same attributes.
 */
export const CollapsibleMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="grid w-72 gap-2"
        >
          <parts.Root>
            <parts.Trigger>Closed</parts.Trigger>
            <parts.Content>Hidden.</parts.Content>
          </parts.Root>
          <parts.Root defaultOpen className="rounded-md border p-2">
            <parts.Trigger className="underline">Open</parts.Trigger>
            <parts.Content className="pt-2">Shown.</parts.Content>
          </parts.Root>
          <parts.Root defaultOpen render={<section />}>
            <parts.Trigger render={<Button variant="outline" />}>
              As a button
            </parts.Trigger>
            <parts.Content>Shown.</parts.Content>
          </parts.Root>
          <parts.Root disabled>
            <parts.Trigger render={<Button variant="ghost" size="sm" />}>
              Disabled
            </parts.Trigger>
          </parts.Root>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await waitFor(() => expectSameSnapshot(snapshot(ours), snapshot(theirs)))
    // A snapshot does not see attributes, so compare them too: a stray
    // `class=""` on a part would be a change of upstream's DOM.
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("*")].map((part) =>
        [...part.attributes]
          .map(({ name, value }) =>
            ["id", "aria-controls"].includes(name) ? name : `${name}=${value}`
          )
          .join(" ")
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}

/**
 * In every style: `outline` is the card's border, radius and padding on the
 * root, `showIndicator` lays the trigger out as a row, no prop is upstream's,
 * and the caller's classes win.
 */
export const CollapsibleAppearanceInEveryStyle: Story = {
  render: () => (
    <div className="grid w-72 gap-2">
      <Card data-testid="card">card</Card>
      <div data-testid="start" className="flex justify-start" />
      <UpstreamCollapsible data-testid="replica">
        <UpstreamCollapsibleTrigger>replica</UpstreamCollapsibleTrigger>
      </UpstreamCollapsible>
      <Collapsible data-testid="bare">
        <CollapsibleTrigger>bare</CollapsibleTrigger>
      </Collapsible>
      <Collapsible data-testid="plain" appearance="plain">
        <CollapsibleTrigger showIndicator={false}>plain</CollapsibleTrigger>
      </Collapsible>
      <Collapsible data-testid="outline" appearance="outline">
        <CollapsibleTrigger showIndicator>outline</CollapsibleTrigger>
      </Collapsible>
      <Collapsible
        data-testid="caller"
        appearance="outline"
        className={() => "rounded-none border-0 p-0"}
      >
        <CollapsibleTrigger
          showIndicator
          className="w-auto justify-start [&>svg]:size-3"
        >
          caller
        </CollapsibleTrigger>
      </Collapsible>
    </div>
  ),
  play: async ({ canvas }) => {
    const root = (id: string) => canvas.getByTestId(id)
    const look = (id: string) => {
      const style = getComputedStyle(root(id))
      return {
        padding: style.padding,
        border: style.borderTopWidth,
        radius: style.borderTopLeftRadius,
      }
    }
    const trigger = (id: string) => slot(root(id), "collapsible-trigger")
    const row = (id: string) => {
      const style = getComputedStyle(trigger(id))
      return [style.display, style.justifyContent]
    }
    const card = getComputedStyle(root("card"))
    const spacing = card.paddingTop
    const replica = look("replica")
    await expect(look("bare")).toEqual(replica)
    await expect(look("plain")).toEqual(replica)
    await expect(look("outline")).toEqual({
      padding: spacing,
      border: "1px",
      radius: card.borderTopLeftRadius,
    })
    await expect(look("caller")).toEqual({
      padding: "0px",
      border: "0px",
      radius: "0px",
    })
    await expect(root("outline")).toHaveAttribute("data-appearance", "outline")
    await expect(root("bare")).not.toHaveAttribute("data-appearance")
    await expect(root("plain")).not.toHaveAttribute("data-appearance")

    await expect(row("bare")).toEqual(row("replica"))
    await expect(row("plain")).toEqual(row("replica"))
    await expect(chevronOf(trigger("bare"))).toBeNull()
    await expect(chevronOf(trigger("plain"))).toBeNull()
    await expect(trigger("plain")).not.toHaveAttribute("class")
    await expect(row("outline")).toEqual(["flex", "space-between"])
    await expect(row("caller")[1]).toBe(
      getComputedStyle(canvas.getByTestId("start")).justifyContent
    )

    const chevron = getComputedStyle(chevronOf(trigger("outline"))!)
    // The size upstream's accordion indicator has in the style.
    await expect(["14px", "16px"]).toContain(chevron.width)
    await expect(chevron.color).not.toBe(
      getComputedStyle(trigger("outline")).color
    )
    await expect(getComputedStyle(chevronOf(trigger("caller"))!).width).toBe(
      "12px"
    )
  },
}
