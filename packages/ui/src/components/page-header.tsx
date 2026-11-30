import { cloneElement, createElement, isValidElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type RenderProp = {
  /**
   * Element to render instead of the default one, such as `<header />` for
   * `PageHeader` or `<h2 />` for a `PageHeaderTitle` below another heading.
   * Its props win over the part's props, and the class names are merged.
   */
  render?: React.ReactElement<{ className?: string }>
}

type PageHeaderPartProps = React.ComponentProps<"div"> & RenderProp

// The parts stay server components, so this is a plain clone rather than
// Base UI's `useRender` hook, the same as Card.
function renderPart<P extends RenderProp & { className?: string }>(
  { render, className, ...props }: P,
  slot: string,
  baseClassName: string,
  defaultElement: "div" | "h1" | "p" = "div"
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
 * The top of a page: an optional `Breadcrumb`, the title, a description and
 * actions. Renders a `<div>`, since a top-level `<header>` would become the
 * page's banner landmark; pass `render={<header />}` inside `<main>` if you
 * want one.
 */
function PageHeader(props: PageHeaderPartProps) {
  return renderPart(
    props,
    "page-header",
    cn(
      "group/page-header @container/page-header grid auto-rows-min items-start gap-x-4 gap-y-1 text-sm",
      "has-data-[slot=page-header-actions]:grid-cols-[minmax(0,1fr)_auto]",
      "*:data-[slot=breadcrumb]:col-span-full *:data-[slot=breadcrumb]:mb-2"
    )
  )
}

function PageHeaderTitle(props: PageHeaderPartProps) {
  return renderPart(
    props,
    "page-header-title",
    // col-start-1 keeps title and description stacked when the actions
    // move below them on a narrow page.
    "col-start-1 font-heading text-2xl/tight font-semibold text-balance break-words text-foreground",
    "h1"
  )
}

function PageHeaderDescription(props: PageHeaderPartProps) {
  return renderPart(
    props,
    "page-header-description",
    "col-start-1 max-w-prose break-words text-muted-foreground",
    "p"
  )
}

function PageHeaderActions(props: PageHeaderPartProps) {
  return renderPart(
    props,
    "page-header-actions",
    cn(
      // Spans the title and description rows, starting below a breadcrumb.
      "col-start-2 row-span-2 row-start-1 flex flex-wrap items-center justify-end gap-2 self-start group-has-[>[data-slot=breadcrumb]]/page-header:row-start-2",
      "@max-md/page-header:col-start-1 @max-md/page-header:row-span-1 @max-md/page-header:row-start-auto @max-md/page-header:mt-3 @max-md/page-header:justify-start @max-md/page-header:group-has-[>[data-slot=breadcrumb]]/page-header:row-start-auto"
    )
  )
}

export { PageHeader, PageHeaderActions, PageHeaderDescription, PageHeaderTitle }
