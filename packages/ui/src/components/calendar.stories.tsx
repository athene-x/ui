import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import {
  DayPicker,
  getDefaultClassNames,
  labelDayButton,
  type DateRange,
  type DayButton,
  type Locale,
} from "react-day-picker"
import { ar, th } from "react-day-picker/locale"
import { expect, userEvent, within } from "storybook/test"

import { Button, buttonVariants } from "@athene-x/ui/components/button"
import { Calendar } from "@athene-x/ui/components/calendar"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Calendar",
  component: Calendar,
} satisfies Meta<typeof Calendar>
export default meta
type Story = StoryObj<typeof meta>

// No story shows `showWeekNumber`: upstream's week number cell is a <td> with
// `scope`, which axe reports (scope-attr-valid), and our stories do not ignore
// axe rules for upstream's markup.
const november = new Date(2026, 10, 1)
const day = (number: number) => new Date(2026, 10, number)

// Upstream names a day button "Thursday, November 12th, 2026", which does not
// contain the visible "12" as a word, and axe reports it
// (label-content-name-mismatch); Calendar keeps that name. Our stories give
// `labels.labelDayButton` that puts the number first, and `labelNav` a name of
// its own where a story renders several calendars (landmark-unique).
const labelsFor = (
  nav = "Navigation bar"
): NonNullable<React.ComponentProps<typeof Calendar>["labels"]> => ({
  labelNav: () => nav,
  labelDayButton: (date, modifiers, options, dateLib) =>
    `${date.getDate()}, ${labelDayButton(date, modifiers, options, dateLib)}`,
})

// A day button is found by its number and upstream's ordinal. Upstream's
// Calendar defines its `Root` component inside the render function, so every
// render mounts the calendar again: an element found before a click is gone
// after it, and a story looks the element up again each time it needs it.
const dayName = (number: number) =>
  new RegExp(`November ${number}(?:st|nd|rd|th)\\b`)

export const Single: Story = {
  render: () => (
    <Calendar
      labels={labelsFor()}
      mode="single"
      defaultMonth={november}
      today={day(12)}
      disabled={day(14)}
      startMonth={november}
      endMonth={new Date(2026, 11, 1)}
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const on = (number: number) =>
      canvas.getByRole("button", { name: dayName(number) })
    const previous = () =>
      canvas.getByRole("button", { name: /previous month/i })
    const next = () => canvas.getByRole("button", { name: /next month/i })
    await expect(
      canvas.getByRole("grid", { name: /November 2026/ })
    ).toBeVisible()
    await expect(previous()).toHaveAttribute("aria-disabled", "true")
    await expect(on(14)).toBeDisabled()
    // nova: upstream's cell is --spacing(7), 28px; today is a muted fill.
    await expect(getComputedStyle(on(12)).height).toBe("28px")
    await expect(
      getComputedStyle(on(12).closest("td")!).backgroundColor
    ).not.toBe("rgba(0, 0, 0, 0)")
    await userEvent.click(on(12))
    await expect(on(12).closest("td")).toHaveAttribute("aria-selected", "true")
    // a11y fix: an arrow key moves the focus itself, so Enter selects the
    // day it lands on (upstream's day button never received its ref).
    await userEvent.keyboard("{ArrowRight}")
    await expect(on(13)).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(on(13).closest("td")).toHaveAttribute("aria-selected", "true")
    await expect(on(12).closest("td")).not.toHaveAttribute("aria-selected")
    await userEvent.click(next())
    await expect(
      canvas.getByRole("grid", { name: /December 2026/ })
    ).toBeVisible()
    await expect(next()).toHaveAttribute("aria-disabled", "true")
  }),
}

export const RangeInNarrowSpace: Story = {
  render: function Example() {
    const [range, setRange] = React.useState<DateRange>()
    return (
      <div className="w-96">
        <Calendar
          labels={labelsFor()}
          size="lg"
          mode="range"
          min={1}
          selected={range}
          onSelect={setRange}
          defaultMonth={november}
          showOutsideDays={false}
        />
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const on = (number: number) =>
      canvas.getByRole("button", { name: dayName(number) })
    await userEvent.click(on(10))
    await userEvent.click(on(12))
    await expect(on(11).closest("td")).toHaveAttribute("aria-selected", "true")
    // nova: size="lg" is two steps above upstream's 28px cell.
    await expect(getComputedStyle(on(10)).height).toBe("36px")
    await expect(getComputedStyle(on(11)).borderTopLeftRadius).toBe("0px")
    const calendar = canvas
      .getByRole("grid")
      .closest<HTMLElement>('[data-slot="calendar"]')!
    await expect(calendar.scrollWidth).toBeLessThanOrEqual(calendar.clientWidth)
  }),
}

