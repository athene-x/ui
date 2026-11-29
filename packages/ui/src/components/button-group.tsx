import { cloneElement } from "react"
import type * as React from "react"

import { Separator } from "@athene-x/ui/components/separator"
import { cn } from "@athene-x/ui/lib/utils"

type GroupOrientation = "horizontal" | "vertical"

const groupOrientations = {
  horizontal: [
    "[&>:not([hidden],[type=hidden],[aria-hidden=true],.sr-only):has(~:not([hidden],[type=hidden],[aria-hidden=true],.sr-only))]:rounded-e-none",
    "[&>:not([hidden],[type=hidden],[aria-hidden=true],.sr-only)~:not([hidden],[type=hidden],[aria-hidden=true],.sr-only)]:rounded-s-none",
    "[&>:not([hidden],[type=hidden],[aria-hidden=true],.sr-only)~:not([hidden],[type=hidden],[aria-hidden=true],.sr-only)]:-ms-(--control-border-width)",
  ],
  vertical: [
    "flex-col",
    "[&>:not([hidden],[type=hidden],[aria-hidden=true],.sr-only):has(~:not([hidden],[type=hidden],[aria-hidden=true],.sr-only))]:rounded-b-none",
    "[&>:not([hidden],[type=hidden],[aria-hidden=true],.sr-only)~:not([hidden],[type=hidden],[aria-hidden=true],.sr-only)]:rounded-t-none",
    "[&>:not([hidden],[type=hidden],[aria-hidden=true],.sr-only)~:not([hidden],[type=hidden],[aria-hidden=true],.sr-only)]:-mt-(--control-border-width)",
  ],
}

function buttonGroupVariants({
  orientation = "horizontal",
}: { orientation?: GroupOrientation } = {}) {
  return cn(
    "inline-flex w-fit max-w-full min-w-0 items-stretch rounded-md shadow-(--control-shadow)",
    "[&>*]:shadow-none [&>*:focus-visible]:relative [&>*:focus-visible]:z-10 [&>[data-slot=select-trigger]]:w-auto [&>input:not([aria-hidden=true])]:min-w-0",
    groupOrientations[orientation]
  )
}

type Render = {
  /** Element that forwards the group part's props and children. */
  render?: React.ReactElement<{ className?: string }>
}

/** Joins adjacent controls visually while each control retains its normal tab stop. */
function ButtonGroup({
  orientation = "horizontal",
  className,
  render,
  ...props
}: React.ComponentProps<"div"> &
  Render & {
    /** Controls sit beside each other by default or stack vertically. */
    orientation?: GroupOrientation
  }) {
  const elementProps = {
    "data-slot": "button-group",
    "data-orientation": orientation,
    role: "group",
    ...props,
    className: cn(
      buttonGroupVariants({ orientation }),
      className,
      render?.props.className
    ),
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

function ButtonGroupText({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & Render) {
  const elementProps = {
    "data-slot": "button-group-text",
    ...props,
    className: cn(
      "flex min-h-9 min-w-0 items-center gap-2 rounded-md border-(length:--control-border-width) border-input bg-muted px-3 text-sm/snug font-(weight:--control-font-weight) wrap-anywhere text-foreground",
      className,
      render?.props.className
    ),
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

/** A visual divider. Use horizontal for a vertically stacked group. */
function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  decorative = true,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      decorative={decorative}
      {...props}
      className={cn(
        "relative z-1 self-stretch bg-input data-[orientation=horizontal]:w-auto data-[orientation=vertical]:h-auto",
        className
      )}
    />
  )
}

export {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  buttonGroupVariants,
}
