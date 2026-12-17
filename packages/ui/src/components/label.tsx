"use client"

import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Ours: `disabled` dims the label as upstream dims one beside a disabled peer
// (opacity-50 in every style, so a plain class, not a cn-* name), after
// upstream's classes and before the caller's className.
const labelVariants = cva("", {
  variants: {
    disabled: {
      true: "cursor-not-allowed opacity-50",
      false: "",
    },
  },
})

function Label({
  className,
  disabled = false,
  render,
  ...props
}: React.ComponentProps<"label"> &
  RenderProp & {
    /** Looks like a disabled control. Disable the control itself too. */
    disabled?: boolean
  }) {
  // Ours: `render` goes through renderElement (no hook), so the element's own
  // props win and class names merge. Without it this is upstream's <label>.
  return renderElement(
    render,
    <label
      data-slot="label"
      className={cn(
        "cn-label flex items-center select-none group-data-[disabled=true]:pointer-events-none peer-disabled:cursor-not-allowed",
        labelVariants({ disabled }),
        className
      )}
      {...props}
    />
  )
}

export { Label }