export const Translated: Story = {
  render: () => (
    <Calendar
      mode="single"
      size="lg"
      locale={th}
      defaultMonth={november}
      startMonth={new Date(2026, 0, 1)}
      endMonth={new Date(2027, 11, 1)}
      captionLayout="dropdown"
      previousMonthLabel="เดือนก่อนหน้า"
      nextMonthLabel="เดือนถัดไป"
      labels={{
        ...labelsFor(),
        labelMonthDropdown: () => "เลือกเดือน",
        labelYearDropdown: () => "เลือกปี",
      }}
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const next = () => canvas.getByRole("button", { name: "เดือนถัดไป" })
    await expect(canvas.getByRole("grid")).toHaveAccessibleName(/พฤศจิกายน/)
    // nova: size="lg" makes the button 36px; upstream's is 28px.
    await expect(getComputedStyle(next()).width).toBe("36px")
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "เลือกเดือน" }),
      "3"
    )
    await expect(canvas.getByRole("grid")).toHaveAccessibleName(/เมษายน/)
    await userEvent.click(next())
    await expect(canvas.getByRole("grid")).toHaveAccessibleName(/พฤษภาคม/)
  }),
}

// The label props are opt-in: without them the buttons keep upstream's names,
// and the caller's own `labels` win over them.
export const MonthLabels: Story = {
  render: () => (
    <div className="grid gap-4">
      <div data-testid="plain">
        <Calendar
          labels={labelsFor("plain")}
          mode="single"
          defaultMonth={november}
        />
      </div>
      <div data-testid="props">
        <Calendar
          labels={labelsFor("props")}
          mode="single"
          defaultMonth={november}
          previousMonthLabel="Earlier"
          nextMonthLabel="Later"
        />
      </div>
      <div data-testid="labels">
        <Calendar
          labels={{ ...labelsFor("own"), labelNext: () => "Forward" }}
          mode="single"
          defaultMonth={november}
          previousMonthLabel="Earlier"
          nextMonthLabel="Later"
        />
      </div>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const plain = within(canvas.getByTestId("plain"))
    await expect(
      plain.getByRole("button", { name: "Go to the Previous Month" })
    ).toBeVisible()
    await expect(
      plain.getByRole("button", { name: "Go to the Next Month" })
    ).toBeVisible()
    const given = within(canvas.getByTestId("props"))
    await expect(given.getByRole("button", { name: "Earlier" })).toBeVisible()
    await expect(given.getByRole("button", { name: "Later" })).toBeVisible()
    const own = within(canvas.getByTestId("labels"))
    await expect(own.getByRole("button", { name: "Earlier" })).toBeVisible()
    await expect(own.getByRole("button", { name: "Forward" })).toBeVisible()
    await expect(own.queryByRole("button", { name: "Later" })).toBeNull()
  }),
}

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" })

export const ControlledWithFooter: Story = {
  render: function Example() {
    const [selected, setSelected] = React.useState<Date>()
    return (
      <Calendar
        labels={labelsFor()}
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const footer = () =>
      canvas.getByText(/^(?:Pick a day|Nov 5, 2026)$/).parentElement!
    const fifth = () => canvas.getByRole("button", { name: dayName(5) })
    await expect(footer()).toHaveAttribute("role", "status")
    await expect(footer()).toHaveTextContent("Pick a day")
    await userEvent.click(fifth())
    await expect(footer()).toHaveTextContent("Nov 5, 2026")
    await expect(fifth().closest("td")).toHaveAttribute("aria-selected", "true")
    await userEvent.click(fifth())
    await expect(footer()).toHaveTextContent("Pick a day")
    await expect(fifth().closest("td")).not.toHaveAttribute("aria-selected")
  }),
}

