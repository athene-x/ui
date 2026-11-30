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
  defaultElement: "dl" | "div" | "dt" | "dd"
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

type ListBaseProps = Omit<React.ComponentProps<"dl">, "className"> &
  RenderProp & {
    className?: string
    /** Space between items. */
    size?: "sm" | "default"
    /** `divided` puts a line between items, for longer lists. */
    variant?: "default" | "divided"
  }

type DescriptionListProps = ListBaseProps &
  (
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

const sizeClasses = {
  default: "gap-y-4 [--description-list-row-padding:0.75rem]",
  sm: "gap-y-2 [--description-list-row-padding:0.5rem]",
}

/**
 * Pairs of labels and values, such as the details of a customer or an order.
 * Renders a `<dl>`. Put a `DescriptionListItem` around each term and its
 * details.
 */
function DescriptionList({
  orientation = "horizontal",
  size = "default",
  variant = "default",
  columns = 1,
  ...props
}: DescriptionListProps) {
  return renderPart(
    {
      "data-orientation": orientation,
      "data-size": size,
      "data-variant": variant,
      ...props,
    },
    "description-list",
    cn(
      "group/description-list @container/description-list grid w-full min-w-0 gap-x-6 text-sm",
      sizeClasses[size],
      variant === "divided" && "gap-y-0",
      orientation === "horizontal"
        ? "grid-cols-[fit-content(40%)_minmax(0,1fr)]"
        : columns === 1
          ? "grid-cols-1"
          : // Up to `columns` columns, each at least 14rem, so a narrow list
            // drops to fewer without a breakpoint.
            "grid-cols-[repeat(auto-fill,minmax(max(min(100%,14rem),calc((100%_-_(var(--description-list-columns)_-_1)_*_1.5rem)_/_var(--description-list-columns))),1fr))]",
      orientation === "vertical" &&
        columns > 1 &&
        (columns === 2
          ? "[--description-list-columns:2]"
          : "[--description-list-columns:3]")
    ),
    "dl"
  )
}

type PartProps<E extends keyof React.JSX.IntrinsicElements> = Omit<
  React.ComponentProps<E>,
  "className"
> &
  RenderProp & { className?: string }

/** One term and its details. A `<div>`, which HTML allows inside `<dl>`. */
function DescriptionListItem(props: PartProps<"div">) {
  return renderPart(
    props,
    "description-list-item",
    cn(
      // Only the row gap: a column gap here would replace the list's on the
      // subgrid and widen the term column.
      "flex min-w-0 flex-col gap-y-1",
      "group-data-[orientation=horizontal]/description-list:col-span-full group-data-[orientation=horizontal]/description-list:grid group-data-[orientation=horizontal]/description-list:grid-cols-subgrid group-data-[orientation=horizontal]/description-list:items-baseline",
      // Below 24rem the term column would squeeze the details, so each item
      // stacks instead.
      "@max-sm/description-list:flex! @max-sm/description-list:items-stretch!",
      // A line above every item, not between them, so a grid of columns has
      // no stray line under a short last row.
      "group-data-[variant=divided]/description-list:border-t group-data-[variant=divided]/description-list:py-(--description-list-row-padding)"
    ),
    "div"
  )
}

/** The label, such as "Email". */
function DescriptionListTerm(props: PartProps<"dt">) {
  return renderPart(
    props,
    "description-list-term",
    "min-w-0 text-muted-foreground wrap-anywhere",
    "dt"
  )
}

type DescriptionListDetailsProps = PartProps<"dd"> & {
  /**
   * Read by screen readers when there are no details; a dash is shown
   * instead.
   */
  emptyLabel?: string
}

function isEmpty(children: React.ReactNode) {
  return (
    children === null ||
    children === undefined ||
    children === false ||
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
  ...props
}: DescriptionListDetailsProps) {
  const empty = isEmpty(children)

  return renderPart(
    {
      "data-empty": empty || undefined,
      ...props,
      children: empty ? (
        <>
          <span aria-hidden>—</span>
          <span className="sr-only">{emptyLabel}</span>
        </>
      ) : (
        children
      ),
    },
    "description-list-details",
    "min-w-0 font-(weight:--control-font-weight) wrap-anywhere text-foreground data-empty:text-muted-foreground",
    "dd"
  )
}

export {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
}
