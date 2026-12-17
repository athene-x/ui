import { DatePicker } from "@athene-x/ui/components/date-picker"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"

const day = (number: number) => new Date(2026, 10, number)

// A plain Field has no ids of its own: the label's id names the trigger
// together with the value, and the description's id describes it. Every
// picker starts on a value: the trigger's muted placeholder on maia's
// outline Button is under 4.5:1.

export function Basic() {
  return (
    <Field className="w-64">
      <FieldLabel id="date-basic-label" htmlFor="date-basic">
        Invoice date
      </FieldLabel>
      <DatePicker id="date-basic" defaultValue={day(5)} />
    </Field>
  )
}

export function InField() {
  return (
    <Field className="w-64">
      <FieldLabel id="date-start-label" htmlFor="date-start">
        Start date
      </FieldLabel>
      <DatePicker id="date-start" defaultValue={day(5)} />
      <FieldDescription id="date-start-hint">
        The first day the plan is billed.
      </FieldDescription>
    </Field>
  )
}

export function Range() {
  return (
    <Field className="w-72">
      <FieldLabel id="date-range-label" htmlFor="date-range">
        Reporting period
      </FieldLabel>
      <DatePicker
        id="date-range"
        mode="range"
        defaultValue={{ from: day(3), to: day(6) }}
      />
    </Field>
  )
}

export function WithTime() {
  return (
    <Field className="w-72">
      <FieldLabel id="date-time-label" htmlFor="date-time">
        Appointment
      </FieldLabel>
      <DatePicker
        id="date-time"
        withTime
        defaultValue={new Date(2026, 10, 5, 10, 0)}
      />
    </Field>
  )
}

export function RangeWithTime() {
  return (
    <Field className="w-80">
      <FieldLabel id="date-shift-label" htmlFor="date-shift">
        Shift
      </FieldLabel>
      <DatePicker
        id="date-shift"
        mode="range"
        withTime
        defaultValue={{
          from: new Date(2026, 10, 3, 9, 0),
          to: new Date(2026, 10, 6, 17, 0),
        }}
      />
    </Field>
  )
}

export function Sizes() {
  return (
    <div className="grid w-64 gap-4">
      <Field>
        <FieldLabel id="date-size-default-label" htmlFor="date-size-default">
          Default
        </FieldLabel>
        <DatePicker id="date-size-default" defaultValue={day(5)} />
      </Field>
      <Field>
        <FieldLabel id="date-size-lg-label" htmlFor="date-size-lg">
          Large
        </FieldLabel>
        <DatePicker id="date-size-lg" size="lg" defaultValue={day(5)} />
      </Field>
    </div>
  )
}

export function Locale() {
  return (
    <Field className="w-72">
      <FieldLabel id="date-thai-label" htmlFor="date-thai">
        วันที่นัดหมาย
      </FieldLabel>
      <DatePicker
        id="date-thai"
        locale="th"
        formatOptions={{ dateStyle: "long" }}
        defaultValue={day(12)}
      />
    </Field>
  )
}

export function Invalid() {
  return (
    <Field className="w-64" data-invalid="true">
      <FieldLabel id="date-invalid-label" htmlFor="date-invalid">
        Start date
      </FieldLabel>
      <DatePicker id="date-invalid" defaultValue={day(7)} />
      <FieldError id="date-invalid-error">Choose a weekday.</FieldError>
    </Field>
  )
}

export function Disabled() {
  return (
    <Field className="w-64" data-disabled="true">
      <FieldLabel id="date-disabled-label" htmlFor="date-disabled">
        Contract end
      </FieldLabel>
      <DatePicker id="date-disabled" defaultValue={day(30)} />
    </Field>
  )
}

// The two open examples render the popup with `defaultOpen`, below the
// trigger, so the screenshot and axe see the calendar too. The wrapper
// leaves room for the popup, which is portaled out of the Field. `today` is
// fixed so the screenshot does not change with the date.

export function Open() {
  return (
    <div className="h-96">
      <Field className="w-64">
        <FieldLabel id="date-open-label" htmlFor="date-open">
          Delivery date
        </FieldLabel>
        <DatePicker
          id="date-open"
          defaultOpen
          defaultValue={day(12)}
          calendar={{ today: day(9) }}
        />
      </Field>
    </div>
  )
}

export function OpenRangeWithTime() {
  return (
    <div className="h-[32rem]">
      <Field className="w-96">
        <FieldLabel id="date-open-shift-label" htmlFor="date-open-shift">
          Shift
        </FieldLabel>
        <DatePicker
          id="date-open-shift"
          mode="range"
          withTime
          defaultOpen
          calendar={{ today: day(9) }}
          defaultValue={{
            from: new Date(2026, 10, 3, 9, 0),
            to: new Date(2026, 10, 6, 17, 0),
          }}
        />
      </Field>
    </div>
  )
}
