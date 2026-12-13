import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconSearch } from "@tabler/icons-react"
import { cn } from "cn"
import { useState } from "react"
import * as React from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Card } from "@athene-x/ui/components/card"
import {
  Collapsible,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@athene-x/ui/components/trace"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Trace",
  component: Trace,
} satisfies Meta<typeof Trace>

export default meta
type Story = StoryObj<typeof meta>

const statusOf = (row: Element) =>
  row.querySelector<HTMLElement>("[data-slot=trace-status]")

const rowOf = (element: Element) =>
  element.closest<HTMLElement>("[data-slot=trace-line]")!

export const Activity: Story = {
  render: function Example() {
    const [pending, setPending] = useState(true)
    return (
      <div className="grid w-60 gap-2">
        <Trace spacing="sm" appearance="outline" aria-live="polite">
          <TraceLine
            status={pending ? "running" : "complete"}
            runningLabel="กำลังค้นหา"
            completeLabel="ค้นหาแล้ว"
          >
            <TraceIcon>
              <IconSearch />
            </TraceIcon>
            <TraceTitle>ค้นหารายการ</TraceTitle>
          </TraceLine>
          <TraceLine status="error" errorLabel="Failed">
            <TraceTitle>
              ExportCustomerNotificationPreferencesWithoutSpaces
            </TraceTitle>
          </TraceLine>
        </Trace>
        <button type="button" onClick={() => setPending(false)}>
          Complete search
        </button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const running = canvas.getByText("กำลังค้นหา")
    const row = rowOf(running)
    const long = canvas.getByText(/WithoutSpaces/)
    await expect(getComputedStyle(row).fontSize).toBe("14px")
    await expect(row.getBoundingClientRect().right).toBeLessThanOrEqual(
      row.parentElement!.getBoundingClientRect().right
    )
    // The long title is cut short and the status keeps its place in the row.
    await expect(getComputedStyle(long).textOverflow).toBe("ellipsis")
    await expect(
      canvas.getByText("Failed").getBoundingClientRect().right
    ).toBeLessThanOrEqual(row.parentElement!.getBoundingClientRect().right - 12)
    await userEvent.click(
      canvas.getByRole("button", { name: "Complete search" })
    )
    await expect(row).toHaveAttribute("data-status", "complete")
    await expect(statusOf(row)).toHaveTextContent("ค้นหาแล้ว")
    await expect(canvas.queryByText("กำลังค้นหา")).toBeNull()
  }),
}

const openChange = fn()

export const ControlledCollapsible: Story = {
  beforeEach: () => openChange.mockClear(),
  render: function Example() {
    const [open, setOpen] = useState(true)
    return (
      <Trace className="w-60">
        <TraceCollapsible
          open={open}
          onOpenChange={(next, details) => {
            openChange(next, details)
            setOpen(next)
          }}
        >
          {/* A caller without the type cannot add a second chevron. */}
          <TraceCollapsibleTrigger {...({ showIndicator: true } as object)}>
            <TraceLine status="running" runningLabel="Running">
              <TraceIcon>
                <IconSearch />
              </TraceIcon>
              <TraceTitle>Search customers</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <TraceLine status="complete" completeLabel="Complete">
              <TraceTitle>Read the index</TraceTitle>
            </TraceLine>
            <TraceLine>
              <TraceTitle>12 matches</TraceTitle>
            </TraceLine>
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <Collapsible>
          <CollapsibleTrigger showIndicator>Control</CollapsibleTrigger>
        </Collapsible>
      </Trace>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const indicator = (button: HTMLElement) =>
      button.querySelector("[data-slot=collapsible-trigger-indicator]")
    await expect(
      indicator(canvas.getByRole("button", { name: "Control" }))
    ).not.toBeNull()
    const trigger = canvas.getByRole("button", { name: /Search customers/ })
    await expect(indicator(trigger)).toBeNull()
    await expect(trigger).not.toHaveAttribute("showIndicator")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute(
      "data-slot",
      "trace-collapsible-trigger"
    )
    await expect(trigger).toHaveAccessibleName("Search customers Running")
    await expect(
      trigger.querySelector("[data-slot=trace-icon]")
    ).toHaveAttribute("aria-hidden", "true")
    // The trace icon and upstream's chevron, and no second chevron.
    await expect(trigger.querySelectorAll("svg")).toHaveLength(2)
    await expect(canvas.getByText("Complete")).toBeVisible()

    await userEvent.click(trigger)
    await expect(openChange).toHaveBeenLastCalledWith(false, expect.anything())
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await waitFor(() => expect(canvas.queryByText("12 matches")).toBeNull())
    await userEvent.keyboard(" ")
    await expect(openChange).toHaveBeenLastCalledWith(true, expect.anything())
    await expect(canvas.getByText("12 matches")).toBeVisible()
  }),
}

