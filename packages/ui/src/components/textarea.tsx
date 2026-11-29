import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type TextareaProps = Omit<React.ComponentProps<"textarea">, "children"> & {
  /** Controls the padding and the minimum height when autoGrow is enabled. */
  size?: "sm" | "default"
  /** Grow with the text up to the maximum height, then scroll. Disable to use rows and manual resizing. */
  autoGrow?: boolean
  /** Element that forwards native textarea props. */
  render?: React.ReactElement<{ className?: string }>
}

function Textarea({
  className,
  size = "default",
  autoGrow = true,
  rows = 3,
  render,
  ...props
}: TextareaProps) {
  const elementProps = {
    "data-slot": "textarea",
    rows,
    ...props,
    className: cn(
      "block w-full min-w-0 rounded-md border-(length:--control-border-width) border-input bg-background text-sm/relaxed text-foreground shadow-(--control-shadow) transition-colors outline-none motion-reduce:transition-none",
      "placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground [&[readonly]]:bg-muted/50",
      "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 data-invalid:border-destructive data-invalid:focus-visible:ring-destructive/40",
      autoGrow
        ? "field-sizing-content max-h-64 resize-none overflow-y-auto"
        : "resize-y",
      size === "sm" ? "px-2.5 py-1.5" : "px-3 py-2",
      autoGrow && (size === "sm" ? "min-h-16" : "min-h-20"),
      className,
      render?.props.className
    ),
  }

  return render ? (
    cloneElement(render, elementProps)
  ) : (
    <textarea {...elementProps} />
  )
}

export { Textarea }
