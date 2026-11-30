import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { IconX } from "@tabler/icons-react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { DialogBody, DialogOverlay } from "@athene-x/ui/components/dialog"
import { cn } from "@athene-x/ui/lib/utils"

type ClassName = { className?: string }
const Sheet = DialogPrimitive.Root

function SheetTrigger<Payload = unknown>({
  className,
  ...props
}: Omit<DialogPrimitive.Trigger.Props<Payload>, "className"> &
  ClassName & {
    ref?: React.Ref<HTMLElement>
  }) {
  return (
    <DialogPrimitive.Trigger<Payload>
      data-slot="sheet-trigger"
      {...props}
      className={cn(className)}
    />
  )
}

/** Closes the sheet. An outline button unless you pass `render`. */
function SheetClose({
  render = <Button variant="outline" />,
  ...props
}: Omit<DialogPrimitive.Close.Props, "className"> & ClassName) {
  return (
    <DialogPrimitive.Close data-slot="sheet-close" render={render} {...props} />
  )
}

const placement = {
  top: "inset-x-0 top-0 max-h-[calc(100%-1rem)] rounded-b-xl border-t-0 pt-[env(safe-area-inset-top)] [--sheet-y:-100%]",
  right:
    "inset-y-0 right-0 w-104 max-w-[calc(100%-1rem)] rounded-l-xl border-r-0 [--sheet-x:100%]",
  bottom:
    "inset-x-0 bottom-0 max-h-[calc(100%-1rem)] rounded-t-xl border-b-0 pb-[env(safe-area-inset-bottom)] [--sheet-y:100%]",
  left: "inset-y-0 left-0 w-104 max-w-[calc(100%-1rem)] rounded-r-xl border-l-0 [--sheet-x:-100%]",
}

type SheetContentProps = Omit<DialogPrimitive.Popup.Props, "className"> &
  ClassName & {
    /** Physical edge of the viewport where the sheet opens. */
    side?: keyof typeof placement
    /** Spacing inside the sheet. */
    size?: "sm" | "default"
    /** Show a close button. Supply another close control when hiding it. */
    showCloseButton?: boolean
    /** Accessible name for the built-in close button. */
    closeLabel?: string
    /** Set to false for a sheet that leaves the rest of the page interactive. */
    showOverlay?: boolean
    /** Where to append the portal. Defaults to the document body. */
    container?: DialogPrimitive.Portal.Props["container"]
    /** Keep the sheet mounted while closed. */
    keepMounted?: boolean
  }

/** Give the dialog a name with SheetTitle or aria-label. */
function SheetContent({
  className,
  children,
  side = "right",
  size = "default",
  showCloseButton = true,
  closeLabel = "Close",
  showOverlay = true,
  container,
  keepMounted,
  ...props
}: SheetContentProps) {
  return (
    <DialogPrimitive.Portal container={container} keepMounted={keepMounted}>
      {showOverlay && <DialogOverlay data-slot="sheet-overlay" />}
      <DialogPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        data-size={size}
        data-close-button={showCloseButton || undefined}
        {...props}
        className={cn(
          "group/sheet fixed z-50 flex min-h-0 min-w-0 flex-col overflow-y-auto border-(length:--surface-border-width) border-border bg-popover text-sm/relaxed text-popover-foreground shadow-(--popup-shadow) outline-none",
          "data-ending-style:translate-x-[var(--sheet-x,0px)] data-ending-style:translate-y-[var(--sheet-y,0px)] data-starting-style:translate-x-[var(--sheet-x,0px)] data-starting-style:translate-y-[var(--sheet-y,0px)] motion-safe:transition-[translate] motion-safe:duration-200",
          placement[side],
          size === "sm"
            ? "[--sheet-padding:--spacing(4)]"
            : "[--sheet-padding:--spacing(6)]",
          className
        )}
      >
        {children}
        {showCloseButton && (
          <SheetClose
            className="absolute end-[calc(var(--sheet-padding)-0.5rem)] top-[calc(var(--sheet-padding)-0.5rem)] z-10"
            render={
              <Button variant="ghost" size="icon-sm" aria-label={closeLabel} />
            }
          >
            <IconX aria-hidden="true" />
          </SheetClose>
        )}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      {...props}
      className={cn(
        "flex shrink-0 flex-col gap-1.5 px-(--sheet-padding) pt-(--sheet-padding) pb-4 group-data-close-button/sheet:pe-[calc(var(--sheet-padding)+2rem)]",
        className
      )}
    />
  )
}

/** A scrollable section between the optional header and footer. */
function SheetBody({
  className,
  ...props
}: React.ComponentProps<typeof DialogBody>) {
  return (
    <DialogBody
      data-slot="sheet-body"
      {...props}
      className={cn(
        "m-0 px-(--sheet-padding) py-2 wrap-anywhere first:pt-(--sheet-padding) group-data-close-button/sheet:first:pe-[calc(var(--sheet-padding)+2rem)] last:pb-(--sheet-padding)",
        // A hidden title (sr-only) before the body still counts as the top edge.
        "[.sr-only:first-child+&]:pt-(--sheet-padding) [.sr-only:first-child+&]:group-data-close-button/sheet:pe-[calc(var(--sheet-padding)+2rem)]",
        className
      )}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      {...props}
      className={cn(
        "mt-auto flex shrink-0 flex-wrap justify-end gap-2 px-(--sheet-padding) pt-4 pb-(--sheet-padding)",
        className
      )}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: Omit<DialogPrimitive.Title.Props, "className"> & ClassName) {
  return (
    <DialogPrimitive.Title
      data-slot="sheet-title"
      {...props}
      className={cn(
        "font-heading text-base/snug font-semibold wrap-anywhere",
        className
      )}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: Omit<DialogPrimitive.Description.Props, "className"> & ClassName) {
  return (
    <DialogPrimitive.Description
      data-slot="sheet-description"
      {...props}
      className={cn(
        "text-sm/relaxed wrap-anywhere text-muted-foreground",
        className
      )}
    />
  )
}

export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
}
