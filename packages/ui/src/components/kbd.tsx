import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Ours: `default` is upstream's cap and has no rule.
const kbdSizeVariants = cva("", {
  variants: { size: { default: "", lg: "cn-kbd-size-lg" } },
})

function Kbd({
  className,
  size,
  render,
  ...props
}: React.ComponentProps<"kbd"> &
  RenderProp &
  VariantProps<typeof kbdSizeVariants>) {
  // Ours: `render` goes through renderElement (no hook, as this file has no
  // "use client"). Without our props this is upstream's <kbd>.
  return renderElement(
    render,
    <kbd
      data-slot="kbd"
      className={cn(
        "cn-kbd pointer-events-none inline-flex items-center justify-center select-none",
        kbdSizeVariants({ size }),
        className
      )}
      {...props}
    />
  )
}

function KbdGroup({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <kbd
      data-slot="kbd-group"
      className={cn("cn-kbd-group inline-flex items-center", className)}
      {...props}
    />
  )
}

export { Kbd, KbdGroup }
