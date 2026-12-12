"use client"

import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card"
import { cva } from "class-variance-authority"
import { cn } from "cn"

// Our name goes through cva because the style transform only resolves a cn-*
// name that is a plain string.
const hoverCardContentVariants = cva("", {
  variants: {
    spacing: {
      default: "",
      sm: "cn-hover-card-content-spacing-sm",
    },
  },
})

function HoverCard<Payload = unknown>({
  ...props
}: PreviewCardPrimitive.Root.Props<Payload>) {
  return <PreviewCardPrimitive.Root data-slot="hover-card" {...props} />
}

function HoverCardTrigger<Payload = unknown>({
  ...props
}: PreviewCardPrimitive.Trigger.Props<Payload>) {
  return (
    <PreviewCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />
  )
}

function HoverCardContent({
  className,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 4,
  anchor,
  collisionPadding,
  container,
  keepMounted,
  spacing,
  ...props
}: PreviewCardPrimitive.Popup.Props &
  Pick<
    PreviewCardPrimitive.Positioner.Props,
    | "align"
    | "alignOffset"
    | "side"
    | "sideOffset"
    | "anchor"
    | "collisionPadding"
  > &
  Pick<PreviewCardPrimitive.Portal.Props, "container" | "keepMounted"> & {
    /** Padding inside the preview: `sm` is one step under upstream's. */
    spacing?: "default" | "sm"
  }) {
  return (
    <PreviewCardPrimitive.Portal
      data-slot="hover-card-portal"
      container={container}
      keepMounted={keepMounted}
    >
      <PreviewCardPrimitive.Positioner
        anchor={anchor}
        collisionPadding={collisionPadding}
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <PreviewCardPrimitive.Popup
          data-slot="hover-card-content"
          data-spacing={spacing}
          className={cn(
            "cn-hover-card-content cn-hover-card-content-logical z-50 origin-(--transform-origin) outline-hidden",
            hoverCardContentVariants({ spacing }),
            className
          )}
          {...props}
        />
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  )
}

export { HoverCard, HoverCardTrigger, HoverCardContent }
