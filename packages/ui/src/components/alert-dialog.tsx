"use client"

import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { useMergedRefs } from "@athene-x/ui/lib/refs"

// Our names go through cva because the style transform only resolves a cn-*
// name that is a plain string, not one behind a condition.
const alertDialogSpacingVariants = cva("", {
  variants: {
    spacing: {
      default: "",
      sm: "cn-alert-dialog-content-spacing-sm",
    },
  },
})

const alertDialogMediaVariants = cva("", {
  variants: {
    variant: {
      default: "",
      destructive: "cn-alert-dialog-media-variant-destructive",
    },
  },
})

type AlertDialogContextValue = {
  /** An action that returned a promise is still running. */
  pending: boolean
  /** The same, readable before a re-render. */
  isPending: () => boolean
  /** Returns whether the state was set (false once the dialog is gone). */
  setPending: (pending: boolean) => boolean
  close: () => void
  /** Cancel's button, which gets focus when the dialog opens. */
  cancelRef: React.RefObject<HTMLButtonElement | null>
}

// Null outside <AlertDialog>: the parts then do what upstream's do.
const AlertDialogContext = React.createContext<AlertDialogContextValue | null>(
  null
)

function AlertDialog({
  onOpenChange,
  actionsRef,
  ...props
}: AlertDialogPrimitive.Root.Props) {
  const [pending, setPendingState] = React.useState(false)
  const pendingRef = React.useRef(false)
  const mountedRef = React.useRef(false)
  const ownActionsRef = React.useRef<AlertDialogPrimitive.Root.Actions | null>(
    null
  )
  const actions = actionsRef ?? ownActionsRef
  const cancelRef = React.useRef<HTMLButtonElement | null>(null)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const context = React.useMemo<AlertDialogContextValue>(
    () => ({
      pending,
      isPending: () => pendingRef.current,
      setPending: (next) => {
        pendingRef.current = next
        if (!mountedRef.current) return false
        setPendingState(next)
        return true
      },
      close: () => actions.current?.close(),
      cancelRef,
    }),
    [pending, actions]
  )

  return (
    <AlertDialogContext value={context}>
      <AlertDialogPrimitive.Root
        data-slot="alert-dialog"
        actionsRef={actions}
        onOpenChange={(open, details) => {
          // While an action runs, Escape can't close the dialog under it.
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

function AlertDialogPortal({ ...props }: AlertDialogPrimitive.Portal.Props) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  )
}

function AlertDialogOverlay({
  className,
  ...props
}: AlertDialogPrimitive.Backdrop.Props) {
  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-overlay"
      className={cn(
        "cn-alert-dialog-overlay fixed inset-0 isolate z-50",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogContent({
  className,
  size = "default",
  spacing = "default",
  ref,
  ...props
}: AlertDialogPrimitive.Popup.Props & {
  size?: "default" | "sm"
  /** Padding inside the dialog: `sm` is one step under upstream's. */
  spacing?: "default" | "sm"
}) {
  const cancelRef = React.use(AlertDialogContext)?.cancelRef
  const popupRef = React.useRef<HTMLElement | null>(null)
  const mergedRef = useMergedRefs<HTMLDivElement>(
    popupRef as React.Ref<HTMLDivElement>,
    ref as React.Ref<HTMLDivElement>
  )
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Popup
        data-slot="alert-dialog-content"
        data-size={size}
        data-spacing={spacing}
        ref={mergedRef}
        // a11y: Cancel is the safe choice, so it gets focus first, whatever
        // its place in the DOM, unless the dialog was opened by touch, where
        // Base UI focuses the popup so the keyboard does not open. Without a
        // Cancel it is Base UI's own default. An initialFocus of the caller's
        // wins.
        initialFocus={(interactionType) =>
          interactionType === "touch"
            ? popupRef.current
            : (cancelRef?.current ?? true)
        }
        className={cn(
          "cn-alert-dialog-content group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 outline-none",
          alertDialogSpacingVariants({ spacing }),
          className
        )}
        {...props}
      />
    </AlertDialogPortal>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("cn-alert-dialog-header", className)}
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
        "cn-alert-dialog-footer flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & { variant?: "default" | "destructive" }) {
  return (
    <div
      data-slot="alert-dialog-media"
      // a11y: the icon is decoration; the title says what the dialog is for.
      aria-hidden="true"
      className={cn(
        "cn-alert-dialog-media",
        alertDialogMediaVariants({ variant }),
        className
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("cn-alert-dialog-title cn-font-heading", className)}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("cn-alert-dialog-description", className)}
      {...props}
    />
  )
}

type ButtonClickEvent = Parameters<
  NonNullable<React.ComponentProps<typeof Button>["onClick"]>
>[0]

type AlertDialogActionProps = Omit<
  React.ComponentProps<typeof Button>,
  "onClick"
> & {
  /**
   * Return a promise to keep the dialog open, with the button loading, until
   * it settles. The dialog closes when it resolves, unless
   * `event.preventDefault()` was called. When it rejects, the dialog stays
   * open and usable and the same error is thrown on, so it surfaces as an
   * unhandled rejection, as from an async `onClick` on upstream's button:
   * catch it in `onClick` to show it. A handler that returns nothing leaves
   * the dialog alone, as in upstream. The event is Base UI's, as on
   * upstream's button.
   */
  onClick?: (event: ButtonClickEvent) => void | Promise<unknown>
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | null)?.then === "function"
}

function AlertDialogAction({
  className,
  onClick,
  loading,
  ...props
}: AlertDialogActionProps) {
  const context = React.use(AlertDialogContext)
  const mountedRef = React.useRef(false)
  const pending = context?.pending ?? false

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  return (
    <Button
      data-slot="alert-dialog-action"
      className={cn("cn-alert-dialog-action", className)}
      // Only while an action runs: until then it is upstream's button.
      loading={pending ? true : loading}
      onClick={(event) => {
        if (context?.isPending()) return
        const result = onClick?.(event)
        if (!context || !isPromiseLike(result)) return
        context.setPending(true)
        return Promise.resolve(result).then(
          () => {
            const closes = mountedRef.current && !event.defaultPrevented
            const alive = context.setPending(false)
            if (alive && closes) context.close()
          },
          (error: unknown) => {
            // The dialog stays open and usable. The error is the caller's:
            // it surfaces as an unhandled rejection, as it does from an
            // async onClick on upstream's plain button.
            context.setPending(false)
            throw error
          }
        )
      }}
      {...props}
    />
  )
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  disabled,
  ref,
  ...props
}: AlertDialogPrimitive.Close.Props &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  const context = React.use(AlertDialogContext)
  const mergedRef = useMergedRefs<HTMLButtonElement>(
    context?.cancelRef,
    ref as React.Ref<HTMLButtonElement>
  )
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      className={cn("cn-alert-dialog-cancel", className)}
      render={<Button variant={variant} size={size} />}
      ref={mergedRef}
      // While an action runs, the dialog can't be cancelled under it.
      disabled={disabled || context?.pending || undefined}
      {...props}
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
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
