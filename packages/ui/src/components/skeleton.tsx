import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const variants = {
  block: "h-20 w-full rounded-md",
  text: "h-4 w-full rounded-sm",
  circle: "size-10 rounded-full",
}

type SkeletonProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Shape of the placeholder. Use className to match the content dimensions. */
  variant?: keyof typeof variants
  /** Element to render in place of the default div. */
  render?: React.ReactElement<{ className?: string }>
}

function Skeleton({
  className,
  variant = "block",
  render,
  ...props
}: SkeletonProps) {
  const elementProps = {
    "data-slot": "skeleton",
    ...props,
    "aria-hidden": true,
    className: cn(
      "block max-w-full shrink-0 bg-muted motion-safe:animate-pulse",
      variants[variant],
      className,
      render?.props.className
    ),
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

export { Skeleton }
