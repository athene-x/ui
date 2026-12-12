// Compile-time checks only, run by `pnpm typecheck`. Each expect-error
// directive fails the build if it goes unused, so each proves the rule holds.
import { badgeVariants } from "@athene-x/ui/components/badge"

export const typeChecks = [
  // Upstream's badgeVariants is a cva function, which takes `class` as well
  // as `className`; ours keeps both.
  badgeVariants({ class: "uppercase" }),
  badgeVariants({ className: "uppercase" }),
  badgeVariants({ variant: "brand", appearance: "solid", class: "w-full" }),

  // @ts-expect-error variants are a closed set
  badgeVariants({ variant: "primary" }),
]
