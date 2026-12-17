import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

const alertVariants = cva("cn-alert group/alert relative w-full", {
  variants: {
    variant: {
      default: "cn-alert-variant-default",
      destructive: "cn-alert-variant-destructive",
      brand: "cn-alert-variant-brand",
      success: "cn-alert-variant-success",
      warning: "cn-alert-variant-warning",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

// Ours: `default` is upstream's padding and has no rule.
const alertSpacingVariants = cva("", {
  variants: { spacing: { default: "", sm: "cn-alert-spacing-sm" } },
})

// Ours: every part takes `render`, through renderElement (no hook, as this file
// has no "use client"). Without our props each part is upstream's element.
function Alert({
  className,
  variant,
  spacing,
  render,
  ...props
}: React.ComponentProps<"div"> &
  RenderProp &
  VariantProps<typeof alertVariants> &
  VariantProps<typeof alertSpacingVariants>) {
  return renderElement(
    render,
    <div
      data-slot="alert"
      data-spacing={spacing}
      role="alert"
      className={cn(
        alertVariants({ variant }),
        alertSpacingVariants({ spacing }),
        className
      )}
      {...props}
    />
  )
}

function AlertTitle({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="alert-title"
      className={cn(
        "cn-alert-title [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="alert-description"
      className={cn(
        "cn-alert-description [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="alert-action"
      className={cn("cn-alert-action", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
