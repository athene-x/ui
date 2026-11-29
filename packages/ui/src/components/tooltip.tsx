import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const TooltipProvider = TooltipPrimitive.Provider

function Tooltip<Payload = unknown>(
  props: TooltipPrimitive.Root.Props<Payload>
) {
  return <TooltipPrimitive.Root<Payload> {...props} />
}

type TooltipTriggerProps<Payload> = Omit<
  TooltipPrimitive.Trigger.Props<Payload>,
  "className"
> & {
  className?: string
  ref?: React.Ref<HTMLElement>
}

/** Give icon-only triggers an accessible name, usually through `aria-label`. */
function TooltipTrigger<Payload = unknown>({
  className,
  render,
  ...props
}: TooltipTriggerProps<Payload>) {
  return (
    <TooltipPrimitive.Trigger<Payload>
      data-slot="tooltip-trigger"
      type={render ? undefined : "button"}
      render={render}
      {...props}
      className={cn(className)}
    />
  )
}

type TooltipContentProps = Omit<TooltipPrimitive.Popup.Props, "className"> &
  Pick<
    TooltipPrimitive.Positioner.Props,
    | "align"
    | "alignOffset"
    | "anchor"
    | "collisionPadding"
    | "side"
    | "sideOffset"
  > & {
    className?: string
    /** Padding density of the tooltip. */
    size?: "sm" | "default"
    /** Where to append the portal. Defaults to the document body. */
    container?: TooltipPrimitive.Portal.Props["container"]
    /** Keep the content mounted while the tooltip is closed. */
    keepMounted?: boolean
  }

/** A visual hint for a named trigger. Keep essential instructions and interactive content in the page or a popover. */
function TooltipContent({
  className,
  children,
  align = "center",
  alignOffset,
  anchor,
  collisionPadding = 12,
  side = "top",
  sideOffset = 6,
  size = "default",
  container,
  keepMounted,
  render,
  ...props
}: TooltipContentProps) {
  if (
    !render &&
    (children == null ||
      typeof children === "boolean" ||
      (typeof children === "string" && children.trim() === ""))
  ) {
    return null
  }

  return (
    <TooltipPrimitive.Portal container={container} keepMounted={keepMounted}>
      <TooltipPrimitive.Positioner
        data-slot="tooltip-positioner"
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50 data-anchor-hidden:invisible"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          data-size={size}
          render={render}
          {...props}
          aria-hidden="true"
          className={cn(
            "w-max max-w-[min(16rem,var(--available-width))] origin-(--transform-origin) rounded-md border-(length:--surface-border-width) border-border bg-popover text-sm/snug wrap-anywhere text-popover-foreground shadow-(--popup-shadow)",
            "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 data-[instant]:transition-none motion-safe:transition-[opacity,scale] motion-safe:duration-100 motion-reduce:transition-none",
            size === "sm" ? "px-2 py-1" : "px-3 py-1.5",
            className
          )}
        >
          {children}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
