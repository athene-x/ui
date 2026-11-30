"use client"

import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
import { IconX } from "@tabler/icons-react"
import { createContext, useContext } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

type ClassName = { className?: string }
type DrawerSettings = {
  modal: NonNullable<DrawerPrimitive.Root.Props["modal"]>
  showSwipeHandle: boolean
  hasSnapPoints: boolean
}
const DrawerContext = createContext<DrawerSettings>({
  modal: true,
  showSwipeHandle: false,
  hasSnapPoints: false,
})

function Drawer<Payload = unknown>({
  modal = true,
  showSwipeHandle = false,
  snapPoints,
  ...props
}: DrawerPrimitive.Root.Props<Payload> & {
  /** Show a decorative grip where users can start a swipe. */
  showSwipeHandle?: boolean
}) {
  return (
    <DrawerContext
      value={{
        modal,
        showSwipeHandle,
        hasSnapPoints: Boolean(snapPoints?.length),
      }}
    >
      <DrawerPrimitive.Root<Payload>
        modal={modal}
        snapPoints={snapPoints}
        {...props}
      />
    </DrawerContext>
  )
}

function DrawerTrigger<Payload = unknown>({
  className,
  ...props
}: Omit<DrawerPrimitive.Trigger.Props<Payload>, "className"> &
  ClassName & {
    ref?: React.Ref<HTMLElement>
  }) {
  return (
    <DrawerPrimitive.Trigger<Payload>
      data-slot="drawer-trigger"
      {...props}
      className={cn(className)}
    />
  )
}

function DrawerPortal({
  className,
  ...props
}: Omit<DrawerPrimitive.Portal.Props, "className"> & ClassName) {
  return (
    <DrawerPrimitive.Portal
      data-slot="drawer-portal"
      {...props}
      className={cn(className)}
    />
  )
}

/** Closes the drawer. An outline button unless you pass `render`. */
function DrawerClose({
  render = <Button variant="outline" />,
  ...props
}: Omit<DrawerPrimitive.Close.Props, "className"> & ClassName) {
  return (
    <DrawerPrimitive.Close
      data-slot="drawer-close"
      render={render}
      {...props}
    />
  )
}

function DrawerOverlay({
  className,
  ...props
}: Omit<DrawerPrimitive.Backdrop.Props, "className"> & ClassName) {
  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-overlay"
      {...props}
      className={cn(
        "fixed inset-0 z-50 bg-black opacity-[calc(var(--drawer-overlay-opacity)*(1-var(--drawer-swipe-progress,0)))] [--drawer-overlay-opacity:.5] dark:[--drawer-overlay-opacity:.7]",
        "data-ending-style:pointer-events-none data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 motion-safe:transition-opacity motion-safe:duration-250",
        className
      )}
    />
  )
}

function DrawerSwipeHandle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-swipe-handle"
      {...props}
      aria-hidden="true"
      className={cn(
        "grid shrink-0 cursor-grab touch-none place-items-center after:block after:rounded-full after:bg-muted-foreground/40 active:cursor-grabbing",
        "group-data-[swipe-direction=down]/drawer:h-5 group-data-[swipe-direction=left]/drawer:order-last group-data-[swipe-direction=left]/drawer:w-5 group-data-[swipe-direction=right]/drawer:w-5 group-data-[swipe-direction=up]/drawer:order-last group-data-[swipe-direction=up]/drawer:h-5",
        "group-data-[swipe-direction=down]/drawer:after:h-1 group-data-[swipe-direction=down]/drawer:after:w-10 group-data-[swipe-direction=left]/drawer:after:h-10 group-data-[swipe-direction=left]/drawer:after:w-1 group-data-[swipe-direction=right]/drawer:after:h-10 group-data-[swipe-direction=right]/drawer:after:w-1 group-data-[swipe-direction=up]/drawer:after:h-1 group-data-[swipe-direction=up]/drawer:after:w-10",
        className
      )}
    />
  )
}

const placement = [
  "data-[swipe-direction=down]:inset-x-0 data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:w-full data-[swipe-direction=down]:rounded-t-xl data-[swipe-direction=down]:border-b-0 data-[swipe-direction=down]:[--closed-y:calc(100%+2px)] data-[swipe-direction=down]:[--snap-y:var(--drawer-snap-point-offset,0px)] data-[swipe-direction=down]:pb-[env(safe-area-inset-bottom)]",
  "data-[swipe-direction=up]:inset-x-0 data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:w-full data-[swipe-direction=up]:rounded-b-xl data-[swipe-direction=up]:border-t-0 data-[swipe-direction=up]:[--closed-y:calc(-100%-2px)] data-[swipe-direction=up]:[--snap-y:calc(-1*var(--drawer-snap-point-offset,0px))] data-[swipe-direction=up]:pt-[env(safe-area-inset-top)]",
  "data-[swipe-direction=left]:inset-y-0 data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:max-h-full data-[swipe-direction=left]:max-w-[calc(100%-2rem)] data-[swipe-direction=left]:flex-row data-[swipe-direction=left]:rounded-r-xl data-[swipe-direction=left]:border-l-0 data-[swipe-direction=left]:[--closed-x:calc(-100%-2px)]",
  "data-[swipe-direction=right]:inset-y-0 data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:max-h-full data-[swipe-direction=right]:max-w-[calc(100%-2rem)] data-[swipe-direction=right]:flex-row data-[swipe-direction=right]:rounded-l-xl data-[swipe-direction=right]:border-r-0 data-[swipe-direction=right]:[--closed-x:calc(100%+2px)]",
]

