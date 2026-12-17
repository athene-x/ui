import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

// Ours: the sizes are the same in every style, so they are plain classes, not
// cn-* names. `default` is upstream's size-4 and has no class of ours.
const spinnerSizeVariants = cva("", {
  variants: { size: { sm: "size-3.5", default: "", lg: "size-6" } },
})

function Spinner({
  className,
  size,
  loadingLabel = "Loading",
  decorative = false,
  ...props
}: React.ComponentProps<"svg"> &
  VariantProps<typeof spinnerSizeVariants> & {
    /** The status's accessible name; an `aria-label` you pass wins. */
    loadingLabel?: string
    /** Hide the spinner from assistive technology, beside text that says so. */
    decorative?: boolean
  }) {
  return (
    <IconPlaceholder
      lucide="Loader2Icon"
      tabler="IconLoader"
      hugeicons="Loading03Icon"
      phosphor="SpinnerIcon"
      remixicon="RiLoaderLine"
      data-slot="spinner"
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- upstream: the status is the svg itself
      role="status"
      aria-label={loadingLabel}
      className={cn(
        "size-4 animate-spin",
        spinnerSizeVariants({ size }),
        className
      )}
      {...props}
      {...(decorative && {
        role: undefined,
        "aria-label": undefined,
        "aria-hidden": true,
      })}
    />
  )
}

export { Spinner }
