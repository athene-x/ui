"use client"

import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { DialogBody } from "@athene-x/ui/components/dialog"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

// Our names go through cva because the style transform only resolves a cn-*
// name that is a plain string, not one behind a condition.
const sheetContentVariants = cva("", {
  variants: {
    spacing: {
      default: "",
      sm: "cn-sheet-content-spacing-sm",
    },
  },
})

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "cn-sheet-overlay fixed inset-0 z-50 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  spacing,
  closeLabel = "Close",
  showOverlay = true,
  container,
  keepMounted,
  ...props
}: SheetPrimitive.Popup.Props &
  Pick<SheetPrimitive.Portal.Props, "container" | "keepMounted"> & {
    side?: "top" | "right" | "bottom" | "left"
    showCloseButton?: boolean
    /** Padding of the header, body and footer: `sm` is one step under upstream's. */
    spacing?: "default" | "sm"
    /** Accessible name of the X button, for translated apps. */
    closeLabel?: string
    /** Set to `false` to leave the page uncovered, as for a non-modal sheet. */
    showOverlay?: boolean
  }) {
  return (
    <SheetPortal container={container} keepMounted={keepMounted}>
      {showOverlay && <SheetOverlay />}
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        data-spacing={spacing}
        className={cn(
          "cn-sheet-content data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem]",
          // Only with a SheetBody: a sheet at the top or bottom stays on the
          // screen and the body shrinks and scrolls. Under :where() the cap
          // adds no specificity, so a max-h-* class of the caller's wins.
          "[:where(&:has([data-slot=sheet-body]))]:max-h-full",
          sheetContentVariants({ spacing }),
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            // Ours: marks the built-in X, so SheetBody (a DialogBody) keeps
            // clear of it and tells it apart from a SheetClose of the
            // caller's, which has the same slot.
            data-corner-close=""
            render={
              <Button
                variant="ghost"
                className="cn-sheet-close"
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
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("cn-sheet-header flex flex-col", className)}
      {...props}
    />
  )
}

/**
 * The part of a sheet that scrolls when its content is taller than the
 * sheet, so the header and footer stay in view: a DialogBody, padded as the
 * header and footer are. At the top or bottom of the sheet it pads itself to
 * the edge, keeping clear of the built-in X.
 */
function SheetBody({
  className,
  ...props
}: React.ComponentProps<typeof DialogBody>) {
  return (
    <DialogBody
      data-slot="sheet-body"
      className={cn(
        // The sheet's content has no padding to reach across, and a long
        // word wraps instead of scrolling the body sideways. The style's
        // rule sets --dialog-body-padding to the header's padding.
        "cn-sheet-body wrap-anywhere [--dialog-body-bleed:0px]",
        className
      )}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("cn-sheet-footer mt-auto flex flex-col", className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("cn-sheet-title cn-font-heading", className)}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("cn-sheet-description", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetBody,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
