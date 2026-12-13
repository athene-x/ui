import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "cn"
import * as React from "react"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { renderPart, type RenderProp } from "@athene-x/ui/lib/render"

function Breadcrumb({
  className,
  ...props
}: React.ComponentProps<"nav"> & RenderProp) {
  // The classes are a `className` in the props, not the base class of
  // `renderPart`: the registry build only resolves cn-* names there.
  return renderPart(
    {
      "aria-label": "breadcrumb",
      ...props,
      className: cn("cn-breadcrumb", className),
    },
    "breadcrumb",
    "",
    "nav"
  )
}

function BreadcrumbList({
  className,
  ...props
}: React.ComponentProps<"ol"> & RenderProp) {
  return renderPart(
    {
      ...props,
      className: cn(
        "cn-breadcrumb-list flex flex-wrap items-center wrap-break-word",
        className
      ),
    },
    "breadcrumb-list",
    "",
    "ol"
  )
}

function BreadcrumbItem({
  className,
  ...props
}: React.ComponentProps<"li"> & RenderProp) {
  return renderPart(
    {
      ...props,
      className: cn("cn-breadcrumb-item inline-flex items-center", className),
    },
    "breadcrumb-item",
    "",
    "li"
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
  ...props
}: React.ComponentProps<"span"> & RenderProp) {
  return renderPart(
    {
      role: "link",
      "aria-disabled": "true",
      "aria-current": "page",
      ...props,
      className: cn("cn-breadcrumb-page", className),
    },
    "breadcrumb-page",
    "",
    "span"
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
  moreLabel = "More",
  ...props
}: React.ComponentProps<"span"> &
  RenderProp & {
    /** Read by screen readers in place of the dots. */
    moreLabel?: string
  }) {
  // The default span is decoration, as upstream's. A `render` element is
  // usually a control, which must stay in the accessibility tree.
  const hidden = props.render
    ? undefined
    : ({ role: "presentation", "aria-hidden": "true" } as const)
  return renderPart(
    {
      ...hidden,
      ...props,
      className: cn(
        "cn-breadcrumb-ellipsis flex items-center justify-center",
        className
      ),
      children: (
        <>
          <IconPlaceholder
            lucide="MoreHorizontalIcon"
            tabler="IconDots"
            hugeicons="MoreHorizontalCircle01Icon"
            phosphor="DotsThreeIcon"
            remixicon="RiMoreLine"
          />
          <span className="sr-only">{moreLabel}</span>
        </>
      ),
    },
    "breadcrumb-ellipsis",
    "",
    "span"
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
