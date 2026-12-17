import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { NumberField } from "@athene-x/ui/components/number-field"

// A plain Field has no ids of its own: `htmlFor` and `id` name the input.

export function Basic() {
  return (
    <Field className="w-56">
      <FieldLabel htmlFor="number-basic">Quantity</FieldLabel>
      <NumberField id="number-basic" defaultValue={10} />
    </Field>
  )
}

export function InField() {
  return (
    <Field className="w-64">
      <FieldLabel htmlFor="number-seats">Seats</FieldLabel>
      <NumberField
        id="number-seats"
        aria-describedby="number-seats-hint"
        defaultValue={12}
        min={1}
        max={500}
      />
      <FieldDescription id="number-seats-hint">
        One seat per team member.
      </FieldDescription>
    </Field>
  )
}

export function Bounds() {
  return (
    <Field className="w-56">
      <FieldLabel htmlFor="number-rating">Rating</FieldLabel>
      <NumberField
        id="number-rating"
        aria-describedby="number-rating-hint"
        defaultValue={10}
        min={0}
        max={10}
        step={2}
      />
      <FieldDescription id="number-rating-hint">
        From 0 to 10, in steps of 2.
      </FieldDescription>
    </Field>
  )
}

export function Format() {
  return (
    <div className="grid w-56 gap-4">
      <Field>
        <FieldLabel htmlFor="number-price">Price</FieldLabel>
        <NumberField
          id="number-price"
          defaultValue={499}
          prefix="฿"
          format={{ minimumFractionDigits: 2 }}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="number-discount">Discount</FieldLabel>
        <NumberField
          id="number-discount"
          defaultValue={0.25}
          step={0.05}
          min={0}
          max={1}
          format={{ style: "percent" }}
          showSteppers={false}
        />
      </Field>
    </div>
  )
}

export function Sizes() {
  return (
    <div className="grid w-56 gap-4">
      <Field>
        <FieldLabel htmlFor="number-size-default">Default</FieldLabel>
        <NumberField id="number-size-default" defaultValue={1} />
      </Field>
      <Field>
        <FieldLabel htmlFor="number-size-lg">Large</FieldLabel>
        <NumberField id="number-size-lg" size="lg" defaultValue={1} />
      </Field>
    </div>
  )
}

export function Invalid() {
  return (
    <Field className="w-56" data-invalid="true">
      <FieldLabel htmlFor="number-invalid">Seats</FieldLabel>
      <NumberField
        id="number-invalid"
        invalid
        aria-describedby="number-invalid-error"
        defaultValue={600}
      />
      <FieldError id="number-invalid-error">
        Your plan has 500 seats at most.
      </FieldError>
    </Field>
  )
}

export function Disabled() {
  return (
    <Field className="w-56">
      <FieldLabel htmlFor="number-disabled">Quantity</FieldLabel>
      <NumberField id="number-disabled" defaultValue={10} disabled />
    </Field>
  )
}
