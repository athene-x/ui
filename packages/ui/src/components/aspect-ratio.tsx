import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type AspectRatioProps = React.ComponentProps<"div"> & {
  /** Width divided by height. For example, use 16 / 9 for widescreen media. */
  ratio?: number
  /** Element to render in place of the default div. */
  render?: React.ReactElement<{
    className?: string
    style?: React.CSSProperties
  }>
}

function AspectRatio({
  className,
  ratio = 1,
  render,
  style,
  ...props
}: AspectRatioProps) {
  const validRatio = Number.isFinite(ratio) && ratio > 0
  if (process.env.NODE_ENV !== "production" && !validRatio) {
    console.warn("AspectRatio: ratio must be a positive finite number.")
  }

  const frameStyle: React.CSSProperties & { "--aspect-ratio": number } = {
    ...style,
    ...render?.props.style,
    "--aspect-ratio": validRatio ? ratio : 1,
  }

  const elementProps = {
    "data-slot": "aspect-ratio",
    ...props,
    style: frameStyle,
    className: cn(
      "relative aspect-(--aspect-ratio) w-full",
      className,
      render?.props.className
    ),
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

export { AspectRatio }
