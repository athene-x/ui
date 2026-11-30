"use client"

import { Input as InputPrimitive } from "@base-ui/react/input"
import { IconClock } from "@tabler/icons-react"

import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

const sizes = {
  sm: "h-8 ps-8 pe-2.5",
  default: "h-9 ps-9 pe-3",
  lg: "h-10 ps-10 pe-3.5",
}

type TimePickerProps = Omit<
  InputPrimitive.Props,
  "className" | "type" | "value" | "defaultValue" | "step" | "size"
> & {
  className?: string
  /** Height of the control, matching Input and Select. */
  size?: keyof typeof sizes
  /** Time as `HH:mm` in 24-hour notation, or `""` for none. The browser shows it in the person's own format. */
  value?: string
  defaultValue?: string
  /** Earliest and latest allowed time, as `HH:mm`. */
  min?: string
  max?: string
  /** Minute increment. Browsers offer these steps in their picker and reject other values. */
  step?: number
  /** Marks the control invalid, as a Field does for its control. */
  invalid?: boolean
}

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

function TimePicker({
  className,
  size = "default",
  value,
  defaultValue,
  min,
  max,
  step,
  invalid,
  ...props
}: TimePickerProps) {
  if (process.env.NODE_ENV !== "production") {
    for (const [name, time] of Object.entries({
      value,
      defaultValue,
      min,
      max,
    })) {
      if (time && !timePattern.test(time)) {
        warnOnce(
          `TimePicker: ${name}="${time}" is not an HH:mm time in 24-hour notation, so the browser ignores it.`
        )
      }
    }
  }

  return (
    <div
      data-slot="time-picker"
      data-size={size}
      className={cn(
        "group/time-picker relative inline-flex w-full min-w-0",
        className
      )}
    >
      <IconClock
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground group-has-disabled/time-picker:opacity-50"
      />
      <InputPrimitive
        type="time"
        data-slot="time-picker-input"
        value={value}
        defaultValue={defaultValue}
        min={min}
        max={max}
        step={step === undefined ? undefined : step * 60}
        aria-invalid={invalid || undefined}
        {...props}
        className={cn(
          "peer w-full min-w-0 rounded-md border-(length:--control-border-width) border-input bg-background text-sm/relaxed text-foreground tabular-nums scheme-light shadow-(--control-shadow) transition-colors outline-none motion-reduce:transition-none dark:scheme-dark",
          "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground [&[readonly]]:bg-muted/50",
          "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 data-invalid:border-destructive data-invalid:focus-visible:ring-destructive/40",
          // The native picker indicator keeps its own icon; the clock on the start is ours.
          "[&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 [&::-webkit-calendar-picker-indicator]:hover:opacity-100",
          sizes[size]
        )}
      />
    </div>
  )
}

export { TimePicker }
export type { TimePickerProps }
