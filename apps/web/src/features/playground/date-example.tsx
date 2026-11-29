"use client"

import { useState } from "react"
import { Calendar, type DateRange } from "@athene-x/ui/components/calendar"

const format = new Intl.DateTimeFormat("en", { dateStyle: "medium" })

export function DateExample() {
  const [range, setRange] = useState<DateRange>()

  const summary = range?.from
    ? range.to
      ? format.formatRange(range.from, range.to)
      : `Starting ${format.format(range.from)}`
    : "No dates selected"

  return (
    <div className="grid gap-3">
      <Calendar
        aria-label="Reporting period"
        mode="range"
        min={1}
        size="sm"
        selected={range}
        onSelect={setRange}
      />
      <output className="text-sm text-muted-foreground">{summary}</output>
    </div>
  )
}
