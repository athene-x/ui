import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Ours: the size goes through cva because the style transform only resolves a
// cn-* name that is a plain string, not one behind a condition. `autoGrow`
// is the same in every style, so it is plain classes. Both come after
// upstream's classes and before the caller's className.
const textareaVariants = cva("", {
  variants: {
    size: {
      default: "",
      lg: "cn-textarea-size-lg",
    },
    autoGrow: {
      true: "",
      false: "field-sizing-fixed resize-y",
    },
  },
})

function Textarea({
  className,
  size = "default",
  autoGrow = true,
  render,
  ...props
}: React.ComponentProps<"textarea"> &
  RenderProp & {
    /** Minimum height and padding. */
    size?: "default" | "lg"
    /** Grow with the text (upstream's behaviour). Turn off to size by `rows` and let the user resize it. */
    autoGrow?: boolean
  }) {
  // Ours: `render` goes through renderElement (no hook, as this file has no
  // "use client"), so the element's own props win and class names merge.
  // Without it this is upstream's <textarea>.
  return renderElement(
    render,
    <textarea
      data-slot="textarea"
      className={cn(
        "cn-textarea flex field-sizing-content min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
        textareaVariants({ size, autoGrow }),
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
