import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "cn"
import * as React from "react"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

function Breadcrumb({
  className,
  render,
  ...props
}: React.ComponentProps<"nav"> & RenderProp) {
  return renderElement(
    render,
    <nav
      data-slot="breadcrumb"
      aria-label="breadcrumb"
      {...props}
      className={cn("cn-breadcrumb", className)}
    />
  )
}

function BreadcrumbList({
  className,
  render,
  ...props
}: React.ComponentProps<"ol"> & RenderProp) {
  return renderElement(
    render,
    <ol
      data-slot="breadcrumb-list"
      {...props}
      className={cn(
        "cn-breadcrumb-list flex flex-wrap items-center wrap-break-word",
        className
      )}
    />
  )
}

function BreadcrumbItem({
  className,
  render,
  ...props
}: React.ComponentProps<"li"> & RenderProp) {
  return renderElement(
    render,
    <li
      data-slot="breadcrumb-item"
      {...props}
      className={cn("cn-breadcrumb-item inline-flex items-center", className)}
    />
  )
}

function BreadcrumbLink({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn("cn-breadcrumb-link", className),
      },
      props
    ),
    render,
    state: {
      slot: "breadcrumb-link",
    },
  })
}

function BreadcrumbPage({
  className,
  render,
  ...props
}: React.ComponentProps<"span"> & RenderProp) {
  return renderElement(
    render,
    <span
      data-slot="breadcrumb-page"
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- upstream: another tag would change its DOM
      role="link"
      aria-disabled="true"
      aria-current="page"
      {...props}
      className={cn("cn-breadcrumb-page", className)}
    />
  )
}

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
      className={cn("cn-breadcrumb-separator", className)}
      {...props}
    >
      {children ?? (
        <IconPlaceholder
          lucide="ChevronRightIcon"
          tabler="IconChevronRight"
          hugeicons="ArrowRight01Icon"
          phosphor="CaretRightIcon"
          remixicon="RiArrowRightSLine"
          className="cn-rtl-flip"
        />
      )}
    </li>
  )
}

function BreadcrumbEllipsis({
  className,
  render,
  moreLabel = "More",
  ...props
}: React.ComponentProps<"span"> &
  RenderProp & {
    /** Read by screen readers in place of the dots. */
    moreLabel?: string
  }) {
  // The default span is decoration, as upstream's. A `render` element is
  // usually a control, which must stay in the accessibility tree.
  const hidden = render
    ? undefined
    : ({ role: "presentation", "aria-hidden": "true" } as const)
  return renderElement(
    render,
    <span
      data-slot="breadcrumb-ellipsis"
      {...hidden}
      {...props}
      className={cn(
        "cn-breadcrumb-ellipsis flex items-center justify-center",
        className
      )}
    >
      <IconPlaceholder
        lucide="MoreHorizontalIcon"
        tabler="IconDots"
        hugeicons="MoreHorizontalCircle01Icon"
        phosphor="DotsThreeIcon"
        remixicon="RiMoreLine"
      />
      <span className="sr-only">{moreLabel}</span>
    </span>
  )
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
}
