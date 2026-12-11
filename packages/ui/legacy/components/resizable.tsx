"use client"

import {
  Group,
  Panel,
  Separator,
  type GroupProps,
  type PanelProps,
  type SeparatorProps,
} from "react-resizable-panels"

import { cn } from "@athene-x/ui/lib/utils"

function ResizablePanelGroup({
  className,
  style,
  variant = "plain",
  ...props
}: GroupProps & {
  /** Add a border around the group. */
  variant?: "plain" | "outline"
}) {
  return (
    <Group
      data-slot="resizable-panel-group"
      data-variant={variant}
      {...props}
      // The primitive sets inline dimensions that otherwise override sizing utilities.
      style={{ height: undefined, width: undefined, ...style }}
      className={cn(
        "h-full min-h-0 w-full min-w-0",
        variant === "outline" &&
          "rounded-lg border-(length:--surface-border-width) border-border",
        className
      )}
    />
  )
}

function ResizablePanel({ className, ...props }: PanelProps) {
  return (
    <Panel
      data-slot="resizable-panel"
      {...props}
      className={cn("min-h-0 min-w-0 overflow-auto", className)}
    />
  )
}

function ResizableHandle({
  className,
  resizeLabel = "Resize panels",
  withHandle = false,
  ...props
}: Omit<SeparatorProps, "children"> & {
  /** Name of the resize control. Include the panel name when there are several handles. */
  resizeLabel?: string
  /** Show a grip over the separator line. */
  withHandle?: boolean
}) {
  return (
    <Separator
      data-slot="resizable-handle"
      aria-label={resizeLabel}
      {...props}
      className={cn(
        "group/resizable-handle relative z-1 flex items-center justify-center bg-border outline-none focus-visible:ring-2 focus-visible:ring-ring/50 data-[separator=active]:bg-primary",
        "aria-[orientation=horizontal]:h-(--surface-border-width) aria-[orientation=vertical]:w-(--surface-border-width)",
        className
      )}
    >
      {withHandle && (
        <span
          aria-hidden="true"
          className="pointer-events-none flex shrink-0 rounded-full bg-muted-foreground group-aria-[orientation=horizontal]/resizable-handle:h-1.5 group-aria-[orientation=horizontal]/resizable-handle:w-7 group-aria-[orientation=vertical]/resizable-handle:h-7 group-aria-[orientation=vertical]/resizable-handle:w-1.5 group-data-[separator=active]/resizable-handle:bg-primary"
        />
      )}
    </Separator>
  )
}

export { ResizableHandle, ResizablePanel, ResizablePanelGroup }
