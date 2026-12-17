import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Ours: the shapes are the same in every style, so they are plain classes, not
// cn-* names. `block` keeps the style's own corner.
const skeletonVariants = cva("", {
  variants: {
    shape: {
      block: "h-20 w-full",
      text: "h-4 w-full rounded-sm",
      circle: "size-10 rounded-full",
    },
  },
})

function Skeleton({
  className,
  shape,
  render,
  ...props
}: React.ComponentProps<"div"> &
  RenderProp &
  VariantProps<typeof skeletonVariants>) {
  // Ours: `render` goes through renderElement (no hook, as this file has no
  // "use client"). Without our props this is upstream's <div>.
  return renderElement(
    render,
    <div
      data-slot="skeleton"
      className={cn(
        "cn-skeleton animate-pulse",
        skeletonVariants({ shape }),
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
