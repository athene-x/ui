import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import type { DateRange } from "react-day-picker"
import { th } from "react-day-picker/locale"
import { expect, userEvent, within } from "storybook/test"

import { Calendar } from "@athene-x/ui/components/calendar"

const meta = {
  title: "Components/Calendar",
  component: Calendar,
} satisfies Meta<typeof Calendar>
export default meta
type Story = StoryObj<typeof meta>

const november = new Date(2026, 10, 1)
const day = (number: number) => new Date(2026, 10, number)

export const Single: Story = {
  render: () => (
    <Calendar
      mode="single"
      defaultMonth={november}
      today={day(12)}
      disabled={day(14)}
      startMonth={november}
      endMonth={new Date(2026, 11, 1)}
    />
  ),
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("grid", { name: /November 2026/ })
    const today = within(grid).getByRole("button", { name: /November 12/ })
    const tomorrow = within(grid).getByRole("button", { name: /November 13/ })
    const unavailable = within(grid).getByRole("button", {
      name: /November 14/,
    })
    const previous = canvas.getByRole("button", { name: /previous month/i })
    const next = canvas.getByRole("button", { name: /next month/i })
    await expect(previous).toHaveAttribute("aria-disabled", "true")
    await expect(unavailable).toBeDisabled()
    await expect(getComputedStyle(today).height).toBe("36px")
    await expect(getComputedStyle(today).borderTopStyle).toBe("solid")
    await userEvent.click(today)
    await userEvent.keyboard("{ArrowRight}{Enter}")
    await expect(tomorrow).toHaveFocus()
    await expect(tomorrow.closest("td")).toHaveAttribute(
      "aria-selected",
      "true"
    )
    await expect(today.closest("td")).not.toHaveAttribute("aria-selected")
    await userEvent.click(next)
    await expect(
      canvas.getByRole("grid", { name: /December 2026/ })
    ).toBeVisible()
    await expect(next).toHaveAttribute("aria-disabled", "true")
  },
}

export const RangeInNarrowSpace: Story = {
  render: function Example() {
    const [range, setRange] = useState<DateRange>()
    return (
      <div className="w-60">
        <Calendar
          size="sm"
          mode="range"
          min={1}
          selected={range}
          onSelect={setRange}
          defaultMonth={november}
          showWeekNumber
          showOutsideDays={false}
        />
      </div>
    )
  },
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("grid")
    const start = within(grid).getByRole("button", { name: /November 10/ })
    const middle = within(grid).getByRole("button", { name: /November 11/ })
    const end = within(grid).getByRole("button", { name: /November 12/ })
    await userEvent.click(start)
    await userEvent.click(end)
    await expect(middle.closest("td")).toHaveAttribute("aria-selected", "true")
    await expect(getComputedStyle(start).height).toBe("32px")
    await expect(getComputedStyle(middle).borderTopLeftRadius).toBe("0px")
    const calendar = grid.closest<HTMLElement>('[data-slot="calendar"]')!
    await expect(calendar.scrollWidth).toBeLessThanOrEqual(calendar.clientWidth)
    await expect(canvas.getAllByRole("rowheader").length).toBeGreaterThan(0)
  },
}

export const Translated: Story = {
  render: () => (
    <Calendar
      mode="single"
      locale={th}
      defaultMonth={november}
      startMonth={new Date(2026, 0, 1)}
      endMonth={new Date(2027, 11, 1)}
      captionLayout="dropdown"
      previousMonthLabel="เดือนก่อนหน้า"
      nextMonthLabel="เดือนถัดไป"
      labels={{
        labelMonthDropdown: () => "เลือกเดือน",
        labelYearDropdown: () => "เลือกปี",
      }}
    />
  ),
  play: async ({ canvas }) => {
    const next = canvas.getByRole("button", { name: "เดือนถัดไป" })
    const month = canvas.getByRole("combobox", { name: "เลือกเดือน" })
    await expect(canvas.getByRole("grid")).toHaveAccessibleName(/พฤศจิกายน/)
    await expect(getComputedStyle(next).width).toBe("36px")
    await userEvent.selectOptions(month, "3")
    await expect(canvas.getByRole("grid")).toHaveAccessibleName(/เมษายน/)
    await userEvent.click(next)
    await expect(canvas.getByRole("grid")).toHaveAccessibleName(/พฤษภาคม/)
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
    <Calendar
      mode="multiple"
      defaultMonth={november}
      numberOfMonths={2}
      buttonVariant="outline"
    />
  ),
  play: async ({ canvas }) => {
    const grids = canvas.getAllByRole("grid")
    await expect(grids).toHaveLength(2)
    const selected = within(grids[0]!).getByRole("button", {
      name: /November 8/,
    })
    await userEvent.click(selected)
    await expect(selected.closest("td")).toHaveAttribute(
      "aria-selected",
      "true"
    )
    const calendar = grids[0]!.closest('[data-slot="calendar"]')!
    const html = document.documentElement
    const style = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(calendar).borderTopWidth).toBe(
      style.getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(selected).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
