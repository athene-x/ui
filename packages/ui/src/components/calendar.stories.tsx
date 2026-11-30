import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import type { DateRange } from "react-day-picker"
import { ar, th } from "react-day-picker/locale"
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

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" })

export const ControlledWithFooter: Story = {
  render: function Example() {
    const [selected, setSelected] = useState<Date>()
    return (
      <Calendar
        mode="single"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={november}
        footer={
          <span className="mt-2 block text-sm text-muted-foreground">
            {selected ? dateFormat.format(selected) : "Pick a day"}
          </span>
        }
      />
    )
  },
  play: async ({ canvas }) => {
    const footer = canvas.getByText("Pick a day").parentElement!
    const fifth = canvas.getByRole("button", { name: /November 5\b/ })
    await expect(footer).toHaveAttribute("role", "status")
    await userEvent.click(fifth)
    await expect(footer).toHaveTextContent("Nov 5, 2026")
    await expect(fifth.closest("td")).toHaveAttribute("aria-selected", "true")
    await userEvent.click(fifth)
    await expect(footer).toHaveTextContent("Pick a day")
    await expect(fifth.closest("td")).not.toHaveAttribute("aria-selected")
  },
}

export const RequiredSelection: Story = {
  render: () => (
    <Calendar
      mode="single"
      required
      defaultMonth={november}
      selected={day(5)}
      disableNavigation
    />
  ),
  play: async ({ canvas }) => {
    const fifth = canvas.getByRole("button", { name: /November 5\b/ })
    await expect(fifth.closest("td")).toHaveAttribute("aria-selected", "true")
    await userEvent.click(fifth)
    await expect(fifth.closest("td")).toHaveAttribute("aria-selected", "true")
    await expect(
      canvas.getByRole("button", { name: /next month/i })
    ).toHaveAttribute("aria-disabled", "true")
  },
}

export const UnavailableDays: Story = {
  render: () => (
    <Calendar
      mode="single"
      defaultMonth={november}
      disabled={[{ dayOfWeek: [0, 6] }, { before: day(3) }]}
      hidden={day(30)}
      modifiers={{ booked: [day(18)] }}
      modifiersClassNames={{ booked: "line-through" }}
    />
  ),
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("grid")
    const saturday = within(grid).getByRole("button", { name: /November 7\b/ })
    const early = within(grid).getByRole("button", { name: /November 2\b/ })
    const open = within(grid).getByRole("button", { name: /November 3\b/ })
    const booked = within(grid).getByRole("button", { name: /November 18\b/ })
    await expect(saturday).toBeDisabled()
    await expect(early).toBeDisabled()
    await expect(open).toBeEnabled()
    await expect(getComputedStyle(saturday).opacity).toBe("0.5")
    await expect(
      getComputedStyle(booked.closest("td")!).textDecorationLine
    ).toBe("line-through")
    await expect(
      within(grid).queryByRole("button", { name: /November 30\b/ })
    ).toBeNull()
    await userEvent.click(open)
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}")
    await expect(
      within(grid).getByRole("button", { name: /November 9\b/ })
    ).toHaveFocus()
  },
}

export const WeekStartsMonday: Story = {
  render: () => (
    <Calendar
      mode="single"
      defaultMonth={new Date(2026, 11, 1)}
      weekStartsOn={1}
      fixedWeeks
    />
  ),
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("grid", { name: /December 2026/ })
    const headers = [...grid.querySelectorAll("th")]
    await expect(headers[0]).toHaveTextContent("Mo")
    await expect(headers[6]).toHaveTextContent("Su")
    // December 2026 spans five weeks; fixedWeeks pads it to six.
    await expect(grid.querySelectorAll("tbody tr")).toHaveLength(6)
    const first = within(grid).getByRole("button", { name: /December 1\b/ })
    await expect(first.closest("td")).toBe(
      first.closest("tr")!.querySelectorAll("td")[1]
    )
  },
}

export const PagedNavigationBelowCaption: Story = {
  render: () => (
    <Calendar
      mode="single"
      defaultMonth={november}
      numberOfMonths={2}
      pagedNavigation
      navLayout="after"
    />
  ),
  play: async ({ canvas }) => {
    const next = canvas.getByRole("button", { name: /next month/i })
    const previous = canvas.getByRole("button", { name: /previous month/i })
    // The nav is placed inside the last month, under its caption.
    const month = next.closest<HTMLElement>(".rdp-month")!
    const caption = month.querySelector(".rdp-month_caption")!
    const monthGrid = within(month).getByRole("grid", { name: /December 2026/ })
    const nav = next.getBoundingClientRect()
    await expect(nav.top).toBeGreaterThanOrEqual(
      caption.getBoundingClientRect().bottom
    )
    await expect(nav.bottom).toBeLessThanOrEqual(
      monthGrid.getBoundingClientRect().top
    )
    await expect(getComputedStyle(previous.parentElement!).justifyContent).toBe(
      "center"
    )
    await expect(
      canvas.getByRole("grid", { name: /November 2026/ })
    ).toBeVisible()
    await expect(
      canvas.getByRole("grid", { name: /December 2026/ })
    ).toBeVisible()
    await userEvent.click(next)
    await expect(
      canvas.getByRole("grid", { name: /January 2027/ })
    ).toBeVisible()
    await expect(
      canvas.getByRole("grid", { name: /February 2027/ })
    ).toBeVisible()
  },
}

export const RightToLeft: Story = {
  render: () => (
    <Calendar mode="single" dir="rtl" locale={ar} defaultMonth={november} />
  ),
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("grid")
    const calendar = grid.closest<HTMLElement>('[data-slot="calendar"]')!
    const [previous, next] = canvas.getAllByRole("button", {
      name: /الشهر/,
    }) as [HTMLElement, HTMLElement]
    await expect(getComputedStyle(calendar).direction).toBe("rtl")
    await expect(previous.getBoundingClientRect().left).toBeGreaterThan(
      next.getBoundingClientRect().left
    )
    await expect(grid).toHaveAccessibleName(/نوفمبر/)
  },
}

export const RangeLimits: Story = {
  render: function Example() {
    const [range, setRange] = useState<DateRange>()
    return (
      <Calendar
        mode="range"
        max={5}
        excludeDisabled
        disabled={day(20)}
        selected={range}
        onSelect={setRange}
        defaultMonth={november}
      />
    )
  },
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("grid")
    const on = (number: number) =>
      within(grid).getByRole("button", {
        name: new RegExp(`November ${number}\\b`),
      })
    const selected = () =>
      within(grid)
        .getAllByRole("gridcell")
        .filter((cell) => cell.getAttribute("aria-selected") === "true").length
    await userEvent.click(on(10))
    await userEvent.click(on(13))
    await expect(selected()).toBe(4)
    await userEvent.click(on(25))
    await expect(selected()).toBe(1)
    await expect(on(25).closest("td")).toHaveAttribute("aria-selected", "true")
    await userEvent.click(on(18))
    await userEvent.click(on(22))
    await expect(on(18).closest("td")).not.toHaveAttribute("aria-selected")
    await expect(on(22).closest("td")).toHaveAttribute("aria-selected", "true")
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
