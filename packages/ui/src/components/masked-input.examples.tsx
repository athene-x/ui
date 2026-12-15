import { Fragment } from "react"

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { MaskedInput } from "@athene-x/ui/components/masked-input"
import { masks } from "@athene-x/ui/lib/mask"

const controlSizes = ["default", "lg"] as const

export function Presets() {
  return (
    <div className="grid w-64 gap-3">
      <MaskedInput
        mask={masks.thaiMobile}
        type="tel"
        aria-label="Mobile"
        defaultValue="0812345678"
      />
      <MaskedInput
        mask={masks.thaiLandline}
        type="tel"
        aria-label="Landline"
        defaultValue="021234567"
      />
      <MaskedInput
        mask={masks.thaiId}
        aria-label="National ID"
        defaultValue="1103700000003"
      />
      <MaskedInput
        mask={masks.card}
        aria-label="Card"
        defaultValue="4242424242424242"
      />
    </div>
  )
}

export function CustomMask() {
  return (
    <div className="grid w-64 gap-3">
      <MaskedInput
        mask="AAA-####"
        aria-label="Product code"
        defaultValue="abc2345"
      />
      <MaskedInput
        mask="+66 ## ### ####"
        type="tel"
        aria-label="International"
        defaultValue="812345678"
      />
    </div>
  )
}

// A plain Field has no ids of its own: `htmlFor` and `id` name the input.
export function InField() {
  return (
    <Field className="w-72">
      <FieldLabel htmlFor="example-national-id">National ID</FieldLabel>
      <MaskedInput
        id="example-national-id"
        mask={masks.thaiId}
        defaultValue="1103700000003"
      />
      <FieldDescription>The 13 digits on the ID card.</FieldDescription>
    </Field>
  )
}

export function Matrix() {
  return (
    <div className="grid w-64 gap-2">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          <MaskedInput
            mask={masks.thaiMobile}
            controlSize={controlSize}
            type="tel"
            aria-label={`${controlSize} empty`}
          />
          <MaskedInput
            mask={masks.thaiId}
            controlSize={controlSize}
            aria-label={`${controlSize} filled`}
            defaultValue="1103700000003"
          />
          <MaskedInput
            mask={masks.card}
            controlSize={controlSize}
            aria-label={`${controlSize} invalid`}
            aria-invalid
            defaultValue="4242"
          />
          <MaskedInput
            mask={masks.thaiLandline}
            controlSize={controlSize}
            aria-label={`${controlSize} disabled`}
            defaultValue="021234567"
            disabled
          />
          <MaskedInput
            mask="AAA-####"
            controlSize={controlSize}
            aria-label={`${controlSize} read only`}
            defaultValue="abc2345"
            readOnly
          />
        </Fragment>
      ))}
    </div>
  )
}
