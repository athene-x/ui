"use client"

import { useState } from "react"

import { DatePicker, type DateRange } from "@athene-x/ui/components/date-picker"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TimePicker } from "@athene-x/ui/components/time-picker"

const format = new Intl.DateTimeFormat("en", { dateStyle: "medium" })

export function DateExample() {
  const [range, setRange] = useState<DateRange>()
  const [issued, setIssued] = useState<Date>()
  const [today] = useState(() => new Date())

  const summary = range?.from
    ? range.to
      ? format.formatRange(range.from, range.to)
      : `Starting ${format.format(range.from)}`
    : "No dates selected"

  return (
    <FieldGroup className="max-w-sm">
      <Field>
        <FieldLabel id="reporting-period-label" htmlFor="reporting-period">
          Reporting period
        </FieldLabel>
        <DatePicker
          id="reporting-period"
          aria-labelledby="reporting-period-label"
          mode="range"
          value={range ?? null}
          onValueChange={setRange}
          aria-describedby="reporting-period-summary"
        />
        <FieldDescription id="reporting-period-summary">
          {summary}
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel id="issued-on-label" htmlFor="issued-on">
          Issued at
        </FieldLabel>
        <DatePicker
          id="issued-on"
          aria-labelledby="issued-on-label"
          withTime
          value={issued ?? null}
          onValueChange={setIssued}
          calendar={{ disabled: { after: today } }}
        />
        <FieldDescription>Future dates are not available.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Send reminders at</FieldLabel>
        <TimePicker defaultValue="09:00" min="07:00" max="19:00" step={30} />
        <FieldDescription>
          Between 07:00 and 19:00, every half hour.
        </FieldDescription>
      </Field>
    </FieldGroup>
  )
}
