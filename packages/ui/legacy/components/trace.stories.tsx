import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconSearch } from "@tabler/icons-react"
import { useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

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

const meta = { title: "Components/Trace", component: Trace } satisfies Meta<
  typeof Trace
>
export default meta
type Story = StoryObj<typeof meta>

export const Activity: Story = {
  render: function Example() {
    const [pending, setPending] = useState(true)
    return (
      <div className="grid w-60 gap-2">
        <Trace size="sm" variant="outline" aria-live="polite">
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
          <TraceLine status="pending">
            <TraceTitle>Review the matches</TraceTitle>
          </TraceLine>
          <TraceLine status="error">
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
  play: async ({ canvas }) => {
    const pending = canvas.getByText("กำลังค้นหา")
    const row = pending.closest('[data-slot="trace-line"]')!
    const long = canvas.getByText(/WithoutSpaces/)
    await expect(getComputedStyle(row).fontSize).toBe("14px")
    await expect(getComputedStyle(row.parentElement!).paddingLeft).toBe("16px")
    await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth)
    await expect(canvas.getByText("Failed")).toBeVisible()
    await expect(canvas.getByText("Pending")).toBeVisible()
    await userEvent.click(
      canvas.getByRole("button", { name: "Complete search" })
    )
    await expect(row).toHaveAttribute("data-status", "complete")
    await expect(canvas.getByText("ค้นหาแล้ว")).toBeVisible()
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <Trace variant="outline" className="w-60">
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceTitle>Search details</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <TraceLine>
            <TraceDescription>
              Matches are based on the full email address.
            </TraceDescription>
          </TraceLine>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Search details" })
    const html = document.documentElement
    const trace = trigger.closest('[data-slot="trace"]')!
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(trace).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(trigger).minHeight).toBe("36px")
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(canvas.getByText(/full email address/)).toBeVisible()
    await userEvent.keyboard("{Enter}")
    await waitFor(() =>
      expect(canvas.queryByText(/full email address/)).toBeNull()
    )
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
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
          <TraceCollapsibleTrigger showIndicator={false}>
            <TraceLine status="running">
              <TraceIcon>
                <IconSearch />
              </TraceIcon>
              <TraceTitle>Search customers</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <TraceLine status="complete">
              <TraceTitle>Read the index</TraceTitle>
            </TraceLine>
            <TraceLine>
              <TraceDescription>12 matches</TraceDescription>
            </TraceLine>
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
    )
  },
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole("button", { name: /Search customers/ })
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute(
      "data-slot",
      "trace-collapsible-trigger"
    )
    await expect(trigger).toHaveAccessibleName("Search customers Running")
    await expect(
      trigger.querySelector("[data-slot=trace-icon]")
    ).toHaveAttribute("aria-hidden", "true")
    // Only the trace icon: the chevron is off.
    await expect(trigger.querySelectorAll("svg")).toHaveLength(1)
    await expect(canvas.getByText("Complete")).toBeVisible()
    // A line without `status` has no status text.
    const plain = canvas
      .getByText("12 matches")
      .closest("[data-slot=trace-line]")!
    await expect(plain).not.toHaveAttribute("data-status")
    await expect(plain.querySelector("[data-slot=trace-status]")).toBeNull()
    await expect(
      canvasElement.querySelector("[data-slot=trace]")
    ).toHaveAttribute("data-variant", "plain")

    await userEvent.click(trigger)
    await expect(openChange).toHaveBeenLastCalledWith(false, expect.anything())
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await waitFor(() => expect(canvas.queryByText("12 matches")).toBeNull())
    await userEvent.keyboard(" ")
    await expect(openChange).toHaveBeenLastCalledWith(true, expect.anything())
    await expect(canvas.getByText("12 matches")).toBeVisible()
  },
}
