import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type SeparatorProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Direction of the line. Vertical separators stretch in flex layouts. */
  orientation?: "horizontal" | "vertical"
  /** Hide the line from assistive technology when it is only visual. */
  decorative?: boolean
  /** Element to render in place of the default div. */
  render?: React.ReactElement<{ className?: string }>
}

function Separator({
  className,
  orientation = "horizontal",
  decorative = false,
  render,
  ...props
}: SeparatorProps) {
  const elementProps = {
    "data-slot": "separator",
    "data-orientation": orientation,
    ...props,
    role: decorative ? undefined : "separator",
    "aria-hidden": decorative ? true : props["aria-hidden"],
    "aria-orientation": decorative ? undefined : orientation,
    className: cn(
      "shrink-0 bg-border data-[orientation=horizontal]:h-(--surface-border-width) data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-(--surface-border-width) data-[orientation=vertical]:self-stretch",
      className,
      render?.props.className
    ),
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

export { Separator }