type DrawerContentProps = Omit<DrawerPrimitive.Popup.Props, "className"> &
  ClassName & {
    /** Spacing inside the drawer. */
    size?: "sm" | "default"
    /** Add an accessible close control alongside swipe and Escape dismissal. */
    showCloseButton?: boolean
    /** Accessible name for the built-in close button. */
    closeLabel?: string
    /** Where to append the portal. Defaults to the document body. */
    container?: DrawerPrimitive.Portal.Props["container"]
    /** Keep the body mounted when the drawer is closed. */
    keepMounted?: boolean
  }

/** Give the dialog an accessible name with DrawerTitle or aria-label. */
function DrawerContent({
  className,
  children,
  size = "default",
  showCloseButton = true,
  closeLabel = "Close",
  container,
  keepMounted,
  ...props
}: DrawerContentProps) {
  const { modal, showSwipeHandle, hasSnapPoints } = useContext(DrawerContext)
  return (
    <DrawerPortal container={container} keepMounted={keepMounted}>
      {modal === true && <DrawerOverlay />}
      <DrawerPrimitive.Viewport className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        <DrawerPrimitive.Popup
          data-slot="drawer-popup"
          data-size={size}
          data-close-button={showCloseButton || undefined}
          data-snap-points={hasSnapPoints || undefined}
          {...props}
          className={cn(
            "group/drawer pointer-events-auto absolute flex max-h-[calc(100%-1rem)] min-h-0 w-md flex-col border-(length:--surface-border-width) border-border bg-popover text-sm/relaxed text-popover-foreground shadow-(--popup-shadow) outline-none",
            "translate-x-(--drawer-swipe-movement-x) translate-y-[calc(var(--drawer-swipe-movement-y,0px)+var(--snap-y,0px))] data-ending-style:translate-x-[var(--closed-x,0px)] data-ending-style:translate-y-[var(--closed-y,0px)] data-starting-style:translate-x-[var(--closed-x,0px)] data-starting-style:translate-y-[var(--closed-y,0px)]",
            "data-nested-drawer-open:brightness-90 data-ending-style:data-swipe-dismiss:duration-[calc(var(--drawer-swipe-strength)*250ms)] data-swiping:duration-0 motion-safe:transition-[translate,filter] motion-safe:duration-250",
            "data-snap-points:data-[swipe-direction=down]:h-dvh data-snap-points:data-[swipe-direction=down]:max-h-full data-snap-points:data-[swipe-direction=down]:pb-[calc(env(safe-area-inset-bottom)+max(0px,var(--snap-y)))] data-snap-points:data-[swipe-direction=up]:h-dvh data-snap-points:data-[swipe-direction=up]:max-h-full data-snap-points:data-[swipe-direction=up]:pt-[calc(env(safe-area-inset-top)+max(0px,-1*var(--snap-y)))]",
            size === "sm"
              ? "[--drawer-padding:--spacing(4)]"
              : "[--drawer-padding:--spacing(6)]",
            placement,
            className
          )}
        >
          {showSwipeHandle && <DrawerSwipeHandle />}
          <DrawerPrimitive.Content
            data-slot="drawer-content"
            className={cn(
              "relative flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain rounded-[inherit] wrap-anywhere",
              "p-(--drawer-padding)",
              showCloseButton && "pe-[calc(var(--drawer-padding)+2rem)]"
            )}
          >
            {children}
          </DrawerPrimitive.Content>
          {showCloseButton && (
            <DrawerClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={closeLabel}
                />
              }
              className="absolute end-[calc(var(--drawer-padding)-0.5rem)] top-[calc(var(--drawer-padding)-0.5rem)] z-10"
            >
              <IconX aria-hidden="true" />
            </DrawerClose>
          )}
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPortal>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      {...props}
      className={cn("flex shrink-0 flex-col gap-1.5", className)}
    />
  )
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      {...props}
      className={cn(
        "mt-auto flex shrink-0 flex-wrap justify-end gap-2",
        className
      )}
    />
  )
}

function DrawerTitle({
  className,
  ...props
}: Omit<DrawerPrimitive.Title.Props, "className"> & ClassName) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      {...props}
      className={cn("font-heading text-base/snug font-semibold", className)}
    />
  )
}

function DrawerDescription({
  className,
  ...props
}: Omit<DrawerPrimitive.Description.Props, "className"> & ClassName) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      {...props}
      className={cn("text-sm/relaxed text-muted-foreground", className)}
    />
  )
}

export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerPortal,
  DrawerSwipeHandle,
  DrawerTitle,
  DrawerTrigger,
}