export const RequiredSelection: Story = {
  render: () => (
    <Calendar
      labels={labelsFor()}
      mode="single"
      required
      defaultMonth={november}
      selected={day(5)}
      disableNavigation
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const fifth = () => canvas.getByRole("button", { name: dayName(5) })
    await expect(fifth().closest("td")).toHaveAttribute("aria-selected", "true")
    await userEvent.click(fifth())
    await expect(fifth().closest("td")).toHaveAttribute("aria-selected", "true")
    await expect(
      canvas.getByRole("button", { name: /next month/i })
    ).toHaveAttribute("aria-disabled", "true")
  }),
}

export const UnavailableDays: Story = {
  render: () => (
    <Calendar
      labels={labelsFor()}
      mode="single"
      defaultMonth={november}
      disabled={[{ dayOfWeek: [0, 6] }, { before: day(3) }]}
      hidden={day(30)}
      modifiers={{ booked: [day(18)] }}
      modifiersClassNames={{ booked: "line-through" }}
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const on = (number: number) =>
      canvas.getByRole("button", { name: dayName(number) })
    await expect(on(7)).toBeDisabled()
    await expect(on(2)).toBeDisabled()
    await expect(on(3)).toBeEnabled()
    await expect(getComputedStyle(on(7)).opacity).toBe("0.5")
    await expect(
      getComputedStyle(on(18).closest("td")!).textDecorationLine
    ).toBe("line-through")
    await expect(canvas.queryByRole("button", { name: dayName(30) })).toBeNull()
    // The arrow keys skip a disabled day and move the focus (see Single).
    await userEvent.click(on(3))
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}")
    await expect(on(9)).toHaveFocus()
  }),
}

export const WeekStartsMonday: Story = {
  render: () => (
    <Calendar
      labels={labelsFor()}
      mode="single"
      defaultMonth={new Date(2026, 11, 1)}
      weekStartsOn={1}
      fixedWeeks
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const grid = canvas.getByRole("grid", { name: /December 2026/ })
    const headers = [...grid.querySelectorAll("th")]
    await expect(headers[0]).toHaveTextContent("Mo")
    await expect(headers[6]).toHaveTextContent("Su")
    // December 2026 spans five weeks; fixedWeeks pads it to six.
    await expect(grid.querySelectorAll("tbody tr")).toHaveLength(6)
    const first = within(grid).getByRole("button", {
      name: /December 1(?:st)\b/,
    })
    await expect(first.closest("td")).toBe(
      first.closest("tr")!.querySelectorAll("td")[1]
    )
  }),
}

