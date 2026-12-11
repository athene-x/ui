import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const toggleVariants = cva(
  [
    "inline-flex max-w-full shrink-0 items-center justify-center gap-2 rounded-md border-(length:--control-border-width) text-sm/relaxed font-(weight:--control-font-weight) wrap-anywhere text-foreground shadow-(--control-shadow) transition-colors outline-none motion-reduce:transition-none",
    "hover:bg-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
    "aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary",
    "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default: "border-transparent bg-transparent",
        outline: "border-input bg-background",
      },
      size: {
        default: "min-h-9 min-w-9 px-3",
        sm: "min-h-8 min-w-8 px-2.5",
        lg: "min-h-10 min-w-10 px-3.5",
        icon: "size-9",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ToggleProps<Value extends string> = Omit<
  TogglePrimitive.Props<Value>,
  "className"
> &
  VariantProps<typeof toggleVariants> & {
    className?: string
    /** Keep the accessible name stable when the pressed state changes. */
    children?: React.ReactNode
  }

function Toggle<Value extends string = string>({
  className,
  variant = "default",
  size = "default",
  ...props
}: ToggleProps<Value>) {
  return (
    <TogglePrimitive<Value>
      data-slot="toggle"
      data-variant={variant}
      data-size={size}
      {...props}
      className={cn(toggleVariants({ variant, size }), className)}
    />
  )
}

export { Toggle, toggleVariants }
