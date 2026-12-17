import { cva } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Without data attributes to select on, the root gives its own items their
// display, their place in the grid and the divider, under :where() so that a
// plain class on an item wins.
const descriptionListVariants = cva(
  "cn-description-list group/description-list @container/description-list grid w-full min-w-0 gap-x-6",
  {
    variants: {
      orientation: {
        horizontal:
          "grid-cols-[fit-content(40%)_minmax(0,1fr)] [:where(&>[data-slot=description-list-item])]:col-span-full [:where(&>[data-slot=description-list-item])]:grid [:where(&>[data-slot=description-list-item])]:grid-cols-subgrid [:where(&>[data-slot=description-list-item])]:items-baseline",
        vertical:
          "[:where(&>[data-slot=description-list-item])]:flex [:where(&>[data-slot=description-list-item])]:flex-col",
      },
      // Only for a vertical list.
      columns: {
        1: "grid-cols-1",
        2: "[--description-list-columns:2]",
        3: "[--description-list-columns:3]",
      },
      spacing: {
        default: "gap-y-4 [--description-list-row-padding:0.75rem]",
        sm: "gap-y-2 [--description-list-row-padding:0.5rem]",
      },
      // A line above every item, not between them, so a grid of columns has
      // no stray line under a short last row.
      appearance: {
        plain: "",
        divided:
          "gap-y-0 [:where(&>[data-slot=description-list-item])]:border-t [:where(&>[data-slot=description-list-item])]:py-(--description-list-row-padding)",
      },
    },
    compoundVariants: [
      {
        // Up to `columns` columns, each at least 14rem, so a narrow list
        // drops to fewer without a breakpoint.
        columns: [2, 3],
        className:
          "grid-cols-[repeat(auto-fill,minmax(max(min(100%,14rem),calc((100%_-_(var(--description-list-columns)_-_1)_*_1.5rem)_/_var(--description-list-columns))),1fr))]",
      },
    ],
    defaultVariants: {
      orientation: "horizontal",
      spacing: "default",
      appearance: "plain",
    },
  }
)

type DescriptionListProps = React.ComponentProps<"dl"> &
  RenderProp & {
    /** Space between items. */
    spacing?: "default" | "sm"
    /** `divided` puts a line between items, for longer lists. */
    appearance?: "plain" | "divided"
  } & (
    | {
        /**
         * `horizontal` puts each term beside its details, with the terms
         * lined up in one column; on a narrow list they stack. `vertical`
         * puts each term above its details.
         */
        orientation?: "horizontal"
        /** Only for `orientation="vertical"`. */
        columns?: never
      }
    | {
        orientation: "vertical"
        /**
         * The most columns of items to show. Fewer are used when the list
         * is too narrow for each to be at least 14rem wide.
         */
        columns?: 1 | 2 | 3
      }
  )

/**
 * Pairs of labels and values, such as the details of a customer or an order.
 * Renders a `<dl>`. Put a `DescriptionListItem` around each term and its
 * details.
 */
function DescriptionList({
  orientation = "horizontal",
  columns = 1,
  spacing,
  appearance,
  className,
  render,
  ...props
}: DescriptionListProps) {
  return renderElement(
    render,
    <dl
      data-slot="description-list"
      data-spacing={spacing}
      data-appearance={appearance === "divided" ? appearance : undefined}
      className={cn(
        descriptionListVariants({
          orientation,
          columns: orientation === "vertical" ? columns : undefined,
          spacing,
          appearance,
        }),
        className
      )}
      {...props}
    />
  )
}

/** One term and its details. A `<div>`, which HTML allows inside `<dl>`. */
function DescriptionListItem({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="description-list-item"
      className={cn(
        // Only the row gap: a column gap here would replace the list's on the
        // subgrid and widen the term column.
        "min-w-0 gap-y-1",
        // Below 24rem the term column would squeeze the details, so each item
        // stacks instead.
        "@max-sm/description-list:flex @max-sm/description-list:flex-col @max-sm/description-list:items-stretch",
        className
      )}
      {...props}
    />
  )
}

/** The label, such as "Email". */
function DescriptionListTerm({
  className,
  render,
  ...props
}: React.ComponentProps<"dt"> & RenderProp) {
  return renderElement(
    render,
    <dt
      data-slot="description-list-term"
      className={cn("min-w-0 wrap-anywhere text-muted-foreground", className)}
      {...props}
    />
  )
}

function isEmpty(children: React.ReactNode): boolean {
  return (
    children === null ||
    children === undefined ||
    typeof children === "boolean" ||
    children === "" ||
    (Array.isArray(children) && children.every(isEmpty))
  )
}

/**
 * The value, such as an email address. Can hold anything: text, a badge, an
 * avatar with a name, a link. When empty, shows a dash.
 */
function DescriptionListDetails({
  emptyLabel = "Not provided",
  children,
  className,
  render,
  ...props
}: React.ComponentProps<"dd"> &
  RenderProp & {
    /**
     * Read by screen readers when there are no details; a dash is shown
     * instead.
     */
    emptyLabel?: string
  }) {
  const empty = isEmpty(children)

  return renderElement(
    render,
    <dd
      data-slot="description-list-details"
      data-empty={empty || undefined}
      className={cn(
        "cn-description-list-details min-w-0 wrap-anywhere",
        // Not a data-empty: class, which a caller's text colour would lose to.
        empty ? "text-muted-foreground" : "text-foreground",
        className
      )}
      {...props}
    >
      {empty ? (
        <>
          <span aria-hidden="true">—</span>
          <span className="sr-only">{emptyLabel}</span>
        </>
      ) : (
        children
      )}
    </dd>
  )
}

export {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
}
