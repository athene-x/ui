"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { IconX } from "@tabler/icons-react"
import { useCallback, useEffect, useRef, useState } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

/** Closes the dialog. An outline button unless you pass `render`. */
function DialogClose({
  render = <Button variant="outline" />,
  ...props
}: DialogPrimitive.Close.Props) {
  return (
    <DialogPrimitive.Close
      data-slot="dialog-close"
      render={render}
      {...props}
    />
  )
}

function DialogOverlay({
  className,
  ...props
}: Omit<DialogPrimitive.Backdrop.Props, "className"> & { className?: string }) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/50 duration-150 supports-backdrop-filter:backdrop-blur-xs motion-reduce:animate-none dark:bg-black/70 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

type DialogContentProps = Omit<DialogPrimitive.Popup.Props, "className"> & {
  className?: string
  /** Largest width; `default` suits a short form or a confirmation. */
  width?: "sm" | "default" | "lg" | "xl"
  /** Spacing inside the dialog, as on Sheet and Popover. */
  size?: "sm" | "default"
  /** Show a close button. Supply another close control when hiding it. */
  showCloseButton?: boolean
  /** Accessible name of the close button, for translated apps. */
  closeLabel?: string
}

function warnIfUnnamed(popup: HTMLElement | null) {
  if (process.env.NODE_ENV === "production" || !popup) return
  // The title registers itself in an effect, so check on the next frame.
  requestAnimationFrame(() => {
    if (
      popup.isConnected &&
      !popup.hasAttribute("aria-labelledby") &&
      !popup.hasAttribute("aria-label")
    ) {
      warnOnce(
        'Dialog: add a <DialogTitle> (use className="sr-only" to hide it) or an aria-label, so screen readers can name the dialog.'
      )
    }
  })
}

function DialogContent({
  className,
  children,
  width = "default",
  size = "default",
  showCloseButton = true,
  closeLabel = "Close",
  ref,
  ...props
}: DialogContentProps & { ref?: React.Ref<HTMLDivElement> }) {
  const popupRef = useMergedRefs<HTMLDivElement>(warnIfUnnamed, ref)
  return (
    <DialogPortal>
      <DialogOverlay />
      {/* The viewport centers the popup with flexbox instead of a transform,
          so text stays crisp and the popup can grow to the screen height. */}
      <DialogPrimitive.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <DialogPrimitive.Popup
          ref={popupRef}
          data-slot="dialog-content"
          data-width={width}
          data-size={size}
          data-close-button={showCloseButton || undefined}
          className={cn(
            "group/dialog relative flex max-h-full w-full flex-col rounded-xl border-(length:--surface-border-width) border-border bg-popover text-sm text-popover-foreground shadow-(--popup-shadow) outline-none",
            "max-w-lg data-[width=lg]:max-w-2xl data-[width=sm]:max-w-sm data-[width=xl]:max-w-4xl",
            // Every part pads itself with this, so `size` changes them together.
            "[--dialog-padding:--spacing(6)] data-[size=sm]:[--dialog-padding:--spacing(4)]",
            "duration-150 motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            "transition-[scale,opacity] data-nested-dialog-open:scale-[0.97] data-nested-dialog-open:opacity-60",
            className
          )}
          {...props}
        >
          {/* Parts sit in their own box, apart from the close button, so a
              body can tell when it is the first or last part. */}
          <div
            data-slot="dialog-layout"
            className={cn(
              "flex min-h-0 flex-1 flex-col gap-4 rounded-[inherit] py-(--dialog-padding)",
              // A body at either edge reaches the popup edge and pads itself,
              // so scrolled content isn't cut off in mid-air. A hidden title
              // placed first doesn't count as a part, and a wrapper such as a
              // `<form className="contents">` around body and footer is seen
              // through.
              "has-[>.sr-only:first-child+[data-slot=dialog-body]]:pt-0 has-[>[data-slot=dialog-body]:first-child]:pt-0 has-[>[data-slot=dialog-body]:last-child]:pb-0",
              "has-[>.sr-only:first-child+*>[data-slot=dialog-body]:first-child]:pt-0 has-[>:first-child>[data-slot=dialog-body]:first-child]:pt-0 has-[>:last-child>[data-slot=dialog-body]:last-child]:pb-0"
            )}
          >
            {children}
          </div>
          {showCloseButton && (
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  className="absolute end-[calc(var(--dialog-padding)-0.5rem)] top-[calc(var(--dialog-padding)-0.5rem)]"
                  size="icon-sm"
                  aria-label={closeLabel}
                />
              }
            >
              <IconX />
            </DialogClose>
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex flex-col gap-1.5 px-(--dialog-padding) group-data-close-button/dialog:pe-[calc(var(--dialog-padding)+2rem)]",
        className
      )}
      {...props}
    />
  )
}

