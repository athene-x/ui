import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"

import { cn } from "@athene-x/ui/lib/utils"

type RadioGroupProps<Value> = Omit<
  RadioGroupPrimitive.Props<Value>,
  "className"
> & {
  className?: string
  /** Layout of the choices. Horizontal groups wrap as space runs out. */
  orientation?: "vertical" | "horizontal"
}

function RadioGroup<Value = string>({
  className,
  orientation = "vertical",
  ...props
}: RadioGroupProps<Value>) {
  return (
    <RadioGroupPrimitive<Value>
      data-slot="radio-group"
      data-orientation={orientation}
      {...props}
      className={cn(
        "min-w-0 gap-x-4 gap-y-2",
        orientation === "horizontal" ? "flex flex-wrap items-center" : "grid",
        className
      )}
    />
  )
}

const sizes = {
  sm: "size-4 [&_[data-slot=radio-group-indicator]]:size-2",
  default: "size-5 [&_[data-slot=radio-group-indicator]]:size-2.5",
  lg: "size-6 [&_[data-slot=radio-group-indicator]]:size-3",
}

type RadioGroupItemProps<Value> = Omit<
  RadioPrimitive.Root.Props<Value>,
  "className" | "children"
> & {
  className?: string
  /** Size of the radio indicator. Pair it with a visible label. */
  size?: keyof typeof sizes
}

function RadioGroupItem<Value = string>({
  className,
  size = "default",
  ...props
}: RadioGroupItemProps<Value>) {
  return (
    <RadioPrimitive.Root<Value>
      data-slot="radio-group-item"
      data-size={size}
      {...props}
      className={cn(
        "peer relative inline-grid shrink-0 place-items-center rounded-full border-(length:--control-border-width) border-input bg-background shadow-(--control-shadow) transition-colors outline-none motion-reduce:transition-none",
        "after:absolute after:-inset-1 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 data-invalid:border-destructive data-invalid:focus-visible:ring-destructive/40 data-checked:border-primary",
        sizes[size],
        className
      )}
    >
      <RadioPrimitive.Indicator
        data-slot="radio-group-indicator"
        aria-hidden="true"
        className="rounded-full bg-primary"
      />
    </RadioPrimitive.Root>
  )
}

export { RadioGroup, RadioGroupItem }
