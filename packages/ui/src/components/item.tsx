import type * as React from "react"

import { Separator } from "@athene-x/ui/components/separator"
import { renderPart, type RenderProp } from "@athene-x/ui/lib/render"
import { cn } from "@athene-x/ui/lib/utils"

type ItemPartProps = React.ComponentProps<"div"> & RenderProp

/** A list of items. Render each Item as an li inside this group. */
function ItemGroup(props: React.ComponentProps<"ul"> & RenderProp) {
  return renderPart(
    props,
    "item-group",
    "flex min-w-0 list-none flex-col gap-2",
    "ul"
  )
}

/** A line between items. Renders an `<li>`, since it sits in an `ItemGroup`. */
function ItemSeparator({
  className,
  decorative = true,
  render = <li />,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="item-separator"
      decorative={decorative}
      render={render}
      {...props}
      className={cn("my-1", className)}
    />
  )
}

const variants = {
  default: "border-transparent",
  outline: "border-border shadow-(--surface-shadow)",
  muted: "border-transparent bg-muted",
}

const sizes = {
  default: "gap-4 p-6",
  sm: "gap-3 p-4",
  xs: "gap-2 p-3",
}

/** Render a link for a single destination. Use ItemActions for separate interactive controls. */
function Item({
  variant = "default",
  size = "default",
  ...props
}: ItemPartProps & {
  /** Appearance of the item surface. */
  variant?: keyof typeof variants
  /** Spacing inside the surface. */
  size?: keyof typeof sizes
}) {
  return renderPart(
    { ...props, "data-variant": variant, "data-size": size },
    "item",
    cn(
      "group/item flex min-w-0 flex-wrap items-center rounded-lg border-(length:--surface-border-width) text-sm/relaxed wrap-anywhere outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
      "disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors [&:is(a,button):hover]:border-border [&:is(a,button):hover]:bg-muted/70",
      variants[variant],
      sizes[size]
    )
  )
}

const mediaVariants = {
  default: "",
  icon: "grid size-9 place-items-center rounded-md bg-accent text-accent-foreground [&_svg]:size-4",
  image:
    "size-12 overflow-hidden rounded-md group-data-[size=xs]/item:size-8 [&_img]:size-full [&_img]:object-cover",
}

function ItemMedia({
  variant = "default",
  ...props
}: ItemPartProps & {
  /** Use icon for a framed symbol or image for a cropped thumbnail. */
  variant?: keyof typeof mediaVariants
}) {
  return renderPart(
    { ...props, "data-variant": variant },
    "item-media",
    cn("shrink-0 self-start", mediaVariants[variant])
  )
}

function ItemContent(props: ItemPartProps) {
  return renderPart(
    props,
    "item-content",
    "flex min-w-0 flex-[1_1_10rem] flex-col gap-1"
  )
}

function ItemTitle(props: ItemPartProps) {
  return renderPart(
    props,
    "item-title",
    "font-heading text-base/snug font-semibold wrap-anywhere"
  )
}

function ItemDescription(props: React.ComponentProps<"p"> & RenderProp) {
  return renderPart(
    props,
    "item-description",
    "max-w-prose text-sm/relaxed wrap-anywhere text-[color:color-mix(in_oklab,var(--muted-foreground)_90%,var(--foreground))] [&_a]:underline [&_a]:underline-offset-4",
    "p"
  )
}

function ItemActions(props: ItemPartProps) {
  return renderPart(
    props,
    "item-actions",
    "ms-auto flex max-w-full flex-wrap items-center justify-end gap-2"
  )
}

function ItemHeader(props: ItemPartProps) {
  return renderPart(
    props,
    "item-header",
    "flex min-w-0 basis-full flex-wrap items-center justify-between gap-2"
  )
}

function ItemFooter(props: ItemPartProps) {
  return renderPart(
    props,
    "item-footer",
    "flex min-w-0 basis-full flex-wrap items-center justify-between gap-2"
  )
}

export {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
}
