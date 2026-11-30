import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type LabelProps = React.ComponentProps<"label"> & {
  /** Matches the appearance of a disabled control. Disable the control itself too. */
  disabled?: boolean
  /** Custom element. Render a native label to retain association via htmlFor. */
  render?: React.ReactElement<{ className?: string }>
}

function Label({ className, disabled, render, ...props }: LabelProps) {
  const elementProps = {
    "data-slot": "label",
    "data-disabled": disabled ? "" : undefined,
    ...props,
    className: cn(
      "flex min-w-0 items-center gap-2 text-sm/snug font-(weight:--control-font-weight) wrap-anywhere",
      "group-data-disabled:text-muted-foreground peer-disabled:text-muted-foreground peer-data-disabled:text-muted-foreground has-[:disabled]:text-muted-foreground data-disabled:cursor-not-allowed data-disabled:text-muted-foreground",
      className,
      render?.props.className
    ),
  }

  return render ? (
    cloneElement(render, elementProps)
  ) : (
    <label {...elementProps} />
  )
}

export { Label }
