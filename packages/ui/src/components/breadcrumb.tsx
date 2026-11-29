import { IconChevronRight, IconDots } from "@tabler/icons-react"
import { cloneElement, createElement, isValidElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type RenderProp = {
  /**
   * Element to render instead of the default one, such as Next's `<Link />`
   * for `BreadcrumbLink`. Its props win over the part's props, and the class
   * names are merged.
   */
  render?: React.ReactElement<{ className?: string }>
}

// Breadcrumbs stay server components, so this clones `render` instead of
// using Base UI's `useRender` hook.
function renderPart<P extends RenderProp & { className?: string }>(
  { render, className, ...props }: P,
  slot: string,
  baseClassName: string,
  defaultElement: keyof React.JSX.IntrinsicElements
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

/**
 * Shows where the current page sits in the app's hierarchy. Names the
 * landmark "Breadcrumb" by default; pass `aria-label` to translate it.
 */
function Breadcrumb({
  "aria-label": ariaLabel = "Breadcrumb",
  ...props
}: React.ComponentProps<"nav"> & RenderProp) {
  return renderPart(
    { ...props, "aria-label": ariaLabel },
    "breadcrumb",
    "min-w-0",
    "nav"
  )
}

function BreadcrumbList(props: React.ComponentProps<"ol"> & RenderProp) {
  return renderPart(
    props,
    "breadcrumb-list",
    "flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm wrap-anywhere text-muted-foreground",
    "ol"
  )
}

function BreadcrumbItem(props: React.ComponentProps<"li"> & RenderProp) {
  return renderPart(
    props,
    "breadcrumb-item",
    "inline-flex min-w-0 items-center gap-1.5",
    "li"
  )
}

function BreadcrumbLink(props: React.ComponentProps<"a"> & RenderProp) {
  return renderPart(
    props,
    "breadcrumb-link",
    "inline-flex min-w-0 items-center gap-1.5 rounded-sm underline-offset-4 transition-colors outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    "a"
  )
}

/** The current page. Not a link, so it isn't a tab stop. */
function BreadcrumbPage(props: React.ComponentProps<"span"> & RenderProp) {
  return renderPart(
    { ...props, "aria-current": "page" as const },
    "breadcrumb-page",
    "inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    "span"
  )
}

/** Hidden from screen readers. Defaults to a chevron that flips in RTL. */
function BreadcrumbSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn(
        "inline-flex items-center rtl:[&>svg]:-scale-x-100 [&>svg:not([class*='size-'])]:size-3.5",
        className
      )}
      {...props}
    >
      {children ?? <IconChevronRight />}
    </li>
  )
}

type BreadcrumbEllipsisProps = Omit<React.ComponentProps<"span">, "children"> &
  RenderProp & {
    /** Read by screen readers in place of the dots. */
    moreLabel?: string
  }

/**
 * Stands in for collapsed items. Render it as a button (for example, a menu
 * trigger) so people can still reach the hidden pages.
 */
function BreadcrumbEllipsis({
  moreLabel = "More pages",
  ...props
}: BreadcrumbEllipsisProps) {
  return renderPart(
    {
      ...props,
      children: (
        <>
          <IconDots aria-hidden="true" />
          <span className="sr-only">{moreLabel}</span>
        </>
      ),
    },
    "breadcrumb-ellipsis",
    "inline-flex size-6 shrink-0 items-center justify-center rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none [&:is(a,button)]:hover:bg-muted [&:is(a,button)]:hover:text-foreground [&>svg]:size-4",
    "span"
  )
}

export {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
}
