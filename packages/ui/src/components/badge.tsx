import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva } from "class-variance-authority"
import { cn } from "cn"

import { warnOnce } from "@athene-x/ui/lib/warn"

const baseBadgeVariants = cva(
  "cn-badge group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "cn-badge-variant-default",
        secondary: "cn-badge-variant-secondary",
        destructive: "cn-badge-variant-destructive",
        outline: "cn-badge-variant-outline",
        ghost: "cn-badge-variant-ghost",
        link: "cn-badge-variant-link",
        brand: "cn-badge-color-brand",
        success: "cn-badge-color-success",
        warning: "cn-badge-color-warning",
        // `destructive` with an `appearance`: our colour rule instead of
        // upstream's destructive rule. Not a public value.
        "destructive-coloured": "cn-badge-color-destructive",
      },
      appearance: {
        soft: "cn-badge-appearance-soft",
        solid: "cn-badge-appearance-solid",
        outline: "cn-badge-appearance-outline",
      },
      size: {
        default: "",
        sm: "cn-badge-size-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type CvaProps = NonNullable<Parameters<typeof baseBadgeVariants>[0]>

/** cva's own `class` or `className` (one of them, as cva allows). */
type ClassProp = CvaProps extends infer Props
  ? Props extends unknown
    ? Pick<Props, Extract<keyof Props, "class" | "className">>
    : never
  : never

type BadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "ghost"
  | "link"
  | "brand"
  | "success"
  | "warning"

type BadgeAppearance = "soft" | "solid" | "outline"

type BadgeVariantProps = {
  variant?: BadgeVariant | null
  /** How strongly a colour is filled. Only `brand`, `success`, `warning` and `destructive` use it. */
  appearance?: BadgeAppearance | null
  size?: "default" | "sm" | null
}

// The appearance that takes effect: the three added colours always have one
// (`soft` unless given), `destructive` only when one is given, and the other
// variants never.
function resolveAppearance(
  variant: BadgeVariant,
  appearance: BadgeAppearance | null | undefined
): BadgeAppearance | undefined {
  if (variant === "brand" || variant === "success" || variant === "warning") {
    return appearance ?? "soft"
  }
  if (variant === "destructive") return appearance ?? undefined
  return undefined
}

// Takes `class` as well as `className`, as upstream's cva function does, so
// a spread of upstream-style props keeps its class.
function badgeVariants({
  variant = "default",
  appearance,
  size,
  ...classProp
}: BadgeVariantProps & ClassProp = {}) {
  const resolved = variant ?? "default"
  const effective = resolveAppearance(resolved, appearance)
  return baseBadgeVariants({
    variant:
      resolved === "destructive" && effective
        ? "destructive-coloured"
        : resolved,
    appearance: effective,
    size,
    ...classProp,
  })
}

function Badge({
  className,
  variant = "default",
  appearance,
  size,
  render,
  ...props
}: useRender.ComponentProps<"span"> & BadgeVariantProps) {
  const resolved = variant ?? "default"
  const effective = resolveAppearance(resolved, appearance)
  if (appearance && !effective) {
    warnOnce(
      `Badge: \`appearance\` has no effect on variant="${resolved}"; it applies to brand, success, warning and destructive.`
    )
  }
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant, appearance, size }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
      appearance: effective,
    },
  })
}

export { Badge, badgeVariants }
