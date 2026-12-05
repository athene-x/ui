"use client"

import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"
import { createContext, use, useRef, useState } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { cn } from "@athene-x/ui/lib/utils"

type AlertDialogContextValue = {
  pending: boolean
  setPending: (pending: boolean) => void
  close: () => void
  cancelRef: React.RefObject<HTMLButtonElement | null>
}

const AlertDialogContext = createContext<AlertDialogContextValue | null>(null)

function useAlertDialog() {
  const context = use(AlertDialogContext)
  if (!context) {
    throw new Error("AlertDialog parts must be used inside <AlertDialog>.")
  }
  return context
}

/**
 * Asks the user to confirm an action, usually one that can't be undone.
 * Unlike Dialog, clicking outside doesn't close it, and Cancel gets focus
 * first, so a stray Enter can't confirm.
 */
function AlertDialog({
  onOpenChange,
  actionsRef,
  ...props
}: AlertDialogPrimitive.Root.Props) {
  const [pending, setPendingState] = useState(false)
  // Read synchronously in onOpenChange, which can run before a re-render.
  const pendingRef = useRef(false)
  const ownActionsRef = useRef<AlertDialogPrimitive.Root.Actions | null>(null)
  const actions = actionsRef ?? ownActionsRef
  const cancelRef = useRef<HTMLButtonElement | null>(null)

  const setPending = (next: boolean) => {
    pendingRef.current = next
    setPendingState(next)
  }

  return (
    <AlertDialogContext
      value={{
        pending,
        setPending,
        close: () => actions.current?.close(),
        cancelRef,
      }}
    >
      <AlertDialogPrimitive.Root
        data-slot="alert-dialog"
        actionsRef={actions}
        onOpenChange={(open, details) => {
          // While the action runs, Escape can't close the dialog and orphan it.
          if (pendingRef.current) {
            details.cancel()
            return
          }
          onOpenChange?.(open, details)
        }}
        {...props}
      />
    </AlertDialogContext>
  )
}

function AlertDialogTrigger({ ...props }: AlertDialogPrimitive.Trigger.Props) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  )
}

function AlertDialogContent({
  className,
  width = "sm",
  size = "default",
  ...props
}: Omit<AlertDialogPrimitive.Popup.Props, "className"> & {
  className?: string
  /** Largest width. A confirmation is short, so it starts narrow. */
  width?: "sm" | "default"
  /** Spacing inside the dialog, as on Dialog and Sheet. */
  size?: "sm" | "default"
}) {
  const { cancelRef } = useAlertDialog()

  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop
        data-slot="alert-dialog-overlay"
        className="fixed inset-0 isolate z-50 bg-black/50 duration-150 supports-backdrop-filter:backdrop-blur-xs motion-reduce:animate-none dark:bg-black/70 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
      />
      <AlertDialogPrimitive.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <AlertDialogPrimitive.Popup
          data-slot="alert-dialog-content"
          data-width={width}
          data-size={size}
          initialFocus={() => cancelRef.current ?? true}
          className={cn(
            "flex max-h-full w-full flex-col gap-6 overflow-y-auto rounded-xl border-(length:--surface-border-width) border-border bg-popover p-6 text-sm text-popover-foreground shadow-(--popup-shadow) outline-none data-[size=sm]:gap-4 data-[size=sm]:p-4",
            "max-w-sm data-[width=default]:max-w-lg",
            "duration-150 motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        />
      </AlertDialogPrimitive.Viewport>
    </AlertDialogPrimitive.Portal>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        "grid gap-1.5 has-data-[slot=alert-dialog-media]:grid-cols-[auto_minmax(0,1fr)] has-data-[slot=alert-dialog-media]:gap-x-4",
        className
      )}
      {...props}
    />
  )
}

/** An icon beside the title that signals what kind of action this is. */
function AlertDialogMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & { variant?: "default" | "destructive" }) {
  return (
    <div
      data-slot="alert-dialog-media"
      data-variant={variant}
      aria-hidden="true"
      className={cn(
        "row-span-2 grid size-10 place-items-center rounded-lg bg-muted text-foreground data-[variant=destructive]:bg-destructive/10 data-[variant=destructive]:text-destructive dark:data-[variant=destructive]:bg-destructive/20 [&_svg:not([class*='size-'])]:size-5",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: Omit<AlertDialogPrimitive.Title.Props, "className"> & {
  className?: string
}) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        "self-center font-heading text-base leading-snug font-semibold break-words",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: Omit<AlertDialogPrimitive.Description.Props, "className"> & {
  className?: string
}) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(
        "col-start-[-2] text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogCancel({
  variant = "outline",
  disabled,
  ref,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { pending, cancelRef } = useAlertDialog()
  const mergedRef = useMergedRefs<HTMLButtonElement>(
    cancelRef,
    ref as React.Ref<HTMLButtonElement>
  )

  return (
    <AlertDialogPrimitive.Close
      ref={mergedRef}
      data-slot="alert-dialog-cancel"
      render={<Button variant={variant} disabled={disabled || pending} />}
      {...(props as AlertDialogPrimitive.Close.Props)}
    />
  )
}

type AlertDialogActionProps = Omit<
  React.ComponentProps<typeof Button>,
  "onClick" | "loading"
> & {
  /**
   * Runs the action. Return a promise to keep the dialog open with a spinner
   * until it settles; it closes when the promise resolves. To keep it open
   * (say, to show an error), call `event.preventDefault()`. If the promise
   * rejects, the dialog stays open and the error propagates.
   */
  onClick?: (
    event: React.MouseEvent<HTMLButtonElement>
  ) => void | Promise<unknown>
}

function AlertDialogAction({ onClick, ...props }: AlertDialogActionProps) {
  const { pending, setPending, close } = useAlertDialog()

  return (
    <Button
      data-slot="alert-dialog-action"
      loading={pending}
      onClick={async (event: React.MouseEvent<HTMLButtonElement>) => {
        const result = onClick?.(event)
        if (result instanceof Promise) {
          setPending(true)
          try {
            await result
          } finally {
            setPending(false)
          }
        }
        if (!event.defaultPrevented) close()
      }}
      {...(props as React.ComponentProps<typeof Button>)}
    />
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
}
