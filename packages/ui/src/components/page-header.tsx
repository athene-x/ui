import { cn } from "cn"
import type * as React from "react"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

/**
 * The top of a page: an optional `Breadcrumb`, the title, a description and
 * actions. Renders a `<div>`, since a top-level `<header>` would become the
 * page's banner landmark; pass `render={<header />}` inside `<main>` if you
 * want one.
 */
function PageHeader({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="page-header"
      className={cn(
        "group/page-header @container/page-header grid auto-rows-min items-start gap-x-4 gap-y-1 text-sm",
        "[:where(&:has([data-slot=page-header-actions]))]:grid-cols-[minmax(0,1fr)_auto]",
        "[:where(&>[data-slot=breadcrumb])]:col-span-full [:where(&>[data-slot=breadcrumb])]:mb-2",
        // The actions start below the breadcrumb.
        // Every header sets its own row, so a nested one inherits none.
        "[--page-header-actions-row:1] has-[>[data-slot=breadcrumb]]:[--page-header-actions-row:2]",
        className
      )}
      {...props}
    />
  )
}

// col-start-1 keeps the title and description stacked when the actions move
// below them on a narrow page.
function PageHeaderTitle({
  children,
  className,
  render,
  ...props
}: React.ComponentProps<"h1"> & RenderProp) {
  return renderElement(
    render,
    <h1
      data-slot="page-header-title"
      className={cn(
        "cn-page-header-title cn-font-heading col-start-1 text-2xl/tight text-balance break-words text-foreground",
        className
      )}
      {...props}
    >
      {children}
    </h1>
  )
}

function PageHeaderDescription({
  className,
  render,
  ...props
}: React.ComponentProps<"p"> & RenderProp) {
  return renderElement(
    render,
    <p
      data-slot="page-header-description"
      className={cn(
        "cn-page-header-description col-start-1 max-w-prose break-words",
        className
      )}
      {...props}
    />
  )
}

// Beside the title and description; below them on a narrow page.
function PageHeaderActions({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  return renderElement(
    render,
    <div
      data-slot="page-header-actions"
      className={cn(
        "col-start-2 row-span-2 row-start-(--page-header-actions-row) flex flex-wrap items-center justify-end gap-2 self-start",
        "@max-md/page-header:col-start-1 @max-md/page-header:row-span-1 @max-md/page-header:row-start-auto @max-md/page-header:mt-3 @max-md/page-header:justify-start",
        className
      )}
      {...props}
    />
  )
}

export { PageHeader, PageHeaderActions, PageHeaderDescription, PageHeaderTitle }
