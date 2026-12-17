import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TimePicker } from "@athene-x/ui/components/time-picker"

// A plain Field has no ids of its own: `htmlFor` and `id` name the input.

export function Basic() {
  return (
    <Field className="w-56">
      <FieldLabel htmlFor="time-basic">Start time</FieldLabel>
      <TimePicker id="time-basic" defaultValue="09:30" />
    </Field>
  )
}

export function Limits() {
  return (
    <Field className="w-64">
      <FieldLabel htmlFor="time-slot">Delivery slot</FieldLabel>
      <TimePicker
        id="time-slot"
        aria-describedby="time-slot-hint"
        min="09:00"
        max="17:00"
        step={30}
        defaultValue="09:30"
      />
      <FieldDescription id="time-slot-hint">
        Every half hour from 09:00 to 17:00.
      </FieldDescription>
    </Field>
  )
}

export function Sizes() {
  return (
    <div className="grid w-56 gap-4">
      <Field>
        <FieldLabel htmlFor="time-size-default">Default</FieldLabel>
        <TimePicker id="time-size-default" defaultValue="08:00" />
      </Field>
      <Field>
        <FieldLabel htmlFor="time-size-lg">Large</FieldLabel>
        <TimePicker id="time-size-lg" controlSize="lg" defaultValue="08:00" />
      </Field>
    </div>
  )
}

export function Invalid() {
  return (
    <Field className="w-56" data-invalid="true">
      <FieldLabel htmlFor="time-invalid">Closes</FieldLabel>
      <TimePicker
        id="time-invalid"
        aria-invalid
        aria-describedby="time-invalid-error"
        defaultValue="07:00"
      />
      <FieldError id="time-invalid-error">
        Closing time is before opening time.
      </FieldError>
    </Field>
  )
}

export function Disabled() {
  return (
    <Field className="w-56">
      <FieldLabel htmlFor="time-disabled">Opens</FieldLabel>
      <TimePicker id="time-disabled" defaultValue="08:00" disabled />
    </Field>
  )
}
