import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@athene-x/ui/components/accordion"
import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  silenceWarnings,
  snapshot,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/Accordion",
  component: Accordion,
} satisfies Meta<typeof Accordion>

export default meta
type Story = StoryObj<typeof meta>

const slot = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot=${name}]`)!

/** The trigger's indicator icon that is shown (upstream swaps two). */
const shownIcon = (trigger: HTMLElement) =>
  [...trigger.querySelectorAll("[data-slot=accordion-trigger-icon]")].filter(
    (icon) => getComputedStyle(icon).display !== "none"
  )

function Questions() {
  return (
    <>
      <AccordionItem value="theme">
        <AccordionTrigger headingLevel={2}>
          Where can I change the theme?
        </AccordionTrigger>
        <AccordionContent>
          Use the Theme dropdown in the header.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="mode">
        <AccordionTrigger headingLevel={2}>
          Where can I change dark mode?
        </AccordionTrigger>
        <AccordionContent>
          Use the Dark mode switch in the header.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="admin" disabled>
        <AccordionTrigger headingLevel={2}>
          Can I change the workspace default?
        </AccordionTrigger>
        <AccordionContent>Ask the workspace administrator.</AccordionContent>
      </AccordionItem>
    </>
  )
}

export const Single: Story = {
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const theme = canvas.getByRole("button", {
      name: "Where can I change the theme?",
    })
    const mode = canvas.getByRole("button", {
      name: "Where can I change dark mode?",
    })
    const disabled = canvas.getByRole("button", {
      name: "Can I change the workspace default?",
    })
    await expect(theme.closest("h2")).not.toBeNull()
    await userEvent.tab()
    await expect(theme).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(theme).toHaveAttribute("aria-expanded", "true")
    await userEvent.tab()
    await expect(mode).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(theme).toHaveAttribute("aria-expanded", "false")
    const panel = await canvas.findByRole("region", {
      name: "Where can I change dark mode?",
    })
    await expect(mode).toHaveAttribute("aria-controls", panel.id)
    await waitFor(() =>
      expect(panel.getBoundingClientRect().height).toBeGreaterThan(20)
    )
    await expect(disabled).toBeDisabled()
  }),
}

export const Multiple: Story = {
  args: { multiple: true, defaultValue: ["theme"], appearance: "plain" },
  render: (args) => (
    <Accordion {...args}>
      <Questions />
    </Accordion>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(
      canvas.getByRole("region", { name: "Where can I change the theme?" })
    ).toBeVisible()
    await userEvent.click(
      canvas.getByRole("button", { name: "Where can I change dark mode?" })
    )
    await expect(canvas.getAllByRole("region")).toHaveLength(2)
  }),
}

const onValueChange = fn()

export const Controlled: Story = {
  beforeEach: () => {
    onValueChange.mockClear()
    return spyOnConsole()
  },
  render: function ControlledAccordion(args) {
    const [value, setValue] = useState<string[]>([])
    return (
      <div className="flex max-w-sm flex-col gap-3">
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setValue(["theme", "mode", "admin"])}
          >
            Expand all
          </Button>
          <Button variant="outline" size="sm" onClick={() => setValue([])}>
            Collapse all
          </Button>
        </div>
        <Accordion
          {...args}
          multiple
          value={value}
          onValueChange={(next) => {
            setValue(next as string[])
            onValueChange(next)
          }}
        >
          <Questions />
        </Accordion>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const theme = canvas.getByRole("button", {
      name: "Where can I change the theme?",
    })
    const [down, up] = theme.querySelectorAll(
      "[data-slot=accordion-trigger-icon]"
    )
    await expect(canvas.queryAllByRole("region")).toHaveLength(0)
    await expect(shownIcon(theme)).toEqual([down])
    await userEvent.click(canvas.getByRole("button", { name: "Expand all" }))
    // The disabled item opens too: `disabled` blocks interaction, not state.
    await expect(canvas.getAllByRole("region")).toHaveLength(3)
    await expect(theme).toHaveAttribute("aria-expanded", "true")
    await expect(shownIcon(theme)).toEqual([up])
    await expect(onValueChange).not.toHaveBeenCalled()
    await userEvent.click(theme)
    await expect(onValueChange).toHaveBeenCalledWith(["mode", "admin"])
    await waitFor(() => expect(canvas.getAllByRole("region")).toHaveLength(2))
    await userEvent.click(canvas.getByRole("button", { name: "Collapse all" }))
    await waitFor(() => expect(canvas.queryAllByRole("region")).toHaveLength(0))
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

export const Disabled: Story = {
  args: { disabled: true, defaultValue: ["theme"] },
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const triggers = canvas.getAllByRole("button")
    await expect(triggers).toHaveLength(3)
    for (const trigger of triggers) {
      // Base UI disables the button itself, so upstream's `aria-disabled:`
      // classes do not apply; the look is left as upstream's.
      await expect(trigger).toBeDisabled()
      await expect(trigger).toHaveAttribute("data-disabled")
    }
    await expect(canvas.getAllByRole("region")).toHaveLength(1)
    await userEvent.click(triggers[1]!)
    await expect(triggers[1]).toHaveAttribute("aria-expanded", "false")
    await expect(canvas.getAllByRole("region")).toHaveLength(1)
  }),
}

const longQuestion =
  "เมื่อผู้ใช้ส่งคำขอเปลี่ยนแปลงข้อมูลส่วนตัวหลังจากเอกสารได้รับการอนุมัติแล้ว ระบบจะดำเนินการอย่างไรและใครเป็นผู้รับผิดชอบ"
const longAnswer =
  "ระบบจะสร้างคำขอใหม่และส่งต่อให้ผู้ตรวจสอบตามลำดับที่กำหนดไว้ในนโยบายของพื้นที่ทำงาน ผู้ขอจะได้รับการแจ้งเตือนทุกครั้งที่สถานะเปลี่ยน อ่านเพิ่มเติมได้ที่ "

export const LongContent: Story = {
  render: () => (
    <div className="w-60">
      <Accordion defaultValue={["long"]} appearance="outline">
        <AccordionItem value="long">
          <AccordionTrigger>{longQuestion}</AccordionTrigger>
          <AccordionContent>
            {longAnswer}
            <a href="#policy">นโยบายการเปลี่ยนแปลงข้อมูล</a>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="empty">
          <AccordionTrigger>ไม่มีรายละเอียด</AccordionTrigger>
          <AccordionContent />
        </AccordionItem>
      </Accordion>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: longQuestion })
    const root = trigger.closest<HTMLElement>("[data-slot=accordion]")!
    await expect(trigger.getBoundingClientRect().height).toBeGreaterThan(36)
    await expect(trigger.scrollWidth).toBe(trigger.clientWidth)
    await expect(root.getBoundingClientRect().width).toBe(240)
    const [icon] = shownIcon(trigger)
    await expect(icon!.getBoundingClientRect().width).toBe(16)
    await expect(icon!.getBoundingClientRect().right).toBeLessThanOrEqual(
      root.getBoundingClientRect().right
    )
    const region = canvas.getByRole("region", { name: longQuestion })
    await expect(region.scrollWidth).toBe(region.clientWidth)
    const link = canvas.getByRole("link", { name: "นโยบายการเปลี่ยนแปลงข้อมูล" })
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline")
    await userEvent.click(canvas.getByRole("button", { name: "ไม่มีรายละเอียด" }))
    const empty = await canvas.findByRole("region", { name: "ไม่มีรายละเอียด" })
    await waitFor(() => expect(empty.getBoundingClientRect().height).toBe(10))
  }),
}

export const KeepMounted: Story = {
  args: { keepMounted: true },
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const panels = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=accordion-content]"
    )
    await expect(panels).toHaveLength(3)
    for (const panel of panels) {
      await expect(panel).toHaveAttribute("hidden")
      await expect(panel).not.toBeVisible()
    }
    await expect(canvas.queryAllByRole("region")).toHaveLength(0)
    const theme = canvas.getByRole("button", {
      name: "Where can I change the theme?",
    })
    await userEvent.click(theme)
    await expect(panels[0]).not.toHaveAttribute("hidden")
    await expect(theme).toHaveAttribute("aria-controls", panels[0]!.id)
    await userEvent.click(theme)
    await waitFor(() => expect(panels[0]).toHaveAttribute("hidden"))
  }),
}

export const HiddenUntilFound: Story = {
  args: { hiddenUntilFound: true },
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const panels = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=accordion-content]"
    )
    await expect(panels).toHaveLength(3)
    for (const panel of panels) {
      await expect(panel).toHaveAttribute("hidden", "until-found")
    }
    await userEvent.click(
      canvas.getByRole("button", { name: "Where can I change dark mode?" })
    )
    await expect(panels[1]).not.toHaveAttribute("hidden")
    await expect(
      canvas.getByRole("region", { name: "Where can I change dark mode?" })
    ).toHaveTextContent("Use the Dark mode switch in the header.")
  }),
}

export const MisusedKeepMounted: Story = {
  beforeEach: silenceWarnings,
  render: () => (
    <Accordion hiddenUntilFound className="max-w-sm">
      <AccordionItem value="terms">
        <AccordionTrigger>Terms</AccordionTrigger>
        <AccordionContent keepMounted={false}>
          The service is provided as is.
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("keepMounted={false}")
      )
    )
    await expect(slot(canvasElement, "accordion-content")).toHaveAttribute(
      "hidden",
      "until-found"
    )
  }),
}

export const InCard: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Billing</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion defaultValue={["invoices"]}>
          <AccordionItem value="invoices">
            <AccordionTrigger>
              Invoices
              <Badge className="ms-auto">3</Badge>
            </AccordionTrigger>
            <AccordionContent>
              Three invoices are waiting for approval.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="receipts">
            <AccordionTrigger headingLevel={4}>Receipts</AccordionTrigger>
            <AccordionContent>No receipts yet.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const invoices = canvas.getByRole("button", { name: "Invoices 3" })
    const receipts = canvas.getByRole("button", { name: "Receipts" })
    // Without the prop the heading is Base UI's.
    await expect(invoices.closest("h3")).not.toBeNull()
    await expect(receipts.closest("h4")).not.toBeNull()
    await expect(receipts.closest("h3")).toBeNull()
    await expect(receipts).not.toHaveAttribute("headingLevel")
    const root = invoices.closest<HTMLElement>("[data-slot=accordion]")!
    await expect(getComputedStyle(root).borderTopWidth).toBe("0px")
    const items = root.querySelectorAll<HTMLElement>(
      "[data-slot=accordion-item]"
    )
    await expect(getComputedStyle(items[0]!).borderBottomWidth).toBe("1px")
    await expect(getComputedStyle(items[1]!).borderBottomWidth).toBe("0px")
    const badge = slot(invoices, "badge")
    const [icon] = shownIcon(invoices)
    await expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(
      icon!.getBoundingClientRect().left
    )
  }),
}

const Glyph = () => (
  <IconPlaceholder
    lucide="SearchIcon"
    tabler="IconSearch"
    hugeicons="SearchIcon"
    phosphor="MagnifyingGlassIcon"
    remixicon="RiSearchLine"
  />
)

export const Matrix: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      {(["plain", "outline"] as const).map((appearance) => (
        <Accordion
          key={appearance}
          appearance={appearance}
          defaultValue={["open"]}
        >
          <AccordionItem value="open">
            <AccordionTrigger headingLevel={2}>
              <Glyph />
              {appearance} open
            </AccordionTrigger>
            <AccordionContent>Panel of the open item.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="closed">
            <AccordionTrigger headingLevel={2}>
              {appearance} closed
            </AccordionTrigger>
            <AccordionContent>Hidden.</AccordionContent>
          </AccordionItem>
        </Accordion>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: accordion Accordion AccordionItem AccordionTrigger AccordionContent
function UpstreamAccordion({
  className,
  ...props
}: AccordionPrimitive.Root.Props) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn("cn-accordion flex w-full flex-col", className)}
      {...props}
    />
  )
}

function UpstreamAccordionItem({
  className,
  ...props
}: AccordionPrimitive.Item.Props) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("cn-accordion-item", className)}
      {...props}
    />
  )
}

function UpstreamAccordionTrigger({
  className,
  children,
  ...props
}: AccordionPrimitive.Trigger.Props) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "cn-accordion-trigger group/accordion-trigger relative flex flex-1 items-start justify-between border border-transparent transition-all outline-none aria-disabled:pointer-events-none aria-disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
        <IconPlaceholder
          lucide="ChevronDownIcon"
          tabler="IconChevronDown"
          data-slot="accordion-trigger-icon"
          hugeicons="ArrowDown01Icon"
          phosphor="CaretDownIcon"
          remixicon="RiArrowDownSLine"
          className="cn-accordion-trigger-icon pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden"
        />
        <IconPlaceholder
          lucide="ChevronUpIcon"
          tabler="IconChevronUp"
          data-slot="accordion-trigger-icon"
          hugeicons="ArrowUp01Icon"
          phosphor="CaretUpIcon"
          remixicon="RiArrowUpSLine"
          className="cn-accordion-trigger-icon pointer-events-none hidden shrink-0 group-aria-expanded/accordion-trigger:inline"
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

function UpstreamAccordionContent({
  className,
  children,
  ...props
}: AccordionPrimitive.Panel.Props) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className="cn-accordion-content overflow-hidden"
      {...props}
    >
      <div
        className={cn(
          "cn-accordion-content-inner h-(--accordion-panel-height) data-ending-style:h-0 data-starting-style:h-0 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
          className
        )}
      >
        {children}
      </div>
    </AccordionPrimitive.Panel>
  )
}
// end upstream-replica

const OURS = {
  Root: Accordion,
  Item: AccordionItem,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
}
const THEIRS = {
  Root: UpstreamAccordion,
  Item: UpstreamAccordionItem,
  Trigger: UpstreamAccordionTrigger,
  Content: UpstreamAccordionContent,
}

/**
 * Upstream's props only: the basic list, `multiple`, a disabled item, the
 * examples' bordered items and the accordion in a Card.
 */
export const AccordionMatchesUpstream: Story = {
  render: () => (
    // Both copies in one cell: a hidden icon's box is (0, 0), which is only
    // the same relative box when the two roots share an origin.
    <div className="grid">
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="col-start-1 row-start-1 grid w-80 content-start gap-4"
        >
          <parts.Root defaultValue={["a"]} className="max-w-lg">
            <parts.Item value="a">
              <parts.Trigger>Open item</parts.Trigger>
              {/* Not a region: two copies would be two landmarks of one name. */}
              <parts.Content role="group">
                <p>
                  Read <a href="#more">more</a>.
                </p>
                <p>Second paragraph.</p>
              </parts.Content>
            </parts.Item>
            <parts.Item value="b" disabled>
              <parts.Trigger>Disabled item</parts.Trigger>
              <parts.Content>Hidden.</parts.Content>
            </parts.Item>
          </parts.Root>
          <parts.Root multiple className="gap-2">
            <parts.Item value="c" className="rounded-lg border">
              <parts.Trigger className="px-4 text-sm">Bordered</parts.Trigger>
              <parts.Content>Hidden.</parts.Content>
            </parts.Item>
          </parts.Root>
          <Card>
            <CardContent>
              <parts.Root>
                <parts.Item value="d">
                  <parts.Trigger>In a card</parts.Trigger>
                  <parts.Content>Hidden.</parts.Content>
                </parts.Item>
              </parts.Root>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    // The open panel's height arrives after mount.
    await waitFor(() =>
      expect(ours.getBoundingClientRect().height).toBe(
        theirs.getBoundingClientRect().height
      )
    )
    await waitFor(() => expectSameSnapshot(snapshot(ours), snapshot(theirs)))
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("*")].map((part) =>
        [...part.attributes]
          .map(({ name, value }) =>
            // Generated ids differ between the two copies.
            ["id", "aria-controls", "aria-labelledby"].includes(name)
              ? name
              : `${name}=${value}`
          )
          .join(" ")
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}

/**
 * In every style, `outline` adds the card's radius and padding and a border on
 * the root only; no prop is upstream's; the caller's classes win.
 */
export const AccordionAppearanceInEveryStyle: Story = {
  render: () => {
    const item = (
      <AccordionItem value="a">
        <AccordionTrigger>Item</AccordionTrigger>
        <AccordionContent>Panel</AccordionContent>
      </AccordionItem>
    )
    return (
      <div className="grid w-72 gap-2">
        <Card data-testid="card">card</Card>
        <UpstreamAccordion data-testid="replica">
          <UpstreamAccordionItem value="a">
            <UpstreamAccordionTrigger>Item</UpstreamAccordionTrigger>
          </UpstreamAccordionItem>
        </UpstreamAccordion>
        <Accordion data-testid="bare">{item}</Accordion>
        <Accordion data-testid="plain" appearance="plain">
          {item}
        </Accordion>
        <Accordion data-testid="outline" appearance="outline">
          {item}
        </Accordion>
        <Accordion
          data-testid="caller"
          appearance="outline"
          className="rounded-none border-0 p-0"
        >
          {item}
        </Accordion>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const look = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return {
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
        paddingTop: style.paddingTop,
        border: style.borderTopWidth,
        radius: style.borderTopLeftRadius,
      }
    }
    const card = getComputedStyle(canvas.getByTestId("card"))
    // The card pads its ends with --card-spacing.
    const spacing = card.paddingTop
    await expect(Number.parseFloat(spacing)).toBeGreaterThan(0)
    const replica = look("replica")
    await expect(look("bare")).toEqual(replica)
    await expect(look("plain")).toEqual(replica)
    await expect(look("outline")).toEqual({
      paddingLeft: spacing,
      paddingRight: spacing,
      paddingTop: "0px",
      border: "1px",
      radius: card.borderTopLeftRadius,
    })
    await expect(look("caller")).toEqual({
      paddingLeft: "0px",
      paddingRight: "0px",
      paddingTop: "0px",
      border: "0px",
      radius: "0px",
    })
    // The item and the trigger are untouched by the root's appearance.
    const inner = (id: string) =>
      ["accordion-item", "accordion-trigger"].map((name) => {
        const style = getComputedStyle(slot(canvas.getByTestId(id), name))
        return [style.padding, style.borderWidth, style.borderRadius]
      })
    await expect(inner("outline")).toEqual(inner("bare"))
    await expect(canvas.getByTestId("outline")).toHaveAttribute(
      "data-appearance",
      "outline"
    )
    await expect(canvas.getByTestId("bare")).not.toHaveAttribute(
      "data-appearance"
    )
    await expect(canvas.getByTestId("plain")).not.toHaveAttribute(
      "data-appearance"
    )
  },
}
