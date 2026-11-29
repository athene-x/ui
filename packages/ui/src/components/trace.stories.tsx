import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconSearch } from "@tabler/icons-react"
import { useState } from "react"
import { expect, userEvent, waitFor } from "storybook/test"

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
