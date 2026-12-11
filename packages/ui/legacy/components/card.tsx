import type * as React from "react"

import { renderPart, type RenderProp } from "@athene-x/ui/lib/render"
import { cn } from "@athene-x/ui/lib/utils"

type CardPartProps = React.ComponentProps<"div"> & RenderProp

type CardProps = CardPartProps & {
  size?: "default" | "sm"
  /**
   * `destructive` marks irreversible settings (a danger zone). `muted` is a
   * flat panel for grouping inside another card or on a busy page.
   */
  variant?: "default" | "destructive" | "muted"
}

function Card({ size = "default", variant = "default", ...props }: CardProps) {
  return renderPart(
    { ...props, "data-size": size, "data-variant": variant },
    "card",
    cn(
      "group/card relative flex flex-col gap-(--card-spacing) rounded-lg border-(length:--surface-border-width) border-border bg-card py-(--card-spacing) text-sm text-card-foreground shadow-(--surface-shadow) [--card-spacing:--spacing(6)] data-[size=sm]:[--card-spacing:--spacing(4)]",
      // Edge-to-edge media. Rounding the media (instead of clipping the card
      // with overflow-hidden) keeps focus rings of edge content visible.
      "has-[>img:first-child]:pt-0 has-[>img:last-child]:pb-0 *:[img:first-child]:rounded-t-[max(0px,calc(var(--radius)-var(--surface-border-width)))] *:[img:last-child]:rounded-b-[max(0px,calc(var(--radius)-var(--surface-border-width)))]",
      // Clickable card: a CardLink stretches over the card. Other controls
      // are lifted above that overlay so they stay clickable.
      "transition-[box-shadow,border-color,translate] has-data-[slot=card-link]:hover:border-foreground/25 has-data-[slot=card-link]:hover:shadow-(--surface-shadow-hover) has-[[data-slot=card-link]:focus-visible]:border-ring has-[[data-slot=card-link]:focus-visible]:ring-2 has-[[data-slot=card-link]:focus-visible]:ring-ring/30 [&_:is(button,input,select,textarea,[tabindex],a:not([data-slot=card-link]))]:relative [&_:is(button,input,select,textarea,[tabindex],a:not([data-slot=card-link]))]:z-1",
      "data-[variant=destructive]:border-destructive/40 dark:data-[variant=destructive]:border-destructive/50",
      "data-[variant=muted]:border-transparent data-[variant=muted]:bg-muted/60 data-[variant=muted]:shadow-none"
    )
  )
}

function CardHeader(props: CardPartProps) {
  return renderPart(
    props,
    "card-header",
    "group/card-header @container/card-header grid auto-rows-min items-start gap-x-4 gap-y-1.5 px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[minmax(0,1fr)_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)"
  )
}

function CardTitle(props: CardPartProps) {
  return renderPart(
    props,
    "card-title",
    // col-start-1 keeps title and description stacked when the action
    // moves below them on a narrow card.
    "col-start-1 font-heading text-base leading-snug font-semibold break-words group-data-[variant=destructive]/card:text-destructive"
  )
}

function CardDescription(props: CardPartProps) {
  return renderPart(
    props,
    "card-description",
    "col-start-1 break-words text-muted-foreground"
  )
}

function CardAction(props: CardPartProps) {
  return renderPart(
    props,
    "card-action",
    "col-start-2 row-span-2 row-start-1 self-start justify-self-end @max-3xs/card-header:col-start-1 @max-3xs/card-header:row-span-1 @max-3xs/card-header:row-start-3 @max-3xs/card-header:justify-self-start"
  )
}

type CardLinkProps = React.ComponentProps<"a"> & RenderProp

/**
 * Makes the whole card clickable. Put it inside `CardTitle` so the link is
 * named by the title alone; buttons elsewhere in the card keep working.
 */
function CardLink(props: CardLinkProps) {
  return renderPart(
    props,
    "card-link",
    "outline-none after:absolute after:inset-0 after:rounded-[inherit] hover:underline hover:underline-offset-4",
    "a"
  )
}

function CardContent(props: CardPartProps) {
  return renderPart(props, "card-content", "px-(--card-spacing)")
}

function CardFooter(props: CardPartProps) {
  return renderPart(
    props,
    "card-footer",
    "flex flex-wrap items-center gap-2 px-(--card-spacing) [.border-t]:pt-(--card-spacing)"
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
  CardLink,
}
