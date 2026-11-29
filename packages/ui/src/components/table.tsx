import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type TableProps = React.ComponentProps<"table"> & {
  /** Row density. */
  size?: "default" | "sm"
  /** Optional alternating row backgrounds. */
  variant?: "default" | "striped"
}

function Table({
  className,
  size = "default",
  variant = "default",
  ...props
}: TableProps) {
  return (
    <table
      data-slot="table"
      data-size={size}
      data-variant={variant}
      {...props}
      className={cn(
        "group/table w-full caption-bottom border-collapse text-start text-sm/relaxed",
        className
      )}
    />
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      {...props}
      className={cn(
        "border-b-[length:var(--surface-border-width)] border-border bg-muted text-foreground",
        className
      )}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      {...props}
      className={cn(
        "[&>tr+tr]:border-t-[length:var(--surface-border-width)] [&>tr+tr]:border-border",
        "group-data-[variant=striped]/table:[&>tr:nth-child(even)]:bg-muted/50",
        className
      )}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      {...props}
      className={cn(
        "border-t-[length:var(--surface-border-width)] border-border bg-muted font-medium text-foreground",
        className
      )}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      {...props}
      className={cn("data-[state=selected]:bg-accent", className)}
    />
  )
}

const cellSpacing =
  "px-3 py-3 wrap-anywhere align-middle group-data-[size=sm]/table:py-1"

function TableHead({
  className,
  scope = "col",
  ...props
}: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      scope={scope}
      {...props}
      className={cn(cellSpacing, "text-start font-medium", className)}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      {...props}
      className={cn(cellSpacing, className)}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      {...props}
      className={cn("py-3 text-sm text-muted-foreground", className)}
    />
  )
}

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
}
