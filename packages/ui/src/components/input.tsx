import { Input as InputPrimitive } from "@base-ui/react/input"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

// Ours: the height goes through cva because the style transform only resolves
// a cn-* name that is a plain string, not one behind a condition. It comes
// after upstream's classes and before the caller's className. `size` stays
// the HTML attribute (character width), so the prop is `controlSize`.
const inputVariants = cva("", {
  variants: {
    controlSize: {
      default: "",
      lg: "cn-input-control-size-lg",
    },
  },
})

function Input({
  className,
  type,
  controlSize = "default",
  ...props
}: React.ComponentProps<"input"> & {
  /** Height. `lg` is as high as a `Button` of size `lg`. */
  controlSize?: "default" | "lg"
}) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "cn-input w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        inputVariants({ controlSize }),
        className
      )}
      {...props}
    />
  )
}

export { Input }
