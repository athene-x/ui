import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field"
import { cn } from "cn"
import type * as React from "react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
} from "@athene-x/ui/components/input-group"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { warnOnce } from "@athene-x/ui/lib/warn"

// `prefix` is also an HTML attribute (a string); ours takes any node.
type NumberFieldProps = Omit<
  NumberFieldPrimitive.Root.Props,
  "className" | "prefix"
> & {
  className?: string
  /** Height. `lg` is as high as a `Button` of size `lg`. */
  size?: "default" | "lg"
  /** Shown before the number, such as a currency sign. */
  prefix?: React.ReactNode
  /** Shown after the number, such as a unit. */
  suffix?: React.ReactNode
  /** Hides the increment and decrement buttons; the keyboard and wheel still step. */
  showSteppers?: boolean
  /** Accessible names of the stepper buttons, for translated apps. */
  incrementLabel?: string
  decrementLabel?: string
  placeholder?: string
  /** Marks the control invalid when used outside a Field. */
  invalid?: boolean
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
}

function NumberField({
  className,
  size = "default",
  prefix,
  suffix,
  showSteppers = true,
  incrementLabel = "Increase",
  decrementLabel = "Decrease",
  placeholder,
  invalid,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: NumberFieldProps) {
  if (
    props.min !== undefined &&
    props.max !== undefined &&
    props.min > props.max
  ) {
    warnOnce(
      `NumberField: min (${props.min}) is greater than max (${props.max}), so no value is valid.`
    )
  }

  const buttonSize = size === "lg" ? "icon-sm" : "icon-xs"

  // Base UI makes a stepper at its bound natively `disabled`, which matches
  // InputGroup's `has-disabled`: in nova and lyra that dims the whole group
  // as if the field were disabled. With `focusableWhenDisabled` it is
  // `aria-disabled` instead, as Base UI already makes a read-only field's
  // steppers. Button's own `disabled:` look is restated under
  // `aria-disabled:`, so both look unavailable, the read-only ones too.

  return (
    <NumberFieldPrimitive.Root
      data-slot="number-field"
      {...props}
      className={cn("w-full min-w-0", className)}
    >
      <NumberFieldPrimitive.Group render={<InputGroup size={size} />}>
        {(showSteppers || prefix != null) && (
          <InputGroupAddon>
            {showSteppers && (
              <NumberFieldPrimitive.Decrement
                aria-label={decrementLabel}
                render={
                  <InputGroupButton
                    size={buttonSize}
                    focusableWhenDisabled
                    className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
                  />
                }
              >
                <IconPlaceholder
                  lucide="MinusIcon"
                  tabler="IconMinus"
                  hugeicons="MinusSignIcon"
                  phosphor="MinusIcon"
                  remixicon="RiSubtractLine"
                  aria-hidden="true"
                />
              </NumberFieldPrimitive.Decrement>
            )}
            {prefix != null && <InputGroupText>{prefix}</InputGroupText>}
          </InputGroupAddon>
        )}
        {/* Not rendered as InputGroupInput: its Base UI Input is a Field
            control of its own, which in a Field with a `name` gives the text
            box that name too, so a form gets the value twice. The slot and
            classes are those of InputGroupInput (input-group.tsx) and Input
            (input.tsx); keep them in step when either is merged. */}
        <NumberFieldPrimitive.Input
          data-slot="input-group-control"
          // Only when given: Base UI merges an undefined value over the
          // label and description ids that Field sets.
          {...(ariaLabel !== undefined && { "aria-label": ariaLabel })}
          {...(ariaLabelledBy !== undefined && {
            "aria-labelledby": ariaLabelledBy,
          })}
          {...(ariaDescribedBy !== undefined && {
            "aria-describedby": ariaDescribedBy,
          })}
          placeholder={placeholder}
          aria-invalid={invalid || ariaInvalid || undefined}
          // Input's classes, then InputGroupInput's over them, merged as there.
          className={cn(
            "cn-input w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
            "cn-input-group-input flex-1 tabular-nums"
          )}
        />
        {(showSteppers || suffix != null) && (
          <InputGroupAddon align="inline-end">
            {suffix != null && <InputGroupText>{suffix}</InputGroupText>}
            {showSteppers && (
              <NumberFieldPrimitive.Increment
                aria-label={incrementLabel}
                render={
                  <InputGroupButton
                    size={buttonSize}
                    focusableWhenDisabled
                    className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
                  />
                }
              >
                <IconPlaceholder
                  lucide="PlusIcon"
                  tabler="IconPlus"
                  hugeicons="PlusSignIcon"
                  phosphor="PlusIcon"
                  remixicon="RiAddLine"
                  aria-hidden="true"
                />
              </NumberFieldPrimitive.Increment>
            )}
          </InputGroupAddon>
        )}
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  )
}

export { NumberField }
export type { NumberFieldProps }
