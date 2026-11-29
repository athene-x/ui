import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type KeyElementProps = React.ComponentProps<"kbd"> & {
  /** Custom element for the key or shortcut. Use a kbd element to retain its semantics. */
  render?: React.ReactElement<{ className?: string }>
}

type KbdProps = KeyElementProps & {
  /** Use a smaller keycap in compact controls and menus. */
  size?: "default" | "sm"
}

function Kbd({ className, size = "default", render, ...props }: KbdProps) {
  const elementProps = {
    "data-slot": "kbd",
    "data-size": size,
    ...props,
    className: cn(
      "inline-flex min-h-6 min-w-6 items-center justify-center gap-1 rounded-sm border-(length:--control-border-width) border-border bg-muted px-1.5 align-middle font-mono text-xs leading-tight font-(weight:--control-font-weight) text-foreground",
      "data-[size=sm]:min-h-5 data-[size=sm]:min-w-5 data-[size=sm]:px-1 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3",
      className,
      render?.props.className
    ),
  }

  return render ? cloneElement(render, elementProps) : <kbd {...elementProps} />
}

function KbdGroup({ className, render, ...props }: KeyElementProps) {
  const elementProps = {
    "data-slot": "kbd-group",
    ...props,
    className: cn(
      "inline-flex max-w-full flex-wrap items-center gap-1 align-middle",
      className,
      render?.props.className
    ),
  }

  return render ? cloneElement(render, elementProps) : <kbd {...elementProps} />
}

export { Kbd, KbdGroup }
