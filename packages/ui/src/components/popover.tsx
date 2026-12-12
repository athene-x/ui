"use client"

import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

// Our names go through cva because the style transform only resolves a cn-*
// name that is a plain string. The room for the built-in X is the same in
// every style, so it is a plain class.
const popoverContentVariants = cva("", {
  variants: {
    spacing: {
      default: "",
      sm: "cn-popover-content-spacing-sm",
    },
    showCloseButton: {
      true: "relative pe-12",
      false: "",
    },
  },
})

function Popover<Payload = unknown>({
  ...props
}: PopoverPrimitive.Root.Props<Payload>) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

function PopoverTrigger<Payload = unknown>({
  ...props
}: PopoverPrimitive.Trigger.Props<Payload>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

function PopoverContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  anchor,
  collisionPadding,
  container,
  keepMounted,
  spacing,
  showCloseButton = false,
  closeLabel = "Close",
  children,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    | "align"
    | "alignOffset"
    | "side"
    | "sideOffset"
    | "anchor"
    | "collisionPadding"
  > &
  Pick<PopoverPrimitive.Portal.Props, "container" | "keepMounted"> & {
    /** Padding inside the popover: `sm` is one step under upstream's. */
    spacing?: "default" | "sm"
    /** Add an X button in the end corner that closes the popover. */
    showCloseButton?: boolean
    /** Accessible name of the X button, for translated apps. */
    closeLabel?: string
  }) {
  return (
    <PopoverPrimitive.Portal container={container} keepMounted={keepMounted}>
      <PopoverPrimitive.Positioner
        anchor={anchor}
        collisionPadding={collisionPadding}
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          data-spacing={spacing}
          className={cn(
            "cn-popover-content cn-popover-content-logical z-50 w-72 origin-(--transform-origin) outline-hidden",
            popoverContentVariants({ spacing, showCloseButton }),
            className
          )}
          {...props}
        >
          {children}
          {showCloseButton && (
            <PopoverPrimitive.Close
              data-slot="popover-close"
              data-corner-close=""
              render={
                <Button
                  variant="ghost"
                  className="cn-popover-close"
                  size="icon-sm"
                />
              }
            >
              <IconPlaceholder
                lucide="XIcon"
                tabler="IconX"
                hugeicons="Cancel01Icon"
                phosphor="XIcon"
                remixicon="RiCloseLine"
              />
              <span className="sr-only">{closeLabel}</span>
            </PopoverPrimitive.Close>
          )}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

function PopoverClose({ ...props }: PopoverPrimitive.Close.Props) {
  return <PopoverPrimitive.Close data-slot="popover-close" {...props} />
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      className={cn("cn-popover-header", className)}
      {...props}
    />
  )
}

function PopoverTitle({ className, ...props }: PopoverPrimitive.Title.Props) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      className={cn("cn-popover-title", className)}
      {...props}
    />
  )
}

function PopoverDescription({
  className,
  ...props
}: PopoverPrimitive.Description.Props) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      className={cn("cn-popover-description", className)}
      {...props}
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
