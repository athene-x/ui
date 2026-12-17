"use client"

import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"
import { cn } from "cn"

// Ours: a decorative line has no `separator` role and no `aria-orientation`,
// and is hidden from assistive technology. Base UI still sets
// `data-orientation`, which the classes read. Spread after the caller's props,
// so `decorative` wins over a `role` or `aria-hidden` of theirs.
const decorativeProps = {
  role: undefined,
  "aria-orientation": undefined,
  "aria-hidden": true,
} as const

function Separator({
  className,
  orientation = "horizontal",
  decorative = false,
  ...props
}: SeparatorPrimitive.Props & {
  /** Hides the line from assistive technology when it is only visual. */
  decorative?: boolean
}) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
        className
      )}
      {...props}
      {...(decorative ? decorativeProps : undefined)}
    />
  )
}

export { Separator }
