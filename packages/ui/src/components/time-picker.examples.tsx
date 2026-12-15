import { Fragment } from "react"

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TimePicker } from "@athene-x/ui/components/time-picker"

const controlSizes = ["default", "lg"] as const

export function Basic() {
  return (
    <div className="w-56">
      <TimePicker aria-label="Start time" defaultValue="09:30" />
    </div>
  )
}

export function Limits() {
  return (
    <div className="w-56">
      <TimePicker
        aria-label="Delivery slot"
        min="09:00"
        max="17:00"
        step={30}
        defaultValue="09:30"
      />
    </div>
  )
}

// A plain Field has no ids of its own: `htmlFor` and `id` name the input.
export function InField() {
  return (
    <Field className="w-64">
      <FieldLabel htmlFor="example-appointment">Appointment time</FieldLabel>
      <TimePicker id="example-appointment" defaultValue="14:00" />
      <FieldDescription>In the branch's time zone.</FieldDescription>
    </Field>
  )
}

export function Matrix() {
  return (
    <div className="grid w-56 gap-2">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          <TimePicker controlSize={controlSize} aria-label="empty" />
          <TimePicker
            controlSize={controlSize}
            aria-label="read only"
            defaultValue="09:30"
            readOnly
          />
          <TimePicker
            controlSize={controlSize}
            aria-label="limited"
            defaultValue="09:30"
            min="09:00"
            max="17:00"
            step={30}
          />
          <TimePicker
            controlSize={controlSize}
            aria-label="invalid"
            defaultValue="08:00"
            aria-invalid
          />
          <TimePicker
            controlSize={controlSize}
            aria-label="disabled"
            defaultValue="08:00"
            disabled
          />
        </Fragment>
      ))}
    </div>
  )
}