const STATUSES = ["running", "pending", "complete", "error"] as const

const LABELS = {
  runningLabel: "Running",
  pendingLabel: "Pending",
  completeLabel: "Complete",
  errorLabel: "Failed",
}

/** The status text exists only when the label of the current `status` is passed. */
export const StatusOnlyWithLabel: Story = {
  // Upstream's pending row is at 60% opacity, 2.29:1 in nova: hidden from axe,
  // which checks the other statuses in Matrix.
  render: () => (
    <div hidden>
      {STATUSES.map((status) => {
        const own = `${status}Label` as const
        const others = Object.fromEntries(
          Object.entries(LABELS).filter(([name]) => name !== own)
        )
        return (
          <div key={status}>
            <TraceLine
              data-testid={`${status}-own`}
              status={status}
              {...{ [own]: LABELS[own] }}
            >
              <TraceTitle>Step</TraceTitle>
            </TraceLine>
            <TraceLine
              data-testid={`${status}-others`}
              status={status}
              {...others}
            >
              <TraceTitle>Step</TraceTitle>
            </TraceLine>
            <TraceLine data-testid={`${status}-none`} status={status}>
              <TraceTitle>Step</TraceTitle>
            </TraceLine>
          </div>
        )
      })}
      <TraceLine data-testid="no-status" {...LABELS}>
        <TraceTitle>Step</TraceTitle>
      </TraceLine>
      <TraceLine
        data-testid="raw"
        status="error"
        errorLabel="Failed"
        dangerouslySetInnerHTML={{ __html: "<b>raw</b>" }}
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const row = (id: string) => canvas.getByTestId(id)
    for (const status of STATUSES) {
      await expect(statusOf(row(`${status}-own`))).toHaveTextContent(
        LABELS[`${status}Label`]
      )
      await expect(row(`${status}-own`)).toHaveAttribute("data-status", status)
      await expect(statusOf(row(`${status}-others`))).toBeNull()
      await expect(statusOf(row(`${status}-none`))).toBeNull()
    }
    await expect(statusOf(row("no-status"))).toBeNull()
    await expect(row("no-status")).not.toHaveAttribute("data-status")
    for (const name of Object.keys(LABELS)) {
      await expect(row("no-status")).not.toHaveAttribute(name)
    }
    await expect(row("raw").innerHTML).toBe("<b>raw</b>")
  }),
}

