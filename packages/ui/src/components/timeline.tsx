import { cva } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Every root sets all three properties, so a nested timeline inherits none.
// The icons' size is a property too: with the size in the selector's own rule,
// an outer timeline would also size the icons of a nested one.
const timelineVariants = cva(
  "cn-timeline @container/timeline flex min-w-0 flex-col [:where(&_[data-slot=timeline-indicator]_svg)]:size-(--timeline-icon)",
  {
    variants: {
      size: {
        default:
          "[--timeline-gap:1.5rem] [--timeline-icon:1rem] [--timeline-rail:2rem]",
        sm: "[--timeline-gap:1rem] [--timeline-icon:0.875rem] [--timeline-rail:1.5rem]",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
)

/**
 * Events in order, such as a record's history or an activity feed. Renders
 * an `<ol>`; give it an `aria-label` such as "Activity" when no heading
 * names it.
 */
function Timeline({
  size,
  className,
  render,
  ...props
}: React.ComponentProps<"ol"> &
  RenderProp & {
    /** Size of the indicators and the space between events. */
    size?: "sm" | "default"
  }) {
  return renderElement(
    render,
    <ol
      data-slot="timeline"
      className={cn(timelineVariants({ size }), className)}
      {...props}
    />
  )
}

/**
 * One event. Put a `TimelineIndicator`, a `TimelineTitle`, an optional
 * `TimelineTime` and `TimelineDescription`, and anything else (a quote, an
 * attachment) below them.
 */
function TimelineItem({
  className,
  render,
  ...props
}: React.ComponentProps<"li"> & RenderProp) {
  return renderElement(
    render,
    <li
      data-slot="timeline-item"
      className={cn(
        "relative grid min-w-0 grid-cols-[var(--timeline-rail)_minmax(0,1fr)_auto] content-start gap-x-3 gap-y-1",
        "[:where(&:not(:last-child))]:pb-(--timeline-gap)",
        // The line down to the next event, under the indicator.
        "before:absolute before:start-[calc(var(--timeline-rail)/2_-_0.5px)] before:top-[calc(var(--timeline-rail)_+_0.25rem)] before:bottom-1 before:w-px before:bg-border last:before:hidden",
        // Anything that isn't a timeline part goes under the title.
        "[:where(&>:not([data-slot^=timeline-]))]:col-span-2 [:where(&>:not([data-slot^=timeline-]))]:col-start-2",
        // Without a time, the title takes the time's column too.
        "[:where(&:not(:has(>[data-slot=timeline-time]))>[data-slot=timeline-title])]:col-span-2",
        className
      )}
      {...props}
    />
  )
}

const timelineIndicatorVariants = cva(
  "relative col-start-1 row-start-1 flex size-(--timeline-rail) shrink-0 items-center justify-center rounded-full [&>[data-slot=avatar]]:size-full [:where(&_svg)]:pointer-events-none [:where(&_svg)]:shrink-0",
  {
    variants: {
      variant: {
        default: "[--timeline-color:var(--muted-foreground)]",
        brand: "[--timeline-color:var(--brand)]",
        success: "[--timeline-color:var(--success)]",
        warning: "[--timeline-color:var(--warning)]",
        destructive: "[--timeline-color:var(--destructive)]",
      },
      // An icon, text or avatar sits in a tinted circle; an avatar fills it,
      // so it gets neither the border nor the tint.
      content: {
        true: "border-(--timeline-color)/35 text-[color:color-mix(in_oklab,var(--timeline-color)_75%,var(--foreground))] [:where(&:not(:has([data-slot=avatar])))]:border [:where(&:not(:has([data-slot=avatar])))]:bg-[color-mix(in_oklab,var(--timeline-color)_12%,var(--background))]",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

// What React renders nothing for, as in description-list.tsx. Each component
// is one registry file, so the rule is repeated rather than shared.
function isEmpty(children: React.ReactNode): boolean {
  return (
    children === null ||
    children === undefined ||
    typeof children === "boolean" ||
    children === "" ||
    (Array.isArray(children) && children.every(isEmpty))
  )
}

/** The dot on the line, or an icon or `Avatar` when given one. */
function TimelineIndicator({
  variant,
  children,
  className,
  render,
  ...props
}: React.ComponentProps<"span"> &
  RenderProp & {
    /**
     * Colour of the dot or icon. Colour alone doesn't reach everyone, so say
     * what happened in the title too.
     */
    variant?: "default" | "brand" | "success" | "warning" | "destructive"
  }) {
  const hasContent = !isEmpty(children)

  return renderElement(
    render,
    <span
      data-slot="timeline-indicator"
      aria-hidden
      className={cn(
        timelineIndicatorVariants({ variant, content: hasContent }),
        className
      )}
      {...props}
    >
      {hasContent ? (
        children
      ) : (
        <span className="size-2.5 rounded-full bg-(--timeline-color)" />
      )}
    </span>
  )
}

/** What happened, such as "Jane approved the request". */
function TimelineTitle({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="timeline-title"
      className={cn(
        "cn-timeline-title col-start-2 row-start-1 flex min-h-(--timeline-rail) min-w-0 items-center wrap-anywhere text-foreground",
        className
      )}
      {...props}
    />
  )
}

/**
 * When it happened. Renders a `<time>`; `dateTime` takes the moment in
 * machine-readable form, such as `2026-11-30T09:14`, so relative text like
 * "2h ago" still has an exact time behind it.
 */
function TimelineTime({
  className,
  render,
  ...props
}: React.ComponentProps<"time"> & RenderProp) {
  return renderElement(
    render,
    <time
      data-slot="timeline-time"
      className={cn(
        "col-start-3 row-start-1 flex min-h-(--timeline-rail) items-center text-xs whitespace-nowrap text-muted-foreground tabular-nums",
        // On a narrow timeline the time moves under the title, so the title
        // keeps its width.
        "@max-xs/timeline:col-start-2 @max-xs/timeline:row-start-2 @max-xs/timeline:min-h-0",
        className
      )}
      {...props}
    />
  )
}

/** More about the event, under the title. */
function TimelineDescription({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="timeline-description"
      className={cn(
        "col-span-2 col-start-2 min-w-0 wrap-anywhere text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Timeline,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
}
