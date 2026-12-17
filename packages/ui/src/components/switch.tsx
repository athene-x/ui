"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cva } from "class-variance-authority"
import { cn } from "cn"

// Ours: `lg` sets upstream's own data-size to "lg", and its two cn-* names go
// through cva because the style transform only resolves a name that is a
// plain string, not one behind a condition. They come after upstream's
// classes (and, on the track, before the caller's className). Their size
// rules are plain, not under data-[size=lg] (no upstream size rule matches
// "lg"), so a caller's plain class wins; only state variants and the rtl:
// twins of the thumb's travel remain.
const switchVariants = cva("", {
  variants: {
    size: {
      sm: "",
      default: "",
      lg: "cn-switch-size-lg",
    },
  },
})

const switchThumbVariants = cva("", {
  variants: {
    size: {
      sm: "",
      default: "",
      lg: "cn-switch-thumb-size-lg",
    },
  },
})

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default" | "lg"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "cn-switch peer group/switch relative inline-flex items-center transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        switchVariants({ size }),
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "cn-switch-thumb pointer-events-none block ring-0 transition-transform",
          switchThumbVariants({ size })
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