/** Without TraceDescription: upstream's colour for it is under axe's contrast. */
export const Matrix: Story = {
  render: () => (
    <div className="grid w-72 gap-4">
      {(["plain", "outline"] as const).flatMap((appearance) =>
        (["default", "sm"] as const).map((spacing) => (
          <Trace
            key={`${appearance}-${spacing}`}
            appearance={appearance}
            spacing={spacing}
          >
            <TraceLine status="running" {...LABELS}>
              <TraceIcon>
                <IconSearch />
              </TraceIcon>
              <TraceTitle>
                {appearance} {spacing}
              </TraceTitle>
            </TraceLine>
            <TraceLine status="complete" {...LABELS}>
              <TraceTitle>Read the index</TraceTitle>
            </TraceLine>
            <TraceLine status="error" {...LABELS}>
              <TraceTitle>Export</TraceTitle>
            </TraceLine>
            <TraceCollapsible defaultOpen>
              <TraceCollapsibleTrigger>
                <TraceLine>
                  <TraceTitle>Details</TraceTitle>
                </TraceLine>
              </TraceCollapsibleTrigger>
              <TraceCollapsibleContent>
                <TraceLine>
                  <TraceTitle>12 matches</TraceTitle>
                </TraceLine>
              </TraceCollapsibleContent>
            </TraceCollapsible>
          </Trace>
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

// upstream-replica: trace Trace TraceLine TraceIcon TraceTitle TraceDescription TraceCollapsible TraceCollapsibleTrigger TraceCollapsibleContent
function UpstreamTrace({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="trace"
      className={cn(
        "cn-trace flex w-full min-w-0 flex-col *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:text-left *:has-[>[data-slot=trace-line]]:outline-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamTraceLine({
  className,
  status,
  ...props
}: React.ComponentProps<"span"> & {
  status?: "running" | "error" | "pending"
}) {
  return (
    <span
      data-slot="trace-line"
      data-status={status}
      className={cn(
        "cn-trace-line flex w-fit max-w-full min-w-0 items-center text-muted-foreground transition-colors in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:opacity-60 data-[status=running]:*:data-[slot=trace-title]:shimmer",
        className
      )}
      {...props}
    />
  )
}

function UpstreamTraceIcon({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-icon"
      aria-hidden="true"
      className={cn(
        "cn-trace-icon flex shrink-0 items-center justify-center [&_svg]:pointer-events-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamTraceTitle({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-title"
      className={cn(
        "cn-trace-title min-w-0 truncate motion-reduce:shimmer-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamTraceDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-description"
      className={cn(
        "cn-trace-description shrink-0 text-muted-foreground/70 tabular-nums",
        className
      )}
      {...props}
    />
  )
}

function UpstreamTraceCollapsible({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UpstreamCollapsible>, "open"> &
  (
    | { open?: undefined }
    | {
        open: boolean
        onOpenChange: NonNullable<
          React.ComponentProps<typeof UpstreamCollapsible>["onOpenChange"]
        >
      }
  )) {
  return (
    <UpstreamCollapsible
      data-slot="trace-collapsible"
      className={cn(
        "cn-trace-collapsible flex w-full min-w-0 flex-col",
        className
      )}
      {...props}
    />
  )
}

function UpstreamTraceCollapsibleTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof UpstreamCollapsibleTrigger>) {
  return (
    <UpstreamCollapsibleTrigger
      data-slot="trace-collapsible-trigger"
      className={cn(
        "cn-trace-collapsible-trigger group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center text-left text-muted-foreground transition-colors outline-none hover:text-foreground has-[[data-status=error]]:text-destructive",
        className
      )}
      {...props}
    >
      {children}
      <UpstreamTraceIcon className="transition-transform group-aria-expanded/trace-collapsible-trigger:rotate-90">
        <IconPlaceholder
          lucide="ChevronRightIcon"
          tabler="IconChevronRight"
          hugeicons="ArrowRight01Icon"
          phosphor="CaretRightIcon"
          remixicon="RiArrowRightSLine"
        />
      </UpstreamTraceIcon>
    </UpstreamCollapsibleTrigger>
  )
}

function UpstreamTraceCollapsibleContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof UpstreamCollapsibleContent>) {
  return (
    <UpstreamCollapsibleContent
      data-slot="trace-collapsible-content"
      className="cn-trace-collapsible-content h-(--collapsible-panel-height) min-w-0 overflow-hidden transition-[height] data-ending-style:h-0 data-starting-style:h-0"
      {...props}
    >
      <div
        data-slot="trace-collapsible-content-inner"
        className={cn(
          "cn-trace-collapsible-content-inner min-w-0 wrap-break-word text-muted-foreground",
          className
        )}
      >
        {children}
      </div>
    </UpstreamCollapsibleContent>
  )
}
// end upstream-replica

const OURS = {
  Root: Trace,
  Line: TraceLine,
  Icon: TraceIcon,
  Title: TraceTitle,
  Description: TraceDescription,
  Collapsible: TraceCollapsible,
  Trigger: TraceCollapsibleTrigger,
  Content: TraceCollapsibleContent,
}
const THEIRS = {
  Root: UpstreamTrace,
  Line: UpstreamTraceLine,
  Icon: UpstreamTraceIcon,
  Title: UpstreamTraceTitle,
  Description: UpstreamTraceDescription,
  Collapsible: UpstreamTraceCollapsible,
  Trigger: UpstreamTraceCollapsibleTrigger,
  Content: UpstreamTraceCollapsibleContent,
}

/**
 * Upstream's props only, every part and status, plain rows, rows that are links
 * and buttons, and the collapsible closed and open: the same look and the same
 * attributes.
 */
export const TraceMatchesUpstream: Story = {
  // Hidden from axe: upstream's pending row is under its contrast.
  render: () => (
    <div className="flex items-start gap-4" aria-hidden="true" inert>
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="w-72"
        >
          <parts.Root>
            {([undefined, "running", "error", "pending"] as const).map(
              (status) => (
                <parts.Line key={status ?? "none"} status={status}>
                  <parts.Icon>
                    <IconSearch />
                  </parts.Icon>
                  <parts.Title>{status ?? "none"}</parts.Title>
                  <parts.Description>2s</parts.Description>
                </parts.Line>
              )
            )}
            <a href="#linked">
              <parts.Line>
                <parts.Title>Linked</parts.Title>
              </parts.Line>
            </a>
            <button type="button">
              <parts.Line status="error" className="underline">
                <parts.Title>Pressed</parts.Title>
              </parts.Line>
            </button>
            {[false, true].map((open) => (
              <parts.Collapsible key={String(open)} defaultOpen={open}>
                <parts.Trigger>
                  <parts.Line status="running">
                    <parts.Title>{open ? "Open" : "Closed"}</parts.Title>
                  </parts.Line>
                </parts.Trigger>
                <parts.Content className="pt-1">
                  <parts.Line>
                    <parts.Description>12 matches</parts.Description>
                  </parts.Line>
                </parts.Content>
              </parts.Collapsible>
            ))}
          </parts.Root>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await waitFor(() => expectSameSnapshot(snapshot(ours), snapshot(theirs)))
    // A snapshot does not see attributes, so compare them too.
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("*")].map((part) =>
        [...part.attributes]
          .map(({ name, value }) =>
            ["id", "aria-controls"].includes(name) ? name : `${name}=${value}`
          )
          .join(" ")
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
    // One closed and one open: the open one's panel is there.
    await expect(
      ours.querySelectorAll("[data-slot=trace-collapsible-content]")
    ).toHaveLength(1)
  },
}

/**
 * In every style: `outline` is the card's border, radius and padding, `sm` is
 * one step under the root's gap and the `sm` card's padding, no prop is
 * upstream's, and the caller's classes win.
 */
export const TraceSpacingInEveryStyle: Story = {
  render: () => (
    <div className="grid w-72 gap-2">
      <Card data-testid="card">card</Card>
      <Card data-testid="card-sm" size="sm">
        card sm
      </Card>
      {(
        [
          ["replica", UpstreamTrace, {}],
          ["bare", Trace, {}],
          ["plain", Trace, { appearance: "plain", spacing: "default" }],
          ["sm", Trace, { spacing: "sm" }],
          ["outline", Trace, { appearance: "outline" }],
          ["outline-sm", Trace, { appearance: "outline", spacing: "sm" }],
          [
            "caller",
            Trace,
            {
              appearance: "outline",
              spacing: "sm",
              className: "gap-8 rounded-none border-0 p-0",
            },
          ],
        ] as const
      ).map(([id, Root, props]) => (
        <Root key={id} data-testid={id} {...props}>
          <TraceLine status="complete" completeLabel="Done">
            <TraceTitle>{id}</TraceTitle>
          </TraceLine>
        </Root>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const look = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return {
        gap: style.rowGap,
        padding: style.padding,
        border: style.borderTopWidth,
        radius: style.borderTopLeftRadius,
      }
    }
    const card = getComputedStyle(canvas.getByTestId("card"))
    const small = getComputedStyle(canvas.getByTestId("card-sm"))
    const replica = look("replica")
    // Upstream's gap per style, and one step under it.
    const [gap, down] = {
      nova: ["8px", "6px"],
      vega: ["8px", "6px"],
      maia: ["12px", "8px"],
      lyra: ["8px", "6px"],
      mira: ["6px", "4px"],
      luma: ["12px", "8px"],
      sera: ["12px", "8px"],
      rhea: ["8px", "6px"],
    }[__ATHENE_STYLE__]
    await expect(replica.gap).toBe(gap)
    await expect(look("bare")).toEqual(replica)
    await expect(look("plain")).toEqual(replica)
    await expect(look("sm")).toEqual({ ...replica, gap: down })
    await expect(look("outline")).toEqual({
      gap,
      padding: card.paddingTop,
      border: "1px",
      radius: card.borderTopLeftRadius,
    })
    await expect(look("outline-sm")).toEqual({
      gap: down,
      padding: small.paddingTop,
      border: "1px",
      radius: card.borderTopLeftRadius,
    })
    await expect(small.paddingTop).not.toBe(card.paddingTop)
    await expect(look("caller")).toEqual({
      gap: "32px",
      padding: "0px",
      border: "0px",
      radius: "0px",
    })
    await expect(canvas.getByTestId("outline")).toHaveAttribute(
      "data-appearance",
      "outline"
    )
    for (const id of ["bare", "plain", "sm"]) {
      await expect(canvas.getByTestId(id)).not.toHaveAttribute(
        "data-appearance"
      )
    }
    await expect(canvas.getByTestId("sm")).not.toHaveAttribute("spacing")
    await expect(canvas.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
    await expect(canvas.getByTestId("bare")).not.toHaveAttribute("data-spacing")
    await expect(
      getComputedStyle(
        canvas
          .getByTestId("bare")
          .querySelector<HTMLElement>("[data-slot=trace-status]")!
      ).fontSize
    ).toBe("12px")
  },
}
