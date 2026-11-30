import type * as React from "react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"
import { cn } from "@athene-x/ui/lib/utils"

function Trace({
  className,
  size = "default",
  variant = "plain",
  ...props
}: React.ComponentProps<"div"> & {
  /** Adds a surface when the trace stands on its own. */
  variant?: "plain" | "outline"
  size?: "sm" | "default"
}) {
  return (
    <div
      data-slot="trace"
      data-size={size}
      data-variant={variant}
      {...props}
      className={cn(
        "group/trace grid w-full min-w-0 gap-2 text-sm",
        variant === "outline" &&
          "rounded-xl border-(length:--surface-border-width) border-border bg-card shadow-(--surface-shadow)",
        variant === "outline" && (size === "sm" ? "p-4" : "p-6"),
        className
      )}
    />
  )
}

function TraceLine({
  className,
  status,
  children,
  runningLabel = "Running",
  pendingLabel = "Pending",
  completeLabel = "Complete",
  errorLabel = "Failed",
  ...props
}: React.ComponentProps<"span"> & {
  /** Shows text for the step's current state. Omit for informational rows. */
  status?: "running" | "pending" | "complete" | "error"
  runningLabel?: string
  pendingLabel?: string
  completeLabel?: string
  errorLabel?: string
}) {
  const statusLabel = status
    ? {
        running: runningLabel,
        pending: pendingLabel,
        complete: completeLabel,
        error: errorLabel,
      }[status]
    : undefined

  return (
    <span
      data-slot="trace-line"
      data-status={status}
      {...props}
      className={cn(
        "flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 text-sm wrap-anywhere",
        className
      )}
    >
      {children}
      {statusLabel && (
        <span
          data-slot="trace-status"
          className={cn(
            "inline-flex min-w-0 items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs wrap-anywhere text-foreground",
            status === "error" &&
              "bg-destructive/10 text-[color:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]"
          )}
        >
          {status === "running" && (
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full bg-current motion-safe:animate-pulse"
            />
          )}
          {statusLabel}
        </span>
      )}
    </span>
  )
}

function TraceIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-icon"
      {...props}
      aria-hidden="true"
      className={cn(
        "inline-grid size-4 shrink-0 place-items-center self-center text-muted-foreground [&>svg]:size-4",
        className
      )}
    />
  )
}

function TraceTitle({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-title"
      {...props}
      className={cn("min-w-0 font-medium wrap-anywhere", className)}
    />
  )
}

function TraceDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-description"
      {...props}
      className={cn(
        "min-w-0 wrap-anywhere text-muted-foreground tabular-nums",
        className
      )}
    />
  )
}

type CollapsibleProps = React.ComponentProps<typeof Collapsible>

function TraceCollapsible({
  className,
  ...props
}: Omit<CollapsibleProps, "open"> &
  (
    | { open?: undefined }
    | {
        open: boolean
        onOpenChange: NonNullable<CollapsibleProps["onOpenChange"]>
      }
  )) {
  return (
    <Collapsible
      data-slot="trace-collapsible"
      {...props}
      className={cn("w-full min-w-0", className)}
    />
  )
}

function TraceCollapsibleTrigger({
  className,
  showIndicator = true,
  ...props
}: React.ComponentProps<typeof CollapsibleTrigger>) {
  return (
    <CollapsibleTrigger
      data-slot="trace-collapsible-trigger"
      showIndicator={showIndicator}
      {...props}
      className={cn("group-data-[size=sm]/trace:min-h-8", className)}
    />
  )
}

function TraceCollapsibleContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CollapsibleContent>) {
  return (
    <CollapsibleContent
      data-slot="trace-collapsible-content"
      {...props}
      className={cn(className)}
    >
      <div className="grid min-w-0 gap-2 border-s-(length:--surface-border-width) border-border ps-3 text-sm wrap-anywhere">
        {children}
      </div>
    </CollapsibleContent>
  )
}

export {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
}
