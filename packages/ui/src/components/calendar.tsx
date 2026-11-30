"use client"

import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
} from "@tabler/icons-react"
import type * as React from "react"
import {
  type Chevron,
  DayButton,
  DayPicker,
  getDefaultClassNames,
  labelDayButton,
  type DayPickerProps,
} from "react-day-picker"

import { Button, buttonVariants } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

type CalendarProps = DayPickerProps & {
  /** Controls the padding and the maximum size of each day button. */
  size?: "sm" | "default"
  /** Style of the previous and next month buttons. */
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
  /** Overrides the localized name of the previous month control. */
  previousMonthLabel?: string
  /** Overrides the localized name of the next month control. */
  nextMonthLabel?: string
}

const chevrons = {
  up: IconChevronUp,
  down: IconChevronDown,
  left: IconChevronLeft,
  right: IconChevronRight,
}

const defaultClassNames = getDefaultClassNames()

const labelCalendarDay: typeof labelDayButton = (
  date,
  modifiers,
  options,
  dateLib
) => {
  const label = labelDayButton(date, modifiers, options, dateLib)
  const locale = dateLib?.options.locale?.code ?? options?.locale?.code ?? "en"
  // Voice controls need the visible day number to appear as a whole word.
  return /^en(?:-|$)/.test(locale)
    ? label.replace(/\b(\d+)(?:st|nd|rd|th)\b/, "$1")
    : label
}

function Calendar({
  size = "default",
  buttonVariant = "ghost",
  previousMonthLabel,
  nextMonthLabel,
  className,
  classNames,
  components,
  labels,
  navLayout = "around",
  ...props
}: CalendarProps) {
  const navigationButton = cn(
    buttonVariants({
      variant: buttonVariant,
      size: size === "sm" ? "icon-sm" : "icon",
    }),
    "aria-disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:translate-y-0"
  )

  return (
    <DayPicker
      showOutsideDays
      navLayout={navLayout}
      {...props}
      data-slot="calendar"
      data-size={size}
      className={cn(
        "w-fit max-w-full rounded-lg border-(length:--surface-border-width) border-border bg-card text-sm text-card-foreground shadow-(--surface-shadow)",
        size === "sm"
          ? "p-4 [--calendar-day:2rem]"
          : "p-6 [--calendar-day:2.25rem]",
        className
      )}
      classNames={{
        ...defaultClassNames,
        months: cn(defaultClassNames.months, "flex flex-wrap gap-4"),
        month: cn(
          defaultClassNames.month,
          "relative w-[calc(var(--calendar-day)*7)] max-w-full",
          props.showWeekNumber && "w-[calc(var(--calendar-day)*8)]"
        ),
        nav: cn(
          defaultClassNames.nav,
          "flex gap-1",
          navLayout === "after" && "mb-2 justify-center"
        ),
        button_previous: cn(
          defaultClassNames.button_previous,
          navigationButton,
          navLayout === "around" && "absolute start-0 top-0"
        ),
        button_next: cn(
          defaultClassNames.button_next,
          navigationButton,
          navLayout === "around" && "absolute end-0 top-0"
        ),
        month_caption: cn(
          defaultClassNames.month_caption,
          "mb-2 flex min-h-(--calendar-day) min-w-0 items-center justify-center text-center",
          navLayout === "around" && "px-(--calendar-day)"
        ),
        caption_label: cn(
          defaultClassNames.caption_label,
          "text-base font-semibold wrap-anywhere"
        ),
        dropdowns: cn(
          defaultClassNames.dropdowns,
          "flex min-w-0 flex-wrap items-center justify-center gap-1"
        ),
        dropdown_root: cn(
          defaultClassNames.dropdown_root,
          "relative min-w-0 rounded-md border-(length:--control-border-width) border-border px-2 py-1 shadow-(--control-shadow) focus-within:ring-2 focus-within:ring-ring/50 data-[disabled=true]:opacity-50 [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1 [&>span]:text-sm"
        ),
        dropdown: cn(
          defaultClassNames.dropdown,
          "absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
        ),
        month_grid: cn(
          defaultClassNames.month_grid,
          "w-full table-fixed border-separate border-spacing-0"
        ),
        weekday: cn(
          defaultClassNames.weekday,
          "h-8 text-center text-xs font-medium text-muted-foreground"
        ),
        week_number_header: cn(
          defaultClassNames.week_number_header,
          "text-xs text-muted-foreground"
        ),
        week_number: cn(
          defaultClassNames.week_number,
          "text-center text-xs text-muted-foreground"
        ),
        day: cn(defaultClassNames.day, "h-(--calendar-day) p-0 text-center"),
        day_button: cn(
          defaultClassNames.day_button,
          buttonVariants({ variant: "ghost" }),
          "h-(--calendar-day) w-full px-0 font-normal tabular-nums shadow-none transition-colors focus-visible:z-10 motion-reduce:transition-none motion-reduce:active:translate-y-0"
        ),
        today: cn(
          defaultClassNames.today,
          "[&:not([data-selected])>button]:border-ring/60"
        ),
        outside: cn(defaultClassNames.outside, "text-muted-foreground"),
        disabled: cn(
          defaultClassNames.disabled,
          "text-muted-foreground [&>button]:opacity-50"
        ),
        hidden: cn(defaultClassNames.hidden, "invisible"),
        ...classNames,
      }}
      components={{
        DayButton: CalendarDayButton,
        Chevron: CalendarChevron,
        ...components,
      }}
      labels={{
        ...(props.locale?.labels?.labelDayButton === undefined
          ? { labelDayButton: labelCalendarDay }
          : {}),
        ...(previousMonthLabel === undefined
          ? {}
          : { labelPrevious: () => previousMonthLabel }),
        ...(nextMonthLabel === undefined
          ? {}
          : { labelNext: () => nextMonthLabel }),
        ...labels,
      }}
    />
  )
}

function CalendarChevron({
  className,
  orientation = "down",
}: React.ComponentProps<typeof Chevron>) {
  const Icon = chevrons[orientation]
  return <Icon aria-hidden="true" className={cn("size-4", className)} />
}

function CalendarDayButton({
  className,
  modifiers,
  ...props
}: React.ComponentProps<typeof DayButton>) {
  return (
    <DayButton
      {...props}
      modifiers={modifiers}
      className={cn(
        className,
        modifiers.range_middle && "rounded-none bg-muted text-foreground",
        modifiers.selected &&
          !modifiers.range_middle &&
          "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
        modifiers.range_start && !modifiers.range_end && "rounded-e-none",
        modifiers.range_end && !modifiers.range_start && "rounded-s-none"
      )}
    />
  )
}

export { Calendar, CalendarDayButton }
export type { DateRange } from "react-day-picker"
