import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

function Pagination({
  className,
  navigationLabel = "pagination",
  ...props
}: React.ComponentProps<"nav"> & {
  /** Name of the navigation region; an `aria-label` you pass wins. */
  navigationLabel?: string
}) {
  return (
    <nav
      role="navigation"
      aria-label={navigationLabel}
      data-slot="pagination"
      className={cn(
        "cn-pagination mx-auto flex w-full justify-center",
        className
      )}
      {...props}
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
      className={cn("cn-pagination-content flex items-center", className)}
      {...props}
    />
  )
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationLinkProps = {
  isActive?: boolean
} & Pick<
  React.ComponentProps<typeof Button>,
  | "size"
  // Ours: the rest of what `Button` takes and a link can use.
  | "variant"
  | "disabled"
  | "focusableWhenDisabled"
  | "startIcon"
  | "endIcon"
  | "loading"
  | "loadingLabel"
> &
  React.ComponentProps<"a">

function PaginationLink({
  className,
  isActive,
  size = "icon",
  variant = isActive ? "outline" : "ghost",
  disabled,
  focusableWhenDisabled,
  startIcon,
  endIcon,
  loading,
  loadingLabel,
  href,
  onClick,
  children,
  ...props
}: PaginationLinkProps) {
  return (
    <Button
      variant={variant}
      size={size}
      // `disabled:` styles do not match an `<a>`.
      className={cn(
        "cn-pagination-link",
        disabled && "pointer-events-none opacity-50",
        className
      )}
      nativeButton={false}
      disabled={disabled}
      focusableWhenDisabled={focusableWhenDisabled}
      startIcon={startIcon}
      endIcon={endIcon}
      loading={loading}
      loadingLabel={loadingLabel}
      // On Button, so that it is not called while disabled or loading.
      onClick={onClick as React.ComponentProps<typeof Button>["onClick"]}
      render={
        <a
          aria-current={isActive ? "page" : undefined}
          data-slot="pagination-link"
          data-active={isActive}
          {...props}
          // Without `href` Button treats it as a disabled button, not a link.
          href={disabled ? undefined : href}
        />
      }
    >
      {children}
    </Button>
  )
}

function PaginationPrevious({
  className,
  text = "Previous",
  previousLabel = "Go to previous page",
  showLabel = true,
  ...props
}: React.ComponentProps<typeof PaginationLink> & {
  text?: string
  /** The link's accessible name; an `aria-label` you pass wins. */
  previousLabel?: string
  /** `false` leaves only the icon, in a square button. */
  showLabel?: boolean
}) {
  return (
    <PaginationLink
      aria-label={previousLabel}
      size={showLabel ? "default" : "icon"}
      // `px-0!`: upstream's important padding would push the icon off centre.
      className={cn("cn-pagination-previous", !showLabel && "px-0!", className)}
      {...props}
    >
      <IconPlaceholder
        lucide="ChevronLeftIcon"
        tabler="IconChevronLeft"
        hugeicons="ArrowLeft01Icon"
        phosphor="CaretLeftIcon"
        remixicon="RiArrowLeftSLine"
        data-icon="inline-start"
        className="cn-rtl-flip"
      />
      {showLabel && (
        <span className="cn-pagination-previous-text hidden sm:block">
          {text}
        </span>
      )}
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  text = "Next",
  nextLabel = "Go to next page",
  showLabel = true,
  ...props
}: React.ComponentProps<typeof PaginationLink> & {
  text?: string
  /** The link's accessible name; an `aria-label` you pass wins. */
  nextLabel?: string
  /** `false` leaves only the icon, in a square button. */
  showLabel?: boolean
}) {
  return (
    <PaginationLink
      aria-label={nextLabel}
      size={showLabel ? "default" : "icon"}
      // `px-0!`: upstream's important padding would push the icon off centre.
      className={cn("cn-pagination-next", !showLabel && "px-0!", className)}
      {...props}
    >
      {showLabel && (
        <span className="cn-pagination-next-text hidden sm:block">{text}</span>
      )}
      <IconPlaceholder
        lucide="ChevronRightIcon"
        tabler="IconChevronRight"
        hugeicons="ArrowRight01Icon"
        phosphor="CaretRightIcon"
        remixicon="RiArrowRightSLine"
        data-icon="inline-end"
        className="cn-rtl-flip"
      />
    </PaginationLink>
  )
}

function PaginationEllipsis({
  className,
  moreLabel = "More pages",
  ...props
}: React.ComponentProps<"span"> & {
  /** Text of the gap. The ellipsis is `aria-hidden`, as upstream's is. */
  moreLabel?: string
}) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "cn-pagination-ellipsis flex items-center justify-center",
        className
      )}
      {...props}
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
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
