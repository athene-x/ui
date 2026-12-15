import { Fragment } from "react"

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { NumberField } from "@athene-x/ui/components/number-field"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

const sizes = ["default", "lg"] as const

export function Basic() {
  return (
    <div className="w-56">
      <NumberField aria-label="Quantity" defaultValue={10} />
    </div>
  )
}

export function Bounds() {
  return (
    <div className="w-56">
      <NumberField
        aria-label="Rating"
        defaultValue={10}
        min={0}
        max={10}
        step={2}
      />
    </div>
  )
}

export function Format() {
  return (
    <div className="grid w-56 gap-3">
      <NumberField
        aria-label="Price"
        defaultValue={499}
        prefix="฿"
        format={{ minimumFractionDigits: 2 }}
      />
      <NumberField
        aria-label="Discount"
        defaultValue={0.25}
        step={0.05}
        min={0}
        max={1}
        format={{ style: "percent" }}
        showSteppers={false}
      />
    </div>
  )
}

export function InField() {
  return (
    <Field className="w-64">
      <FieldLabel htmlFor="example-seats">Seats</FieldLabel>
      <NumberField id="example-seats" defaultValue={12} min={1} max={500} />
      <FieldDescription>One seat per team member.</FieldDescription>
    </Field>
  )
}

export function Matrix() {
  return (
    <div className="grid w-56 gap-2">
      {sizes.map((size) => (
        <Fragment key={size}>
          <NumberField size={size} aria-label="empty" />
          <NumberField size={size} aria-label="value" defaultValue={12} />
          <NumberField
            size={size}
            aria-label="prefix and suffix"
            defaultValue={12}
            prefix={
              <IconPlaceholder
                lucide="WalletIcon"
                tabler="IconWallet"
                hugeicons="WalletIcon"
                phosphor="WalletIcon"
                remixicon="RiWalletLine"
                aria-hidden="true"
              />
            }
            suffix={
              <IconPlaceholder
                lucide="ShoppingCartIcon"
                tabler="IconShoppingCart"
                hugeicons="ShoppingCart01Icon"
                phosphor="ShoppingCartIcon"
                remixicon="RiShoppingCartLine"
                aria-hidden="true"
              />
            }
          />
          <NumberField
            size={size}
            aria-label="no steppers"
            defaultValue={12}
            showSteppers={false}
          />
          <NumberField
            size={size}
            aria-label="labels"
            defaultValue={12}
            incrementLabel="Add one"
            decrementLabel="Remove one"
          />
          <NumberField
            size={size}
            aria-label="invalid"
            defaultValue={12}
            invalid
          />
          <NumberField
            size={size}
            aria-label="disabled"
            defaultValue={12}
            disabled
          />
          <NumberField
            size={size}
            aria-label="read-only"
            defaultValue={12}
            readOnly
          />
        </Fragment>
      ))}
    </div>
  )
}
