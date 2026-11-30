import { Progress as ProgressPrimitive } from "@base-ui/react/progress"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const variants = {
  default: "[--progress-color:var(--primary)]",
  success: "[--progress-color:var(--success)]",
  warning: "[--progress-color:var(--warning)]",
}

type ProgressProps = Omit<ProgressPrimitive.Root.Props, "className"> & {
  className?: string
  /** Thickness of the track. */
  size?: "sm" | "default" | "lg"
  /** Color of the fill. Keep the label and value available to convey status. */
  variant?: keyof typeof variants
  /** Optional custom track, rendered after the label and value. */
  track?: React.ReactElement
}

function Progress({
  className,
  size = "default",
  variant = "default",
  track,
  children,
  ...props
}: ProgressProps) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      data-size={size}
      {...props}
      className={cn(
        "group/progress grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 text-sm",
        variants[variant],
        className
      )}
    >
      {children}
      {track ?? (
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      )}
    </ProgressPrimitive.Root>
  )
}

function ProgressTrack({
  className,
  ...props
}: Omit<ProgressPrimitive.Track.Props, "className"> & { className?: string }) {
  return (
    <ProgressPrimitive.Track
      data-slot="progress-track"
      {...props}
      className={cn(
        "col-span-full h-2 overflow-hidden rounded-full bg-muted group-data-[size=lg]/progress:h-3 group-data-[size=sm]/progress:h-1.5",
        className
      )}
    />
  )
}

function ProgressIndicator({
  className,
  ...props
}: Omit<ProgressPrimitive.Indicator.Props, "className"> & {
  className?: string
}) {
  return (
    <ProgressPrimitive.Indicator
      data-slot="progress-indicator"
      {...props}
      className={cn(
        "h-full rounded-full bg-(--progress-color) transition-[width] motion-reduce:transition-none",
        "data-indeterminate:bg-transparent data-indeterminate:bg-[repeating-linear-gradient(135deg,var(--progress-color)_0_4px,transparent_4px_8px)] motion-safe:data-indeterminate:animate-pulse",
        className
      )}
    />
  )
}

function ProgressLabel({
  className,
  ...props
}: Omit<ProgressPrimitive.Label.Props, "className"> & { className?: string }) {
  return (
    <ProgressPrimitive.Label
      data-slot="progress-label"
      {...props}
      className={cn(
        "col-start-1 row-start-1 min-w-0 font-medium wrap-anywhere",
        className
      )}
    />
  )
}

function ProgressValue({
  className,
  ...props
}: Omit<ProgressPrimitive.Value.Props, "className"> & { className?: string }) {
  return (
    <ProgressPrimitive.Value
      data-slot="progress-value"
      {...props}
      className={cn(
        "col-start-2 row-start-1 text-muted-foreground tabular-nums",
        className
      )}
    />
  )
}

export {
  Progress,
  ProgressTrack,
  ProgressIndicator,
  ProgressLabel,
  ProgressValue,
}
