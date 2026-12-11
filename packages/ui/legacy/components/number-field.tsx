import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field"
import { IconMinus, IconPlus } from "@tabler/icons-react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

const sizes = {
  sm: "h-8 [--number-field-button:--spacing(7)]",
  default: "h-9 [--number-field-button:--spacing(8)]",
  lg: "h-10 [--number-field-button:--spacing(9)]",
}

type NumberFieldProps = Omit<NumberFieldPrimitive.Root.Props, "className"> & {
  className?: string
  /** Height of the control, matching Input and Select. */
  size?: keyof typeof sizes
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

const stepperClassName =
  "flex w-(--number-field-button) shrink-0 cursor-default items-center justify-center text-muted-foreground outline-none select-none transition-colors motion-reduce:transition-none hover:not-data-disabled:bg-muted hover:not-data-disabled:text-foreground active:not-data-disabled:bg-muted/70 data-disabled:opacity-50 [&_svg]:size-4"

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

  return (
    <NumberFieldPrimitive.Root
      data-slot="number-field"
      data-size={size}
      {...props}
      className={cn("w-full min-w-0", className)}
    >
      <NumberFieldPrimitive.Group
        data-slot="number-field-group"
        className={cn(
          "flex w-full min-w-0 items-stretch overflow-hidden rounded-md border-(length:--control-border-width) border-input bg-background text-sm/relaxed text-foreground shadow-(--control-shadow) transition-colors motion-reduce:transition-none",
          "has-[input:disabled]:bg-muted has-[input:disabled]:text-muted-foreground has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring/50 has-[input[readonly]]:bg-muted/50",
          "has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]:focus-visible]:ring-destructive/40",
          sizes[size]
        )}
      >
        {showSteppers && (
          <NumberFieldPrimitive.Decrement
            data-slot="number-field-decrement"
            aria-label={decrementLabel}
            className={cn(stepperClassName, "border-e border-input")}
          >
            <IconMinus aria-hidden="true" />
          </NumberFieldPrimitive.Decrement>
        )}
        {prefix != null && (
          <span
            data-slot="number-field-prefix"
            className="flex shrink-0 items-center ps-3 text-muted-foreground"
          >
            {prefix}
          </span>
        )}
        <NumberFieldPrimitive.Input
          data-slot="number-field-input"
          placeholder={placeholder}
          // Only when given: Base UI merges an undefined value over the
          // label and description ids that Field sets.
          {...(ariaLabel !== undefined && { "aria-label": ariaLabel })}
          {...(ariaLabelledBy !== undefined && {
            "aria-labelledby": ariaLabelledBy,
          })}
          {...(ariaDescribedBy !== undefined && {
            "aria-describedby": ariaDescribedBy,
          })}
          aria-invalid={invalid || undefined}
          className="min-w-0 flex-1 bg-transparent px-3 tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        {suffix != null && (
          <span
            data-slot="number-field-suffix"
            className="flex shrink-0 items-center pe-3 text-muted-foreground"
          >
            {suffix}
          </span>
        )}
        {showSteppers && (
          <NumberFieldPrimitive.Increment
            data-slot="number-field-increment"
            aria-label={incrementLabel}
            className={cn(stepperClassName, "border-s border-input")}
          >
            <IconPlus aria-hidden="true" />
          </NumberFieldPrimitive.Increment>
        )}
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  )
}

export { NumberField }
export type { NumberFieldProps }