// Upstream puts no nav layout on by default, so the story passes its own.
export const PagedNavigationBelowCaption: Story = {
  render: () => (
    <Calendar
      labels={labelsFor()}
      mode="single"
      defaultMonth={november}
      numberOfMonths={2}
      pagedNavigation
      navLayout="after"
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const next = () => canvas.getByRole("button", { name: /next month/i })
    // react-day-picker puts the nav inside the last month, after its caption;
    // upstream's classes position it (absolute, over the caption), so this
    // story asserts the order in the document, not a box.
    const month = next().closest<HTMLElement>(".rdp-month")!
    const caption = month.querySelector(".rdp-month_caption")!
    await expect(
      caption.compareDocumentPosition(next()) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    await expect(
      canvas.getByRole("grid", { name: /November 2026/ })
    ).toBeVisible()
    await expect(
      canvas.getByRole("grid", { name: /December 2026/ })
    ).toBeVisible()
    await userEvent.click(next())
    await expect(
      canvas.getByRole("grid", { name: /January 2027/ })
    ).toBeVisible()
    await expect(
      canvas.getByRole("grid", { name: /February 2027/ })
    ).toBeVisible()
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <Calendar
      labels={labelsFor()}
      mode="single"
      dir="rtl"
      locale={ar}
      defaultMonth={november}
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

export const RangeLimits: Story = {
  render: function Example() {
    const [range, setRange] = React.useState<DateRange>()
    return (
      <Calendar
        labels={labelsFor()}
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const on = (number: number) =>
      canvas.getByRole("button", { name: dayName(number) })
    const selected = () =>
      canvas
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
  }),
}

// Upstream's calendar, copied from its calendar.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: calendar Calendar CalendarDayButton
function UpstreamCalendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  locale,
  formatters,
  components,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
}) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "cn-calendar group/calendar bg-background in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className
      )}
      captionLayout={captionLayout}
      locale={locale}
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleString(locale?.code, { month: "short" }),
        ...formatters,
      }}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn(
          "relative flex flex-col gap-4 md:flex-row",
          defaultClassNames.months
        ),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav
        ),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
          defaultClassNames.month_caption
        ),
        dropdowns: cn(
          "flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
          defaultClassNames.dropdowns
        ),
        dropdown_root: cn(
          "cn-calendar-dropdown-root relative rounded-(--cell-radius)",
          defaultClassNames.dropdown_root
        ),
        dropdown: cn(
          "absolute inset-0 bg-popover opacity-0",
          defaultClassNames.dropdown
        ),
        caption_label: cn(
          "font-medium select-none",
          captionLayout === "label"
            ? "cn-calendar-caption text-sm"
            : "cn-calendar-caption-label flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none",
          defaultClassNames.weekday
        ),
        week: cn("mt-2 flex w-full", defaultClassNames.week),
        week_number_header: cn(
          "w-(--cell-size) select-none",
          defaultClassNames.week_number_header
        ),
        week_number: cn(
          "text-[0.8rem] text-muted-foreground select-none",
          defaultClassNames.week_number
        ),
        day: cn(
          "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
          props.showWeekNumber
            ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
            : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
          defaultClassNames.day
        ),
        range_start: cn(
          "relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
          defaultClassNames.range_start
        ),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn(
          "relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
          defaultClassNames.range_end
        ),
        today: cn(
          "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
          defaultClassNames.today
        ),
        outside: cn(
          "text-muted-foreground aria-selected:text-muted-foreground",
          defaultClassNames.outside
        ),
        disabled: cn(
          "text-muted-foreground opacity-50",
          defaultClassNames.disabled
        ),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...props }) => {
          return (
            <div
              data-slot="calendar"
              ref={rootRef}
              className={cn(className)}
              {...props}
            />
          )
        },
        Chevron: ({ className, orientation, ...props }) => {
          if (orientation === "left") {
            return (
              <IconPlaceholder
                lucide="ChevronLeftIcon"
                tabler="IconChevronLeft"
                hugeicons="ArrowLeftIcon"
                phosphor="CaretLeftIcon"
                remixicon="RiArrowLeftSLine"
                className={cn("cn-rtl-flip size-4", className)}
                {...props}
              />
            )
          }

          if (orientation === "right") {
            return (
              <IconPlaceholder
                lucide="ChevronRightIcon"
                tabler="IconChevronRight"
                hugeicons="ArrowRightIcon"
                phosphor="CaretRightIcon"
                remixicon="RiArrowRightSLine"
                className={cn("cn-rtl-flip size-4", className)}
                {...props}
              />
            )
          }

          return (
            <IconPlaceholder
              lucide="ChevronDownIcon"
              tabler="IconChevronDown"
              hugeicons="ArrowDownIcon"
              phosphor="CaretDownIcon"
              remixicon="RiArrowDownSLine"
              className={cn("size-4", className)}
              {...props}
            />
          )
        },
        DayButton: ({ ...props }) => (
          <UpstreamCalendarDayButton locale={locale} {...props} />
        ),
        WeekNumber: ({ children, ...props }) => {
          return (
            <td {...props}>
              <div className="flex size-(--cell-size) items-center justify-center text-center">
                {children}
              </div>
            </td>
          )
        },
        ...components,
      }}
      {...props}
    />
  )
}

function UpstreamCalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "cn-calendar-day-button relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50 data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70",
        defaultClassNames.day,
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

// No dropdown caption case: the <option>s of its <select> have no box of their
// own, and their reported position is the page's, not the calendar's, so two
// copies side by side never compare equal.
const upstreamCases = [
  {
    name: "single",
    props: { mode: "single", defaultMonth: november, today: day(12) },
  },
  {
    name: "range",
    props: {
      mode: "range",
      defaultMonth: november,
      today: day(12),
      selected: { from: day(10), to: day(14) },
    },
  },
  {
    name: "two months and disabled days",
    props: {
      mode: "single",
      defaultMonth: november,
      today: day(12),
      numberOfMonths: 2,
      disabled: [{ dayOfWeek: [0, 6] }, day(18)],
      buttonVariant: "outline",
    },
  },
] satisfies {
  name: string
  props: React.ComponentProps<typeof Calendar>
}[]