/**
 * The part of a dialog that scrolls when the content is taller than the
 * screen, so the header and footer stay in view.
 */
function DialogBody({
  className,
  ref,
  onScroll,
  ...props
}: React.ComponentProps<"div">) {
  const nodeRef = useRef<HTMLDivElement | null>(null)
  const [overflow, setOverflow] = useState({ top: false, bottom: false })

  const measure = useCallback(() => {
    const node = nodeRef.current
    if (!node) return
    const top = node.scrollTop > 0
    // 1px of slack for fractional scroll positions at high zoom levels.
    const bottom = node.scrollTop + node.clientHeight < node.scrollHeight - 1
    setOverflow((current) =>
      current.top === top && current.bottom === bottom
        ? current
        : { top, bottom }
    )
  }, [])

  useEffect(() => {
    const node = nodeRef.current
    if (!node) return
    // Content can grow without the body resizing (it's already capped), so
    // watch the children too, including ones added later.
    const resize = new ResizeObserver(measure)
    const observeAll = () => {
      resize.disconnect()
      resize.observe(node)
      for (const child of node.children) resize.observe(child)
      measure()
    }
    const mutation = new MutationObserver(observeAll)
    mutation.observe(node, { childList: true })
    observeAll()
    return () => {
      resize.disconnect()
      mutation.disconnect()
    }
  }, [measure])

  const scrollable = overflow.top || overflow.bottom
  const mergedRef = useMergedRefs(nodeRef, ref)

  return (
    <div
      ref={mergedRef}
      data-slot="dialog-body"
      data-overflow-top={overflow.top || undefined}
      data-overflow-bottom={overflow.bottom || undefined}
      // Keyboard users can only scroll a region they can focus, and a body of
      // plain text has nothing else to focus (axe: scrollable-region-focusable).
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={scrollable ? 0 : undefined}
      onScroll={(event) => {
        measure()
        onScroll?.(event)
      }}
      className={cn(
        // The vertical padding (offset by the margin) leaves room for the
        // focus rings of the first and last fields.
        "-my-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-(--dialog-padding) py-1",
        // At the popup edge (no header or footer): pad like the popup, round
        // the corners, drop the divider, and keep clear of the close button.
        // The edge is judged in the layout, looking through one wrapper.
        "[&:is([data-slot=dialog-layout]>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*,[data-slot=dialog-layout]>:first-child>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*>:first-child)]:mt-0 [&:is([data-slot=dialog-layout]>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*,[data-slot=dialog-layout]>:first-child>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*>:first-child)]:rounded-t-[inherit] [&:is([data-slot=dialog-layout]>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*,[data-slot=dialog-layout]>:first-child>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*>:first-child)]:border-t-0 [&:is([data-slot=dialog-layout]>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*,[data-slot=dialog-layout]>:first-child>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*>:first-child)]:pt-(--dialog-padding) [&:is([data-slot=dialog-layout]>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*,[data-slot=dialog-layout]>:first-child>:first-child,[data-slot=dialog-layout]>.sr-only:first-child+*>:first-child)]:group-data-close-button/dialog:pe-[calc(var(--dialog-padding)+2rem)]",
        "[&:is([data-slot=dialog-layout]>:last-child,[data-slot=dialog-layout]>:last-child>:last-child)]:mb-0 [&:is([data-slot=dialog-layout]>:last-child,[data-slot=dialog-layout]>:last-child>:last-child)]:rounded-b-[inherit] [&:is([data-slot=dialog-layout]>:last-child,[data-slot=dialog-layout]>:last-child>:last-child)]:border-b-0 [&:is([data-slot=dialog-layout]>:last-child,[data-slot=dialog-layout]>:last-child>:last-child)]:pb-(--dialog-padding)",
        "border-y border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset data-overflow-bottom:border-b-border data-overflow-top:border-t-border",
        className
      )}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  closeLabel = "Close",
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
  closeLabel?: string
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 px-(--dialog-padding) sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && <DialogClose>{closeLabel}</DialogClose>}
    </div>
  )
}

function DialogTitle({
  className,
  ...props
}: Omit<DialogPrimitive.Title.Props, "className"> & { className?: string }) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-heading text-base leading-snug font-semibold break-words",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: Omit<DialogPrimitive.Description.Props, "className"> & {
  className?: string
}) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
