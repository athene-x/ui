"use client"

import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCircleCheck,
  IconInfoCircle,
  IconLoader2,
  IconX,
} from "@tabler/icons-react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

type ClassName = { className?: string }

const {
  createToastManager,
  useToastManager,
  Provider: ToastProvider,
} = ToastPrimitive
const toast = createToastManager()

function ToastPortal({
  className,
  ...props
}: Omit<ToastPrimitive.Portal.Props, "className"> & ClassName) {
  return (
    <ToastPrimitive.Portal
      data-slot="toast-portal"
      {...props}
      className={cn(className)}
    />
  )
}

function ToastViewport({
  className,
  notificationsLabel = "Notifications",
  ...props
}: Omit<ToastPrimitive.Viewport.Props, "className"> &
  ClassName & {
    /** Accessible name of the notification region, reachable with F6. */
    notificationsLabel?: string
  }) {
  return (
    <ToastPrimitive.Viewport
      aria-label={notificationsLabel}
      data-slot="toast-viewport"
      {...props}
      className={cn(
        "pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex max-h-[calc(100dvh-2rem)] flex-col-reverse gap-2 overflow-y-auto p-1 outline-none sm:start-auto sm:w-96",
        className
      )}
    />
  )
}

function Toast({
  className,
  ...props
}: Omit<ToastPrimitive.Root.Props, "className"> & ClassName) {
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      {...props}
      className={cn(
        "pointer-events-auto relative w-full shrink-0 touch-pan-y rounded-lg border-(length:--surface-border-width) border-border bg-popover text-sm text-popover-foreground shadow-(--popup-shadow) outline-none focus-visible:ring-2 focus-visible:ring-ring/50 data-limited:hidden",
        "translate-x-[var(--toast-swipe-movement-x,0px)] translate-y-[var(--toast-swipe-movement-y,0px)] data-swiping:duration-0 motion-safe:transition-[opacity,translate] motion-safe:duration-200",
        "data-ending-style:pointer-events-none data-ending-style:translate-x-[var(--toast-exit-x,0px)] data-ending-style:translate-y-[var(--toast-exit-y,0.75rem)] data-ending-style:opacity-0 data-starting-style:translate-y-3 data-starting-style:opacity-0",
        "data-[swipe-direction=down]:[--toast-exit-y:100%] data-[swipe-direction=left]:[--toast-exit-x:-100%] data-[swipe-direction=right]:[--toast-exit-x:100%] data-[swipe-direction=up]:[--toast-exit-y:-100%]",
        className
      )}
    />
  )
}

function ToastContent({
  className,
  ...props
}: Omit<ToastPrimitive.Content.Props, "className"> & ClassName) {
  return (
    <ToastPrimitive.Content
      data-slot="toast-content"
      {...props}
      className={cn("flex min-w-0 items-start gap-3 p-4", className)}
    />
  )
}

function ToastTitle({
  className,
  ...props
}: Omit<ToastPrimitive.Title.Props, "className"> & ClassName) {
  return (
    <ToastPrimitive.Title
      data-slot="toast-title"
      {...props}
      className={cn(
        "font-heading text-base/snug font-semibold wrap-anywhere",
        className
      )}
    />
  )
}

function ToastDescription({
  className,
  ...props
}: Omit<ToastPrimitive.Description.Props, "className"> & ClassName) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      {...props}
      className={cn(
        "text-sm/relaxed wrap-anywhere text-muted-foreground",
        className
      )}
    />
  )
}

function ToastAction({
  className,
  render = <Button variant="outline" size="sm" />,
  ...props
}: Omit<ToastPrimitive.Action.Props, "className"> & ClassName) {
  return (
    <ToastPrimitive.Action
      data-slot="toast-action"
      render={render}
      {...props}
      className={cn("max-w-full whitespace-normal", className)}
    />
  )
}

function ToastClose({
  className,
  children = <IconX aria-hidden="true" />,
  closeLabel = "Dismiss notification",
  render = <Button variant="ghost" size="icon-sm" />,
  ...props
}: Omit<ToastPrimitive.Close.Props, "className"> &
  ClassName & {
    /** Accessible name of the dismiss button. */
    closeLabel?: string
  }) {
  return (
    <ToastPrimitive.Close
      aria-label={closeLabel}
      data-slot="toast-close"
      render={render}
      {...props}
      className={cn(
        "relative -me-2 -mt-2 shrink-0 text-muted-foreground",
        className
      )}
    >
      {children}
    </ToastPrimitive.Close>
  )
}

const icons = {
  success: <IconCircleCheck className="text-success" />,
  info: <IconInfoCircle className="text-brand" />,
  warning: <IconAlertTriangle className="text-warning" />,
  error: <IconAlertCircle className="text-destructive" />,
  loading: <IconLoader2 className="motion-safe:animate-spin" />,
}

function ToastList({
  closeLabel,
  toastLabel,
}: {
  closeLabel?: string
  toastLabel: string
}) {
  const { toasts } = useToastManager()
  return toasts.map((item) => (
    <Toast key={item.id} toast={item} swipeDirection="right">
      <ToastContent>
        {item.type && Object.hasOwn(icons, item.type) && (
          <span
            data-slot="toast-icon"
            aria-hidden="true"
            className="mt-0.5 shrink-0 [&>svg]:size-5"
          >
            {icons[item.type as keyof typeof icons]}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          {item.title ? (
            <ToastTitle />
          ) : (
            <ToastTitle className="sr-only">{toastLabel}</ToastTitle>
          )}
          {item.description && <ToastDescription />}
          {item.actionProps && <ToastAction className="mt-2" />}
        </div>
        <ToastClose closeLabel={closeLabel} />
      </ToastContent>
    </Toast>
  ))
}

/** Mount one Toaster per manager so updates share a notification region. */
function Toaster({
  children,
  toastManager = toast,
  closeLabel,
  notificationsLabel,
  toastLabel = "Notification",
  ...props
}: ToastPrimitive.Provider.Props & {
  /** Accessible name of the dismiss buttons. */
  closeLabel?: string
  /** Accessible name of the notification region. */
  notificationsLabel?: string
  /** Accessible title for entries with a description only. */
  toastLabel?: string
}) {
  return (
    <ToastProvider toastManager={toastManager} {...props}>
      {children}
      <ToastPortal>
        <ToastViewport notificationsLabel={notificationsLabel}>
          <ToastList closeLabel={closeLabel} toastLabel={toastLabel} />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}

export {
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  Toaster,
  createToastManager,
  toast,
  useToastManager,
}
