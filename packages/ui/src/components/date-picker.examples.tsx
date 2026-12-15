import { Fragment } from "react"

import { DatePicker } from "@athene-x/ui/components/date-picker"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"

const sizes = ["default", "lg"] as const

const day = (number: number) => new Date(2026, 10, number)

// Every picker starts on a value: the trigger's muted placeholder on maia's
// outline Button is under 4.5:1.

export function Basic() {
  return (
    <div className="w-64">
      <DatePicker aria-label="Invoice date" defaultValue={day(5)} />
    </div>
  )
}

export function Range() {
  return (
    <div className="w-72">
      <DatePicker
        mode="range"
        aria-label="Reporting period"
        defaultValue={{ from: day(3), to: day(6) }}
      />
    </div>
  )
}

export function WithTime() {
  return (
    <div className="w-72">
      <DatePicker
        withTime
        aria-label="Appointment"
        defaultValue={new Date(2026, 10, 5, 10, 0)}
      />
    </div>
  )
}

// A plain Field has no ids of its own: the label's id names the trigger
// together with the value, and the description's id describes it.
export function InField() {
  return (
    <Field className="w-64">
      <FieldLabel id="example-start-label" htmlFor="example-start">
        Start date
      </FieldLabel>
      <DatePicker id="example-start" defaultValue={day(5)} />
      <FieldDescription id="example-start-hint">
        The first day the plan is billed.
      </FieldDescription>
    </Field>
  )
}

export function Matrix() {
  return (
    <div className="grid w-64 gap-2">
      {sizes.map((size) => (
        <Fragment key={size}>
          <DatePicker
            size={size}
            aria-label={`${size} filled`}
            defaultValue={day(5)}
          />
          <DatePicker
            size={size}
            aria-label={`${size} not clearable`}
            defaultValue={day(5)}
            clearable={false}
          />
          <DatePicker
            size={size}
            aria-label={`${size} invalid`}
            defaultValue={day(5)}
            invalid
          />
          <DatePicker
            size={size}
            aria-label={`${size} disabled`}
            defaultValue={day(5)}
            disabled
          />
          <DatePicker
            size={size}
            mode="range"
            aria-label={`${size} range`}
            defaultValue={{ from: day(3), to: day(6) }}
          />
          <DatePicker
            size={size}
            withTime
            aria-label={`${size} time`}
            defaultValue={new Date(2026, 10, 5, 9, 0)}
          />
          <DatePicker
            size={size}
            mode="range"
            withTime
            aria-label={`${size} range time`}
            defaultValue={{
              from: new Date(2026, 10, 3, 9, 0),
              to: new Date(2026, 10, 6, 17, 0),
            }}
          />
          <DatePicker
            size={size}
            aria-label={`${size} long`}
            defaultValue={day(12)}
            formatOptions={{ dateStyle: "full" }}
            locale="th"
          />
        </Fragment>
      ))}
    </div>
  )
}
