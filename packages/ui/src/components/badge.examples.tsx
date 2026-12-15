import { IconCircleCheck } from "@tabler/icons-react"

import { Badge } from "@athene-x/ui/components/badge"

const appearances = ["soft", "solid", "outline"] as const
const colours = ["brand", "success", "warning", "destructive"] as const

// Leaves out upstream's `destructive` variant (without `appearance`): its
// rule fails color-contrast in light mode, recorded as BadgeLight's axe
// exception in src/examples. Our `destructive` with an `appearance` uses our
// rule and is rendered.
export function Variants() {
  return (
    <div className="grid gap-2">
      {appearances.map((appearance) => (
        <div key={appearance} className="flex flex-wrap gap-2">
          {/* The upstream variant that matches each appearance. */}
          <Badge
            variant={
              appearance === "soft"
                ? "secondary"
                : appearance === "solid"
                  ? "default"
                  : "outline"
            }
          >
            {appearance} upstream
          </Badge>
          {colours.map((variant) => (
            <Badge key={variant} appearance={appearance} variant={variant}>
              {appearance} {variant}
            </Badge>
          ))}
        </div>
      ))}
    </div>
  )
}

export function Matrix() {
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-2">
        {appearances.map((appearance) => (
          <Badge key={appearance} variant="brand" appearance={appearance}>
            <IconCircleCheck data-icon="inline-start" aria-hidden="true" />
            {appearance} with icon
          </Badge>
        ))}
      </div>
      {colours.flatMap((variant) =>
        appearances.map((appearance) => (
          <div
            key={`${variant}-${appearance}`}
            className="flex items-center gap-2"
          >
            {(["default", "sm"] as const).map((size) => (
              <Badge
                key={size}
                variant={variant}
                appearance={appearance}
                size={size}
              >
                {appearance} {variant} {size}
              </Badge>
            ))}
          </div>
        ))
      )}
    </div>
  )
}
