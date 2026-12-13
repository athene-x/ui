import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Ours: `plain` and `default` are upstream's look and have no rule.
const emptyVariants = cva("", {
  variants: {
    appearance: { plain: "", outline: "cn-empty-appearance-outline" },
    spacing: { default: "", sm: "cn-empty-spacing-sm" },
  },
})

// Ours: every part takes `render`, through renderElement (no hook, as this file
// has no "use client"). Without our props each part is upstream's element.
function Empty({
  className,
  appearance,
  spacing,
  render,
  ...props
}: React.ComponentProps<"div"> &
  RenderProp &
  VariantProps<typeof emptyVariants>) {
  return renderElement(
    render,
    <div
      data-slot="empty"
      data-appearance={appearance === "outline" ? appearance : undefined}
      data-spacing={spacing}
      className={cn(
        "cn-empty flex w-full min-w-0 flex-1 flex-col items-center justify-center text-center text-balance",
        emptyVariants({ appearance, spacing }),
        className
      )}
      {...props}
    />
  )
}

function EmptyHeader({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="empty-header"
      className={cn(
        "cn-empty-header flex max-w-sm flex-col items-center",
        className
      )}
      {...props}
    />
  )
}

const emptyMediaVariants = cva(
  "cn-empty-media flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "cn-empty-media-default",
        icon: "cn-empty-media-icon",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function EmptyMedia({
  className,
  variant = "default",
  render,
  ...props
}: React.ComponentProps<"div"> &
  RenderProp &
  VariantProps<typeof emptyMediaVariants>) {
  return renderElement(
    render,
    <div
      data-slot="empty-icon"
      data-variant={variant}
      className={cn(emptyMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

function EmptyTitle({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="empty-title"
      className={cn("cn-empty-title cn-font-heading", className)}
      {...props}
    />
  )
}

function EmptyDescription({
  className,
  render,
  ...props
}: React.ComponentProps<"p"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="empty-description"
      className={cn(
        "cn-empty-description text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
}

function EmptyContent({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="empty-content"
      className={cn(
        "cn-empty-content flex w-full max-w-sm min-w-0 flex-col items-center text-balance",
        className
      )}
      {...props}
    />
  )
}

export {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,
}
