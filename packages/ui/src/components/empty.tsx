import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type EmptyPartProps = React.ComponentProps<"div"> & {
  /** Element to render in place of the default div. */
  render?: React.ReactElement<{ className?: string }>
}

function renderPart(
  { className, render, ...props }: EmptyPartProps,
  slot: string,
  baseClassName: string
) {
  const elementProps = {
    "data-slot": slot,
    ...props,
    className: cn(baseClassName, className, render?.props.className),
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

type EmptyProps = EmptyPartProps & {
  /** Use an outline to define a standalone empty area. */
  variant?: "plain" | "outline"
  /** Padding density. */
  size?: "default" | "sm"
}

function Empty({ variant = "plain", size = "default", ...props }: EmptyProps) {
  return renderPart(
    props,
    "empty",
    cn(
      "flex w-full min-w-0 flex-col items-center justify-center gap-4 rounded-lg text-center text-sm wrap-anywhere",
      size === "sm" ? "p-4" : "p-6",
      variant === "outline" &&
        "border-(length:--surface-border-width) border-dashed border-border"
    )
  )
}

function EmptyHeader(props: EmptyPartProps) {
  return renderPart(
    props,
    "empty-header",
    "flex w-full max-w-sm min-w-0 flex-col items-center gap-1"
  )
}

function EmptyMedia({
  variant = "default",
  ...props
}: EmptyPartProps & {
  /** Use the icon treatment for a single glyph. */
  variant?: "default" | "icon"
}) {
  return renderPart(
    { "aria-hidden": true, ...props },
    "empty-media",
    cn(
      "mb-2 inline-flex max-w-full items-center justify-center",
      variant === "icon" &&
        "size-10 shrink-0 rounded-md bg-muted text-foreground [&>svg]:size-5"
    )
  )
}

function EmptyTitle(props: EmptyPartProps) {
  return renderPart(
    props,
    "empty-title",
    "font-heading text-base/snug font-semibold"
  )
}

function EmptyDescription(props: EmptyPartProps) {
  return renderPart(
    props,
    "empty-description",
    "text-sm/relaxed text-muted-foreground [&_a]:underline [&_a]:underline-offset-3"
  )
}

function EmptyContent(props: EmptyPartProps) {
  return renderPart(
    props,
    "empty-content",
    "flex w-full max-w-sm min-w-0 flex-wrap items-center justify-center gap-2"
  )
}

export {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
}
