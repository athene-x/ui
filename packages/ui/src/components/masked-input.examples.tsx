import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { MaskedInput } from "@athene-x/ui/components/masked-input"
import { masks } from "@athene-x/ui/lib/mask"

// A plain Field has no ids of its own: `htmlFor` and `id` name the input.

export function Presets() {
  return (
    <div className="grid w-64 gap-4">
      <Field>
        <FieldLabel htmlFor="mask-mobile">Mobile</FieldLabel>
        <MaskedInput
          id="mask-mobile"
          mask={masks.thaiMobile}
          type="tel"
          defaultValue="0812345678"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="mask-landline">Landline</FieldLabel>
        <MaskedInput
          id="mask-landline"
          mask={masks.thaiLandline}
          type="tel"
          defaultValue="021234567"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="mask-card">Card number</FieldLabel>
        <MaskedInput
          id="mask-card"
          mask={masks.card}
          defaultValue="4242424242424242"
        />
      </Field>
    </div>
  )
}

export function CustomMask() {
  return (
    <div className="grid w-64 gap-4">
      <Field>
        <FieldLabel htmlFor="mask-product">Product code</FieldLabel>
        <MaskedInput id="mask-product" mask="AAA-####" defaultValue="abc2345" />
      </Field>
      <Field>
        <FieldLabel htmlFor="mask-international">International</FieldLabel>
        <MaskedInput
          id="mask-international"
          mask="+66 ## ### ####"
          type="tel"
          defaultValue="812345678"
        />
      </Field>
    </div>
  )
}

export function InField() {
  return (
    <Field className="w-72">
      <FieldLabel htmlFor="mask-national-id">National ID</FieldLabel>
      <MaskedInput
        id="mask-national-id"
        aria-describedby="mask-national-id-hint"
        mask={masks.thaiId}
        defaultValue="1103700000003"
      />
      <FieldDescription id="mask-national-id-hint">
        The 13 digits on the ID card.
      </FieldDescription>
    </Field>
  )
}

export function Sizes() {
  return (
    <div className="grid w-64 gap-4">
      <Field>
        <FieldLabel htmlFor="mask-size-default">Default</FieldLabel>
        <MaskedInput
          id="mask-size-default"
          mask={masks.thaiMobile}
          type="tel"
          defaultValue="0812345678"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="mask-size-lg">Large</FieldLabel>
        <MaskedInput
          id="mask-size-lg"
          controlSize="lg"
          mask={masks.thaiMobile}
          type="tel"
          defaultValue="0812345678"
        />
      </Field>
    </div>
  )
}

export function Invalid() {
  return (
    <Field className="w-64" data-invalid="true">
      <FieldLabel htmlFor="mask-invalid">Card number</FieldLabel>
      <MaskedInput
        id="mask-invalid"
        aria-invalid
        aria-describedby="mask-invalid-error"
        mask={masks.card}
        defaultValue="4242"
      />
      <FieldError id="mask-invalid-error">Enter all 16 digits.</FieldError>
    </Field>
  )
}

export function Disabled() {
  return (
    <Field className="w-64">
      <FieldLabel htmlFor="mask-disabled">Landline</FieldLabel>
      <MaskedInput
        id="mask-disabled"
        mask={masks.thaiLandline}
        defaultValue="021234567"
        disabled
      />
    </Field>
  )
}