/**
 * Runs in every style. With upstream's props only, Calendar renders as
 * upstream's: the same root with the same class and attributes, and the same
 * computed style and box in every part.
 */
export const CalendarMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {upstreamCases.map(({ name, props }, index) => (
        <div key={name} className="flex items-start gap-4">
          <div data-testid={`ours-${index}`} className="flex">
            <Calendar labels={labelsFor(`ours ${index}`)} {...props} />
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamCalendar
              labels={labelsFor(`upstream ${index}`)}
              {...props}
            />
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      await expect(ours.childNodes, name).toHaveLength(1)
      const calendar = ours.firstElementChild!
      const upstream = theirs.firstElementChild!
      await expect(calendar.className, name).toBe(upstream.className)
      await expect(new Set(calendar.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

/**
 * Runs in every style. `lg` makes the cell two steps (8px) larger than
 * upstream's, which is what the calendar gets with no prop; the caller's
 * className wins over `lg`. SIZE_RULES in scripts/style.test.ts reads only
 * `h-`, `size-` and `min-h-` numbers, and the cell size is the custom property
 * `--cell-size`, so this story is where the size is asserted.
 */
export const CalendarSizeInEveryStyle: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-4">
      <div data-testid="default">
        <Calendar
          labels={labelsFor("default")}
          mode="single"
          defaultMonth={november}
          today={day(12)}
        />
      </div>
      <div data-testid="upstream">
        <UpstreamCalendar
          labels={labelsFor("upstream")}
          mode="single"
          defaultMonth={november}
          today={day(12)}
        />
      </div>
      <div data-testid="lg">
        <Calendar
          labels={labelsFor("lg")}
          size="lg"
          mode="single"
          defaultMonth={november}
          today={day(12)}
        />
      </div>
      <div data-testid="caller">
        <Calendar
          labels={labelsFor("caller")}
          size="lg"
          className="[--cell-size:--spacing(12)]"
          mode="single"
          defaultMonth={november}
          today={day(12)}
        />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const today = (id: string) =>
      within(canvas.getByTestId(id)).getByRole("button", {
        name: dayName(12),
      })
    const height = (id: string) => today(id).getBoundingClientRect().height
    const navWidth = (id: string) =>
      within(canvas.getByTestId(id))
        .getByRole("button", { name: /next month/i })
        .getBoundingClientRect().width
    const cell = (id: string) =>
      getComputedStyle(
        canvas.getByTestId(id).querySelector('[data-slot="calendar"]')!
      ).getPropertyValue("--cell-size")

    // (a) lg is two spacing steps (2 x 4px) above the default.
    await expect(height("lg")).toBe(height("default") + 8)
    await expect(navWidth("lg")).toBe(navWidth("default") + 8)
    // (b) no prop is upstream's size.
    await expect(height("default")).toBe(height("upstream"))
    await expect(navWidth("default")).toBe(navWidth("upstream"))
    await expect(cell("default")).toBe(cell("upstream"))
    await expect(cell("lg")).not.toBe(cell("default"))
    // (c) the caller's className wins over lg.
    await expect(height("caller")).toBe(48)
    await expect(navWidth("caller")).toBe(48)
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-4">
      {(["default", "lg"] as const).map((size) => (
        <React.Fragment key={size}>
          <Calendar
            labels={labelsFor(`matrix ${size} single`)}
            size={size}
            mode="single"
            defaultMonth={november}
            today={day(12)}
            selected={day(18)}
            disabled={day(20)}
          />
          <Calendar
            labels={labelsFor(`matrix ${size} range`)}
            size={size}
            mode="range"
            defaultMonth={november}
            today={day(12)}
            selected={{ from: day(9), to: day(15) }}
          />
          <Calendar
            labels={labelsFor(`matrix ${size} dropdown`)}
            size={size}
            mode="single"
            defaultMonth={november}
            today={day(12)}
            captionLayout="dropdown"
            startMonth={new Date(2026, 0, 1)}
            endMonth={new Date(2027, 11, 1)}
          />
        </React.Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
