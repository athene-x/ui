import { cn } from "cn"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"
import { warnOnce } from "@athene-x/ui/lib/warn"

function AspectRatio({
  ratio,
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp & { ratio: number }) {
  if (!(Number.isFinite(ratio) && ratio > 0)) {
    warnOnce(
      `AspectRatio: ratio must be a positive finite number, but got ${ratio}.`
    )
  }

  return renderElement(
    render,
    <div
      data-slot="aspect-ratio"
      style={
        {
          "--ratio": ratio,
        } as React.CSSProperties
      }
      className={cn("relative aspect-(--ratio)", className)}
      {...props}
    />
  )
}

export { AspectRatio }
