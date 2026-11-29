import { cva, type VariantProps } from "class-variance-authority"
import { cloneElement, type ComponentProps, type ReactElement } from "react"

import { cn } from "@athene-x/ui/lib/utils"

const markerVariants = cva(
  "group/marker flex min-w-0 items-center gap-2 text-sm wrap-anywhere text-muted-foreground [&_a]:rounded-sm [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-foreground [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-offset-2 [&_a]:focus-visible:outline-ring [&:is(a)]:rounded-sm [&:is(a)]:underline [&:is(a)]:focus-visible:outline-2 [&:is(a)]:focus-visible:outline-offset-2 [&:is(a)]:focus-visible:outline-ring",
  {
    variants: {
      variant: {
        default: "",
        separator:
          "justify-center text-center before:h-px before:min-w-3 before:flex-1 before:bg-border after:h-px after:min-w-3 after:flex-1 after:bg-border",
        border: "border-b-(length:--surface-border-width) border-border pb-2",
      },
      size: {
        default: "min-h-9",
        sm: "min-h-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

type MarkerRender = ReactElement<{
  className?: string
  children?: React.ReactNode
}>

function Marker({
  className,
  children,
  variant = "default",
  size = "default",
  render,
  ...props
}: ComponentProps<"div"> &
  VariantProps<typeof markerVariants> & {
    /** Element that represents this marker, such as a link or timeline entry. */
    render?: MarkerRender
  }) {
  const elementProps = {
    "data-slot": "marker",
    "data-variant": variant,
    "data-size": size,
    ...props,
    className: cn(
      markerVariants({ variant, size }),
      className,
      render?.props.className
    ),
    children: children ?? render?.props.children,
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

function MarkerIcon({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="marker-icon"
      {...props}
      aria-hidden="true"
      className={cn(
        "inline-grid size-4 shrink-0 place-items-center [&>svg]:size-4",
        className
      )}
    />
  )
}

function MarkerContent({
  className,
  children,
  render,
  ...props
}: ComponentProps<"span"> & {
  /** Use an element such as time when the marker represents a date. */
  render?: MarkerRender
}) {
  const elementProps = {
    "data-slot": "marker-content",
    ...props,
    className: cn(
      "min-w-0 wrap-anywhere group-data-[variant=separator]/marker:max-w-[80%]",
      className,
      render?.props.className
    ),
    children: children ?? render?.props.children,
  }

  return render ? (
    cloneElement(render, elementProps)
  ) : (
    <span {...elementProps} />
  )
}

export { Marker, MarkerContent, MarkerIcon, markerVariants }
