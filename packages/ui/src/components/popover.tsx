import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { IconX } from "@tabler/icons-react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

function Popover<Payload = unknown>(
  props: PopoverPrimitive.Root.Props<Payload>
) {
  return <PopoverPrimitive.Root<Payload> {...props} />
}

function PopoverTrigger<Payload = unknown>({
  className,
  ...props
}: Omit<PopoverPrimitive.Trigger.Props<Payload>, "className"> & {
  className?: string
}) {
  return (
    <PopoverPrimitive.Trigger<Payload>
      data-slot="popover-trigger"
      {...props}
      className={cn(className)}
    />
  )
}

type PopoverContentProps = Omit<PopoverPrimitive.Popup.Props, "className"> &
  Pick<
    PopoverPrimitive.Positioner.Props,
    | "align"
    | "alignOffset"
    | "side"
    | "sideOffset"
    | "anchor"
    | "collisionPadding"
  > & {
    className?: string
    /** Padding density of the popover. */
    size?: "sm" | "default"
    /** Add a close button. Enable this for a modal popover without a custom close action. */
    showCloseButton?: boolean
    /** Accessible name for the built-in close button. */
    closeLabel?: string
    /** Where to append the portal. Defaults to the document body. */
    container?: PopoverPrimitive.Portal.Props["container"]
    /** Keep the contents mounted while the popup is closed. */
    keepMounted?: boolean
  }

function PopoverContent({
  className,
  children,
  align = "center",
  alignOffset,
  side = "bottom",
  sideOffset = 8,
  anchor,
  collisionPadding = 12,
  size = "default",
  showCloseButton = false,
  closeLabel = "Close",
  container,
  keepMounted,
  ...props
}: PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal container={container} keepMounted={keepMounted}>
      <PopoverPrimitive.Positioner
        data-slot="popover-positioner"
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className="isolate z-50 data-anchor-hidden:invisible"
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          data-size={size}
          {...props}
          className={cn(
            "relative flex max-h-(--available-height) w-80 max-w-(--available-width) origin-(--transform-origin) flex-col gap-4 overflow-auto rounded-lg border-(length:--surface-border-width) border-border bg-popover text-sm/relaxed text-popover-foreground shadow-(--popup-shadow) outline-none",
            "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 data-[instant]:transition-none motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-reduce:transition-none",
            size === "sm"
              ? "[--popover-padding:--spacing(4)]"
              : "[--popover-padding:--spacing(6)]",
            "p-(--popover-padding)",
            showCloseButton && "pe-[calc(var(--popover-padding)+2rem)]",
            className
          )}
        >
          {children}
          {showCloseButton && (
            <PopoverClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={closeLabel}
                />
              }
              className="absolute end-[calc(var(--popover-padding)-0.5rem)] top-[calc(var(--popover-padding)-0.5rem)]"
            >
              <IconX aria-hidden="true" />
            </PopoverClose>
          )}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

/** Closes the popover. An outline button unless you pass `render`. */
function PopoverClose({
  render = <Button variant="outline" />,
  ...props
}: Omit<PopoverPrimitive.Close.Props, "className"> & { className?: string }) {
  return (
    <PopoverPrimitive.Close
      data-slot="popover-close"
      render={render}
      {...props}
    />
  )
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      {...props}
      className={cn("flex min-w-0 flex-col gap-1 wrap-anywhere", className)}
    />
  )
}

function PopoverTitle({
  className,
  ...props
}: Omit<PopoverPrimitive.Title.Props, "className"> & { className?: string }) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      {...props}
      className={cn("font-heading text-base/snug font-semibold", className)}
    />
  )
}

function PopoverDescription({
  className,
  ...props
}: Omit<PopoverPrimitive.Description.Props, "className"> & {
  className?: string
}) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      {...props}
      className={cn(
        "text-sm/relaxed wrap-anywhere text-muted-foreground",
        className
      )}
    />
  )
}

export {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
}
