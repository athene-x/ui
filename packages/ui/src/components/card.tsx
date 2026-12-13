import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Ours: `default` is upstream's look and has no rule.
const cardVariants = cva("", {
  variants: {
    variant: {
      default: "",
      destructive: "cn-card-variant-destructive",
      muted: "cn-card-variant-muted",
    },
  },
})

// Ours: these act only in a card that holds a CardLink. The card is what the
// link's ::after covers and what shows its focus (outside, as the card clips
// what is inside), and the other controls are lifted above the cover. Under
// :where() they add no specificity, so a class of the caller's wins.
const clickableCard =
  "[:where(&:has([data-slot=card-link]))]:relative [:where(&:has([data-slot=card-link]:focus-visible))]:outline-2 [:where(&:has([data-slot=card-link]:focus-visible))]:outline-ring [:where(&:has([data-slot=card-link])_:is(button,input,select,textarea,label,summary,[tabindex],a:not([data-slot=card-link])))]:relative [:where(&:has([data-slot=card-link])_:is(button,input,select,textarea,label,summary,[tabindex],a:not([data-slot=card-link])))]:z-1"

// Ours: every part takes `render`, through renderElement (no hook, as this file
// has no "use client"). Without our props each part is upstream's element.
function Card({
  className,
  size = "default",
  variant,
  render,
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm" } & RenderProp &
  VariantProps<typeof cardVariants>) {
  return renderElement(
    render,
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        "cn-card group/card flex flex-col",
        cardVariants({ variant }),
        clickableCard,
        className
      )}
      {...props}
    />
  )
}

function CardHeader({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="card-header"
      className={cn(
        "cn-card-header group/card-header @container/card-header grid auto-rows-min items-start has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto]",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="card-title"
      className={cn("cn-card-title cn-font-heading", className)}
      {...props}
    />
  )
}

function CardDescription({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="card-description"
      className={cn("cn-card-description", className)}
      {...props}
    />
  )
}

function CardAction({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="card-action"
      className={cn(
        "cn-card-action col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

// Ours. Put it inside CardTitle, so that the title alone names the link; its
// ::after covers the whole card.
function CardLink({
  className,
  render,
  ...props
}: React.ComponentProps<"a"> & RenderProp) {
  return renderElement(
    render,
    // oxlint-disable-next-line jsx-a11y/anchor-has-content -- the children are in the spread props
    <a
      data-slot="card-link"
      // The card shows the focus. Outside a card the browser's outline stays.
      className={cn(
        "cn-card-link after:absolute after:inset-0 [:where([data-slot=card]_&)]:outline-none",
        className
      )}
      {...props}
    />
  )
}

function CardContent({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="card-content"
      className={cn("cn-card-content", className)}
      {...props}
    />
  )
}

function CardFooter({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="card-footer"
      className={cn("cn-card-footer flex items-center", className)}
      {...props}
    />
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
