"use client"

import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

// Ours: the head, body and cell read the table's `appearance` and `spacing`
// and add their own cn-* name before the caller's className. `plain` and
// `default` are upstream's look and have no rule; so are the parts outside a
// Table.
const tableHeadVariants = cva("", {
  variants: { spacing: { default: "", sm: "cn-table-head-spacing-sm" } },
})

const tableBodyVariants = cva("", {
  variants: {
    appearance: { plain: "", striped: "cn-table-body-appearance-striped" },
  },
})

const tableCellVariants = cva("", {
  variants: { spacing: { default: "", sm: "cn-table-cell-spacing-sm" } },
})

type TableLook = VariantProps<typeof tableBodyVariants> &
  VariantProps<typeof tableCellVariants>

const TableContext = React.createContext<TableLook>({})

function Table({
  className,
  appearance,
  spacing,
  ...props
}: React.ComponentProps<"table"> & TableLook) {
  // Always provided, so a table nested in another does not take its look.
  const look = React.useMemo(
    () => ({ appearance, spacing }),
    [appearance, spacing]
  )
  return (
    <TableContext.Provider value={look}>
      <div data-slot="table-container" className="cn-table-container">
        <table
          data-slot="table"
          data-appearance={appearance === "striped" ? appearance : undefined}
          data-spacing={spacing}
          className={cn("cn-table", className)}
          {...props}
        />
      </div>
    </TableContext.Provider>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("cn-table-header", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  const { appearance } = React.useContext(TableContext)
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "cn-table-body",
        tableBodyVariants({ appearance }),
        className
      )}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("cn-table-footer", className)}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn("cn-table-row has-aria-expanded:bg-muted/50", className)}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  const { spacing } = React.useContext(TableContext)
  return (
    <th
      data-slot="table-head"
      className={cn("cn-table-head", tableHeadVariants({ spacing }), className)}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  const { spacing } = React.useContext(TableContext)
  return (
    <td
      data-slot="table-cell"
      className={cn("cn-table-cell", tableCellVariants({ spacing }), className)}
      {...props}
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
      className={cn("cn-table-caption", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
