import type { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"
import type * as React from "react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { warnOnce } from "@athene-x/ui/lib/warn"

type TimePickerProps = Omit<
  React.ComponentProps<typeof InputGroupInput>,
  "className" | "type" | "value" | "defaultValue" | "step" | "min" | "max"
> & {
  className?: string
  /** Height. `lg` is as high as a `Button` of size `lg`. */
  controlSize?: "default" | "lg"
  /** Time as `HH:mm` in 24-hour notation (`HH:mm:ss` with a `step` under a minute), or `""` for none. The browser shows it in the person's own format. */
  value?: string
  defaultValue?: string
  /** Called with the new time, as `HH:mm`, `HH:mm:ss` with a `step` under a minute, or `""`. */
  onValueChange?: InputPrimitive.Props["onValueChange"]
  /** Earliest and latest allowed time, as `HH:mm`. */
  min?: string
  max?: string
  /** Minute increment. Browsers offer these steps in their picker and reject other values. */
  step?: number
}

// Seconds too: with a `step` under a minute the browser shows them and emits
// `HH:mm:ss`, also when they are zero.
const timePattern = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?$/

function TimePicker({
  className,
  controlSize = "default",
  value,
  defaultValue,
  min,
  max,
  step,
  ...props
}: TimePickerProps) {
  for (const [name, time] of Object.entries({
    value,
    defaultValue,
    min,
    max,
  })) {
    if (time && !timePattern.test(time)) {
      warnOnce(
        `TimePicker: ${name}="${time}" is not an HH:mm or HH:mm:ss time in 24-hour notation, so the browser ignores it.`
      )
    }
  }

  return (
    <div data-slot="time-picker" className={cn("w-full min-w-0", className)}>
      <InputGroup size={controlSize}>
        <InputGroupAddon>
          <IconPlaceholder
            lucide="ClockIcon"
            tabler="IconClock"
            hugeicons="Clock01Icon"
            phosphor="ClockIcon"
            remixicon="RiTimeLine"
            aria-hidden="true"
          />
        </InputGroupAddon>
        <InputGroupInput
          type="time"
          value={value}
          defaultValue={defaultValue}
          min={min}
          max={max}
          step={step !== undefined && step > 0 ? step * 60 : undefined}
          {...props}
          // The native picker indicator keeps its own icon; the clock on the start is ours.
          className="tabular-nums scheme-light dark:scheme-dark [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 [&::-webkit-calendar-picker-indicator]:hover:opacity-100"
        />
      </InputGroup>
    </div>
  )
}

export { TimePicker }
export type { TimePickerProps }
