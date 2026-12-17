"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { warnOnce } from "@athene-x/ui/lib/warn"

// Our names go through cva because the style transform only resolves a cn-*
// name that is a plain string, not one behind a condition. The widths are the
// same in every style, so they are plain classes; they come after upstream's
// sm:max-w-* and before the caller's className, so they win over the first
// and lose to the second.
const dialogContentVariants = cva("", {
  variants: {
    width: {
      default: "",
      lg: "sm:max-w-2xl",
      xl: "sm:max-w-4xl",
    },
    spacing: {
      default: "",
      sm: "cn-dialog-content-spacing-sm",
    },
  },
})

// Development only: a dialog needs a name. The title registers itself in an
// effect after the popup is attached, so the check waits a frame.
function warnIfUnnamed(popup: HTMLElement | null) {
  if (process.env.NODE_ENV === "production" || !popup) return
  const frame = requestAnimationFrame(() => {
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
  return () => cancelAnimationFrame(frame)
}

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn("cn-dialog-overlay fixed inset-0 isolate z-50", className)}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  width = "default",
  spacing = "default",
  closeLabel = "Close",
  ref,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
  /** Largest width from the `sm` breakpoint: `default` is upstream's. */
  width?: "default" | "lg" | "xl"
  /** Padding inside the dialog: `sm` is one step under upstream's. */
  spacing?: "default" | "sm"
  /** Accessible name of the X button, for translated apps. */
  closeLabel?: string
}) {
  const popupRef = useMergedRefs<HTMLDivElement>(
    warnIfUnnamed,
    ref as React.Ref<HTMLDivElement>
  )
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        data-width={width}
        data-spacing={spacing}
        ref={popupRef}
        className={cn(
          "cn-dialog-content fixed top-1/2 left-1/2 z-50 w-full -translate-x-1/2 -translate-y-1/2 outline-none",
          // Only with a DialogBody: the content stays on the screen and the
          // body shrinks and scrolls. Upstream's grid would grow its rows to
          // their content past the max height, so the parts are laid out in
          // a column instead (same gap, same stretch). A wrapper around the
          // body, such as a <form className="contents">, passes the corners
          // on to it.
          "has-data-[slot=dialog-body]:flex has-data-[slot=dialog-body]:max-h-[calc(100%-2rem)] has-data-[slot=dialog-body]:flex-col [&>*:has(>[data-slot=dialog-body])]:rounded-[inherit]",
          dialogContentVariants({ width, spacing }),
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            // Ours: marks the built-in X, so DialogBody and the style rules
            // tell it apart from a DialogClose of the caller's, which has the
            // same slot.
            data-corner-close=""
            render={
              <Button
                variant="ghost"
                className="cn-dialog-close"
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
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("cn-dialog-header flex flex-col", className)}
      {...props}
    />
  )
}

/**
 * The part of a dialog that scrolls when the content is taller than the
 * screen, so the header and footer stay in view. At the top or bottom of the
 * dialog it reaches the edge and pads itself, so scrolled content is not cut
 * off in mid-air.
 */
function DialogBody({
  className,
  ref,
  onScroll,
  ...props
}: React.ComponentProps<"div">) {
  const nodeRef = React.useRef<HTMLDivElement | null>(null)
  const [overflow, setOverflow] = React.useState({ top: false, bottom: false })

  const measure = React.useCallback(() => {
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

  React.useEffect(() => {
    const node = nodeRef.current
    if (!node) return
    // Content can grow without the body resizing (it is already capped), so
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
      // a11y: keyboard users can only scroll a region they can focus, and a
      // body of plain text has nothing else to focus (axe:
      // scrollable-region-focusable).
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the scroll region must be focusable, as above
      tabIndex={scrollable ? 0 : undefined}
      onScroll={(event) => {
        measure()
        onScroll?.(event)
      }}
      className={cn(
        // --dialog-body-padding is the content's padding, set per style by
        // the body's own rule and under spacing="sm" by the content's. The
        // body spans the content's width: its negative margins reach across
        // that padding, by --dialog-body-bleed when set (SheetBody sets 0, a
        // sheet's content has no padding) and by the padding otherwise. The
        // vertical padding (offset by the margin) leaves room for the focus
        // rings of the first and last fields.
        "cn-dialog-body -mx-[var(--dialog-body-bleed,var(--dialog-body-padding))] -my-1 min-h-0 overflow-y-auto overscroll-contain border-y border-transparent px-(--dialog-body-padding) py-1 transition-colors outline-none focus-visible:ring-inset data-overflow-bottom:border-b-border data-overflow-top:border-t-border",
        // First in the content of a dialog, or of a sheet, as SheetBody is a
        // DialogBody. A hidden title placed first does not count, and a
        // wrapper such as a <form className="contents"> is seen through:
        // reach the top edge, pad like the content and drop the divider.
        "[&:is(:is([data-slot=dialog-content],[data-slot=sheet-content])>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>.sr-only:first-child+*,:is([data-slot=dialog-content],[data-slot=sheet-content])>:first-child>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>.sr-only:first-child+*>:first-child)]:-mt-[var(--dialog-body-bleed,var(--dialog-body-padding))] [&:is(:is([data-slot=dialog-content],[data-slot=sheet-content])>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>.sr-only:first-child+*,:is([data-slot=dialog-content],[data-slot=sheet-content])>:first-child>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>.sr-only:first-child+*>:first-child)]:rounded-t-[inherit] [&:is(:is([data-slot=dialog-content],[data-slot=sheet-content])>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>.sr-only:first-child+*,:is([data-slot=dialog-content],[data-slot=sheet-content])>:first-child>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>.sr-only:first-child+*>:first-child)]:border-t-0 [&:is(:is([data-slot=dialog-content],[data-slot=sheet-content])>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>.sr-only:first-child+*,:is([data-slot=dialog-content],[data-slot=sheet-content])>:first-child>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>.sr-only:first-child+*>:first-child)]:pt-(--dialog-body-padding)",
        // ...and keep clear of the built-in X, when there is one.
        "[&:is(:is([data-slot=dialog-content],[data-slot=sheet-content]):has(>[data-corner-close])>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content]):has(>[data-corner-close])>.sr-only:first-child+*,:is([data-slot=dialog-content],[data-slot=sheet-content]):has(>[data-corner-close])>:first-child>:first-child,:is([data-slot=dialog-content],[data-slot=sheet-content]):has(>[data-corner-close])>.sr-only:first-child+*>:first-child)]:pr-[calc(var(--dialog-body-padding)+2.5rem)]",
        // Last in the content, or last before the built-in X: the bottom edge.
        "[&:is(:is([data-slot=dialog-content],[data-slot=sheet-content])>:last-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>:has(+[data-corner-close]),:is([data-slot=dialog-content],[data-slot=sheet-content])>:last-child>:last-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>:has(+[data-corner-close])>:last-child)]:-mb-[var(--dialog-body-bleed,var(--dialog-body-padding))] [&:is(:is([data-slot=dialog-content],[data-slot=sheet-content])>:last-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>:has(+[data-corner-close]),:is([data-slot=dialog-content],[data-slot=sheet-content])>:last-child>:last-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>:has(+[data-corner-close])>:last-child)]:rounded-b-[inherit] [&:is(:is([data-slot=dialog-content],[data-slot=sheet-content])>:last-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>:has(+[data-corner-close]),:is([data-slot=dialog-content],[data-slot=sheet-content])>:last-child>:last-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>:has(+[data-corner-close])>:last-child)]:border-b-0 [&:is(:is([data-slot=dialog-content],[data-slot=sheet-content])>:last-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>:has(+[data-corner-close]),:is([data-slot=dialog-content],[data-slot=sheet-content])>:last-child>:last-child,:is([data-slot=dialog-content],[data-slot=sheet-content])>:has(+[data-corner-close])>:last-child)]:pb-(--dialog-body-padding)",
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
  /** Text of the close button that `showCloseButton` adds. */
  closeLabel?: string
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "cn-dialog-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          {closeLabel}
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("cn-dialog-title cn-font-heading", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("cn-dialog-description", className)}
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
