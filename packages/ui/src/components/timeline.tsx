import { cloneElement, createElement, isValidElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type RenderProp = {
  /**
   * Element to render instead of the default one. Its props win over the
   * part's props, and the class names are merged.
   */
  render?: React.ReactElement<{ className?: string }>
}

// The parts stay server components, so this is a plain clone rather than
// Base UI's `useRender` hook, the same as Card and PageHeader.
function renderPart<P extends RenderProp & { className?: string }>(
  { render, className, ...props }: P,
  slot: string,
  baseClassName: string,
  defaultElement: "ol" | "li" | "span" | "div" | "p" | "time"
) {
  const merged = {
    "data-slot": slot,
    ...props,
    className: cn(baseClassName, className),
  }

  if (!isValidElement(render)) {
    return createElement(defaultElement, merged)
  }

  return cloneElement(render, {
    ...merged,
    ...render.props,
    className: cn(merged.className, render.props.className),
  })
}

type PartProps<E extends keyof React.JSX.IntrinsicElements> = Omit<
  React.ComponentProps<E>,
  "className"
> &
  RenderProp & { className?: string }

type TimelineProps = PartProps<"ol"> & {
  /** Size of the indicators and the space between events. */
  size?: "sm" | "default"
}

/**
 * Events in order, such as a record's history or an activity feed. Renders
 * an `<ol>`; give it an `aria-label` such as "Activity" when no heading
 * names it.
 */
function Timeline({ size = "default", ...props }: TimelineProps) {
  return renderPart(
    { "data-size": size, ...props },
    "timeline",
    cn(
      "group/timeline @container/timeline flex min-w-0 flex-col text-sm",
      size === "sm"
        ? "[--timeline-gap:1rem] [--timeline-rail:1.5rem]"
        : "[--timeline-gap:1.5rem] [--timeline-rail:2rem]"
    ),
    "ol"
  )
}

/**
 * One event. Put a `TimelineIndicator`, a `TimelineTitle`, an optional
 * `TimelineTime` and `TimelineDescription`, and anything else (a quote, an
 * attachment) below them.
 */
function TimelineItem(props: PartProps<"li">) {
  return renderPart(
    props,
    "timeline-item",
    cn(
      "relative grid min-w-0 grid-cols-[var(--timeline-rail)_minmax(0,1fr)_auto] content-start gap-x-3 gap-y-1 pb-(--timeline-gap) last:pb-0",
      // The line down to the next event, under the indicator.
      "before:absolute before:start-[calc(var(--timeline-rail)/2_-_0.5px)] before:top-[calc(var(--timeline-rail)_+_0.25rem)] before:bottom-1 before:w-px before:bg-border last:before:hidden",
      // Anything that isn't a timeline part goes under the title.
      "[&>:not([data-slot^=timeline-])]:col-span-2 [&>:not([data-slot^=timeline-])]:col-start-2",
      // Without a time, the title takes the time's column too.
      "[&:not(:has(>[data-slot=timeline-time]))>[data-slot=timeline-title]]:col-span-2"
    ),
    "li"
  )
}

const tones = {
  neutral: "[--timeline-color:var(--muted-foreground)]",
  brand: "[--timeline-color:var(--brand)]",
  success: "[--timeline-color:var(--success)]",
  warning: "[--timeline-color:var(--warning)]",
  destructive: "[--timeline-color:var(--destructive)]",
}

type TimelineIndicatorProps = PartProps<"span"> & {
  /**
   * Colour of the dot or icon. Colour alone doesn't reach everyone, so say
   * what happened in the title too.
   */
  tone?: keyof typeof tones
  /** An icon or an `Avatar` in place of the dot. */
  children?: React.ReactNode
}

/** The dot on the line, or an icon or `Avatar` when given one. */
function TimelineIndicator({
  tone = "neutral",
  children,
  ...props
}: TimelineIndicatorProps) {
  const hasContent = children !== undefined && children !== null

  return renderPart(
    {
      "data-tone": tone,
      "aria-hidden": true,
      ...props,
      children: hasContent ? (
        children
      ) : (
        <span className="size-2.5 rounded-full bg-(--timeline-color)" />
      ),
    },
    "timeline-indicator",
    cn(
      "relative col-start-1 row-start-1 flex size-(--timeline-rail) shrink-0 items-center justify-center rounded-full",
      tones[tone],
      hasContent &&
        "border-(length:--control-border-width) border-(--timeline-color)/35 bg-[color-mix(in_oklab,var(--timeline-color)_12%,var(--background))] text-[color:color-mix(in_oklab,var(--timeline-color)_75%,var(--foreground))]",
      "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 group-data-[size=sm]/timeline:[&_svg]:size-3.5",
      "has-data-[slot=avatar]:border-0 has-data-[slot=avatar]:bg-transparent [&>[data-slot=avatar]]:size-full"
    ),
    "span"
  )
}

/** What happened, such as "Jane approved the request". */
function TimelineTitle(props: PartProps<"div">) {
  return renderPart(
    props,
    "timeline-title",
    cn(
      "col-start-2 row-start-1 flex min-h-(--timeline-rail) min-w-0 items-center leading-snug font-(weight:--control-font-weight) wrap-anywhere text-foreground"
    ),
    "div"
  )
}

type TimelineTimeProps = PartProps<"time"> & {
  /**
   * The moment in machine-readable form, such as `2026-11-30T09:14`, so
   * relative text like "2h ago" still has an exact time behind it.
   */
  dateTime?: string
}

/** When it happened. Renders a `<time>`. */
function TimelineTime(props: TimelineTimeProps) {
  return renderPart(
    props,
    "timeline-time",
    cn(
      "col-start-3 row-start-1 flex min-h-(--timeline-rail) items-center text-xs whitespace-nowrap text-muted-foreground tabular-nums",
      // On a narrow timeline the time moves under the title, so the title
      // keeps its width.
      "@max-xs/timeline:col-start-2 @max-xs/timeline:row-start-2 @max-xs/timeline:min-h-0"
    ),
    "time"
  )
}

/** More about the event, under the title. */
function TimelineDescription(props: PartProps<"div">) {
  return renderPart(
    props,
    "timeline-description",
    "col-span-2 col-start-2 min-w-0 wrap-anywhere text-muted-foreground",
    "div"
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
