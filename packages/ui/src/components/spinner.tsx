import { IconLoader2 } from "@tabler/icons-react"
import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type SpinnerProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** Size of the loading glyph. */
  size?: "sm" | "default" | "lg"
  /** Loading status text for assistive technology. */
  loadingLabel?: string
  /** Also show the loading status text beside the glyph. */
  showLabel?: boolean
  /** Hide this spinner from assistive technology when a parent announces loading. */
  decorative?: boolean
  /** Element to render around the glyph and status text. */
  render?: React.ReactElement<{
    className?: string
    children?: React.ReactNode
  }>
}

function Spinner({
  className,
  size = "default",
  loadingLabel = "Loading",
  showLabel = false,
  decorative = false,
  render,
  ...props
}: SpinnerProps) {
  const elementProps = {
    "data-slot": "spinner",
    "data-size": size,
    ...props,
    role: decorative ? undefined : "status",
    "aria-hidden": decorative ? true : props["aria-hidden"],
    className: cn(
      "group/spinner inline-flex min-w-0 items-center gap-2 text-sm text-current",
      className,
      render?.props.className
    ),
    children: (
      <>
        <IconLoader2
          aria-hidden="true"
          className="size-4 shrink-0 group-data-[size=lg]/spinner:size-6 group-data-[size=sm]/spinner:size-3.5 motion-safe:animate-spin"
        />
        {showLabel ? (
          <span className="min-w-0 wrap-anywhere">{loadingLabel}</span>
        ) : decorative ? null : (
          <span className="sr-only">{loadingLabel}</span>
        )}
      </>
    ),
  }

  return render ? (
    cloneElement(render, elementProps)
  ) : (
    <span {...elementProps} />
  )
}

export { Spinner }
