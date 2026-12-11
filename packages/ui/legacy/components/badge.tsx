import { cva, type VariantProps } from "class-variance-authority"
import type * as React from "react"

import { renderElement } from "@athene-x/ui/lib/render"
import { cn } from "@athene-x/ui/lib/utils"

const badgeVariants = cva(
  "inline-flex min-h-6 max-w-full min-w-0 items-center gap-1 rounded-full border-(length:--control-border-width) px-2 py-0.5 align-middle text-sm/none font-(weight:--control-font-weight) wrap-anywhere outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [a]:underline-offset-2 [a]:hover:underline [&>svg]:size-3.5 [&>svg]:shrink-0",
  {
    variants: {
      appearance: {
        soft: "border-transparent bg-(--badge-color)/12 text-[color:color-mix(in_oklab,var(--badge-color)_70%,var(--foreground))]",
        solid:
          "border-transparent bg-(--badge-color) text-(--badge-foreground)",
        outline:
          "border-(--badge-color)/45 text-[color:color-mix(in_oklab,var(--badge-color)_70%,var(--foreground))]",
      },
      variant: {
        neutral:
          "[--badge-color:var(--foreground)] [--badge-foreground:var(--background)]",
        brand:
          "[--badge-color:var(--brand)] [--badge-foreground:var(--brand-foreground)]",
        success:
          "[--badge-color:var(--success)] [--badge-foreground:var(--success-foreground)]",
        warning:
          "[--badge-color:var(--warning)] [--badge-foreground:var(--warning-foreground)]",
        destructive:
          "[--badge-color:var(--destructive)] [--badge-foreground:var(--background)]",
      },
      size: {
        default: "",
        sm: "min-h-5 px-1.5 text-xs/none",
      },
    },
    defaultVariants: {
      appearance: "soft",
      variant: "neutral",
      size: "default",
    },
  }
)

type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    /** Custom element, such as an anchor for a badge that navigates. */
    render?: React.ReactElement<{ className?: string }>
  }

/**
 * A short label, such as a status. `variant` is the color, as on Alert and
 * Button; `appearance` is how strongly it's filled.
 */
function Badge({
  className,
  appearance = "soft",
  variant = "neutral",
  size = "default",
  render,
  ...props
}: BadgeProps) {
  const elementProps = {
    "data-slot": "badge",
    "data-appearance": appearance,
    "data-variant": variant,
    "data-size": size,
    ...props,
    className: cn(badgeVariants({ appearance, variant, size }), className),
  }

  return renderElement(render, "span", elementProps)
}

export { Badge, badgeVariants }
