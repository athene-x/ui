import {
  IconChevronLeft,
  IconChevronRight,
  IconDots,
} from "@tabler/icons-react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

function Pagination({
  className,
  navigationLabel = "Pagination",
  ...props
}: React.ComponentProps<"nav"> & {
  /** Name of the navigation region. Use a distinct name if there are several on the page. */
  navigationLabel?: string
}) {
  return (
    <nav
      aria-label={navigationLabel}
      data-slot="pagination"
      {...props}
      className={cn(
        "flex min-w-0 flex-wrap items-center justify-center gap-3",
        className
      )}
    />
  )
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      {...props}
      className={cn(
        "flex min-w-0 list-none flex-wrap items-center justify-center gap-1",
        className
      )}
    />
  )
}

function PaginationItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="pagination-item"
      {...props}
      className={cn("min-w-0", className)}
    />
  )
}

type PaginationLinkProps = React.ComponentProps<typeof Button> & {
  /** Use a link for URL-based navigation. Omit href for an in-place page change. */
  href?: string
  target?: React.HTMLAttributeAnchorTarget
  rel?: string
  /** Marks the current page with aria-current. */
  isActive?: boolean
}

function PaginationLink({
  className,
  href,
  target,
  rel,
  isActive = false,
  disabled,
  size = "icon",
  variant = isActive ? "outline" : "ghost",
  render,
  "aria-label": ariaLabel,
  ...props
}: PaginationLinkProps) {
  const defaultLink =
    href != null && !disabled ? (
      <a href={href} target={target} rel={rel} aria-label={ariaLabel} />
    ) : undefined
  return (
    <Button
      aria-label={ariaLabel}
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={isActive || undefined}
      size={size}
      variant={variant}
      disabled={disabled}
      render={render ?? defaultLink}
      {...props}
      className={cn("tabular-nums data-active:font-semibold", className)}
    />
  )
}

type DirectionalPageLinkProps = Omit<
  PaginationLinkProps,
  "startIcon" | "endIcon" | "children"
> & {
  /** Show the text next to the direction icon. */
  showLabel?: boolean
  /** @deprecated Use the corresponding previousLabel or nextLabel instead. */
  text?: string
}

function PaginationPrevious({
  text,
  previousLabel = text ?? "Previous",
  showLabel = true,
  size = showLabel ? "default" : "icon",
  ...props
}: DirectionalPageLinkProps & {
  /** Text and accessible name of the previous-page control. */
  previousLabel?: string
}) {
  return (
    <PaginationLink
      aria-label={previousLabel}
      data-slot="pagination-previous"
      size={size}
      startIcon={
        <IconChevronLeft className="rtl:rotate-180" aria-hidden="true" />
      }
      {...props}
    >
      {showLabel ? previousLabel : null}
    </PaginationLink>
  )
}

function PaginationNext({
  text,
  nextLabel = text ?? "Next",
  showLabel = true,
  size = showLabel ? "default" : "icon",
  ...props
}: DirectionalPageLinkProps & {
  /** Text and accessible name of the next-page control. */
  nextLabel?: string
}) {
  return (
    <PaginationLink
      aria-label={nextLabel}
      data-slot="pagination-next"
      size={size}
      endIcon={
        <IconChevronRight className="rtl:rotate-180" aria-hidden="true" />
      }
      {...props}
    >
      {showLabel ? nextLabel : null}
    </PaginationLink>
  )
}

function PaginationEllipsis({
  className,
  moreLabel = "More pages",
  ...props
}: React.ComponentProps<"span"> & {
  /** Accessible text for the omitted page range. */
  moreLabel?: string
}) {
  return (
    <span
      data-slot="pagination-ellipsis"
      {...props}
      className={cn(
        "inline-grid size-8 place-items-center text-muted-foreground",
        className
      )}
    >
      <IconDots aria-hidden="true" className="size-4" />
      <span className="sr-only">{moreLabel}</span>
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
