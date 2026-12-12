"use client"

import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { cva } from "class-variance-authority"
import { cn } from "cn"

// Ours: the layout and the size go through cva because the style transform
// only resolves a cn-* name that is a plain string, not one behind a
// condition. They come after upstream's classes and before the caller's
// className, and set no data-orientation or data-size (upstream's group and
// item have neither, and upstream's selectors read a child's data-size).
// `horizontal` is the same in every style, so it is plain classes.
const radioGroupVariants = cva("", {
  variants: {
    orientation: {
      vertical: "",
      horizontal: "flex flex-wrap",
    },
  },
})

const radioGroupItemVariants = cva("", {
  variants: {
    size: {
      default: "",
      lg: "cn-radio-group-item-size-lg",
    },
  },
})

function RadioGroup({
  className,
  orientation = "vertical",
  ...props
}: RadioGroupPrimitive.Props & {
  /** Layout of the choices. `horizontal` lays them in a row that wraps. */
  orientation?: "vertical" | "horizontal"
}) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn(
        "cn-radio-group w-full",
        radioGroupVariants({ orientation }),
        className
      )}
      {...props}
    />
  )
}

function RadioGroupItem({
  className,
  size = "default",
  ...props
}: RadioPrimitive.Root.Props & {
  /** Circle size. `lg` is one step larger than the default, dot included. */
  size?: "default" | "lg"
}) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-group-item"
      className={cn(
        "cn-radio-group-item group/radio-group-item peer relative aspect-square shrink-0 border outline-none after:absolute after:-inset-x-3 after:-inset-y-2 disabled:cursor-not-allowed disabled:opacity-50",
        radioGroupItemVariants({ size }),
        className
      )}
      {...props}
    >
      <RadioPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="cn-radio-group-indicator"
      >
        <span className="cn-radio-group-indicator-icon" />
      </RadioPrimitive.Indicator>
    </RadioPrimitive.Root>
  )
}

export { RadioGroup, RadioGroupItem }
