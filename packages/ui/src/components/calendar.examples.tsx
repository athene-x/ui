"use client"

import type * as React from "react"
import { labelDayButton } from "react-day-picker"

import { Calendar } from "@athene-x/ui/components/calendar"

// Upstream names a day button "Thursday, November 12th, 2026", which does not
// contain the visible "12" as a word (axe: label-content-name-mismatch), so
// these calendars put the number first. Two calendars on a page need their
// own navigation names (axe: landmark-unique).
const labelsFor = (
  nav: string
): NonNullable<React.ComponentProps<typeof Calendar>["labels"]> => ({
  labelNav: () => nav,
  labelDayButton: (date, modifiers, options, dateLib) =>
    `${date.getDate()}, ${labelDayButton(date, modifiers, options, dateLib)}`,
})

const november = new Date(2026, 10, 1)
const day = (number: number) => new Date(2026, 10, number)

// `size="lg"`: larger day cells.
export function Sizes() {
  return (
    <div className="flex flex-wrap items-start gap-8">
      <div className="grid gap-2">
        <p className="text-sm font-medium">Default</p>
        <Calendar
          labels={labelsFor("Default calendar")}
          mode="single"
          defaultMonth={november}
          today={day(12)}
          selected={day(18)}
          className="rounded-lg border"
        />
      </div>
      <div className="grid gap-2">
        <p className="text-sm font-medium">Large</p>
        <Calendar
          labels={labelsFor("Large calendar")}
          size="lg"
          mode="single"
          defaultMonth={november}
          today={day(12)}
          selected={day(18)}
          className="rounded-lg border"
        />
      </div>
    </div>
  )
}
