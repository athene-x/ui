"use client"

import {
  flexRender,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  type Cell,
  type Header,
  type ReactTable,
  type Row,
  type RowData,
  type TableFeatures,
} from "@tanstack/react-table"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@athene-x/ui/components/empty"
import {
  NativeSelect,
  NativeSelectOption,
} from "@athene-x/ui/components/native-select"
import {
  Pagination,
  PaginationNext,
  PaginationPrevious,
} from "@athene-x/ui/components/pagination"
import { Skeleton } from "@athene-x/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@athene-x/ui/components/table"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { warnOnce } from "@athene-x/ui/lib/warn"

/** Per-column presentation read from `columnDef.meta`. */
type DataTableColumnMeta = {
  headerClassName?: string
  cellClassName?: string
  /**
   * Keeps the column in view while the table scrolls sideways. A start
   * column scrolls with the rest below a 42rem wide table, so it cannot
   * crowd out the other columns.
   */
  pinned?: "start" | "end"
}

/** Sorting, pagination and selection, typed with the DataTable column meta. */
const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  columnMeta: {} as DataTableColumnMeta,
})

type DataTableFeatures = typeof dataTableFeatures

// Every feature's methods are typed as present, so the wrapper checks for
// them at runtime and works with any feature set the caller registered.
type AnyTable<TData extends RowData> = ReactTable<TableFeatures, TData>
type AnyRow<TData extends RowData> = Row<TableFeatures, TData>
type AnyHeader<TData extends RowData> = Header<TableFeatures, TData, unknown>
type AnyCell<TData extends RowData> = Cell<TableFeatures, TData, unknown>

type DataTableProps<TFeatures extends TableFeatures, TData extends RowData> = {
  table: ReactTable<TFeatures, TData>
  /** Accessible name of the table. */
  label: string
  className?: string
  /** Classes for the table element, for example to let long text wrap. */
  tableClassName?: string
  /** Room around the cells, as Table's `spacing`. */
  spacing?: "default" | "sm"
  /** Shows skeleton rows in place of data. */
  isLoading?: boolean
  loadingLabel?: string
  /** Controls rendered above the table, such as search and filters. */
  toolbar?: React.ReactNode
  /** Shown when the table has no rows. Defaults to an Empty with `emptyLabel`. */
  empty?: React.ReactNode
  emptyLabel?: string
  emptyDescription?: string
  /** Rendered below the table. Defaults to DataTablePagination; pass `null` for none. */
  pagination?: React.ReactNode
}

// A pinned cell is opaque in the colour of its row, so the cells scrolled
// under it do not show through: the frame's background, and the row's hover
// and selected colours (upstream's table row) mixed onto it. The colour is a
// custom property behind one background class, so a background class of
// yours replaces it in every state. The start column is released below
// 42rem, and stays positioned there, so a sort button covers only its own
// header.
const pinnedVariants = cva("", {
  variants: {
    pinned: {
      start:
        "sticky start-0 z-10 after:absolute after:inset-y-0 after:end-0 after:w-px after:bg-border @max-2xl/data-table:relative @max-2xl/data-table:after:hidden",
      end: "sticky end-0 z-10 before:absolute before:inset-y-0 before:start-0 before:w-px before:bg-border",
      none: "",
    },
  },
  compoundVariants: [
    {
      pinned: ["start", "end"],
      className:
        "bg-(color:--data-table-pinned) [--data-table-pinned:var(--background)] group-hover/row:[--data-table-pinned:color-mix(in_oklab,var(--muted)_50%,var(--background))] group-data-[state=selected]/row:[--data-table-pinned:var(--muted)]",
    },
  ],
  defaultVariants: { pinned: "none" },
})

function metaOf(meta: unknown): DataTableColumnMeta {
  return (meta ?? {}) as DataTableColumnMeta
}

// `table.state` is the reactive selection; the atom covers a table whose
// selector left pagination out.
function paginationOf<TData extends RowData>(table: AnyTable<TData>) {
  return table.state.pagination ?? table.atoms.pagination?.get()
}

function ariaSort(canSort: boolean, sorted: false | "asc" | "desc") {
  if (!canSort) return undefined
  if (sorted === "asc") return "ascending"
  if (sorted === "desc") return "descending"
  return "none"
}

function SortIcon({ sorted }: { sorted: false | "asc" | "desc" }) {
  if (sorted === "asc") {
    return (
      <IconPlaceholder
        lucide="ArrowUpIcon"
        tabler="IconArrowUp"
        hugeicons="ArrowUpIcon"
        phosphor="ArrowUpIcon"
        remixicon="RiArrowUpLine"
        aria-hidden="true"
        className="size-4 shrink-0"
      />
    )
  }
  if (sorted === "desc") {
    return (
      <IconPlaceholder
        lucide="ArrowDownIcon"
        tabler="IconArrowDown"
        hugeicons="ArrowDownIcon"
        phosphor="ArrowDownIcon"
        remixicon="RiArrowDownLine"
        aria-hidden="true"
        className="size-4 shrink-0"
      />
    )
  }
  return (
    <IconPlaceholder
      lucide="ChevronsUpDownIcon"
      tabler="IconSelector"
      hugeicons="UnfoldMoreIcon"
      phosphor="CaretUpDownIcon"
      remixicon="RiArrowUpDownLine"
      aria-hidden="true"
      className="size-4 shrink-0 text-muted-foreground"
    />
  )
}

/**
 * A TanStack table drawn with Table: sortable headers, pinned columns,
 * selected rows, loading and empty states, and pagination below.
 */
function DataTable<TFeatures extends TableFeatures, TData extends RowData>({
  table: tableProp,
  label,
  className,
  tableClassName,
  spacing = "default",
  isLoading = false,
  loadingLabel = "Loading",
  toolbar,
  empty,
  emptyLabel = "No results",
  emptyDescription,
  pagination,
}: DataTableProps<TFeatures, TData>) {
  const table = tableProp as unknown as AnyTable<TData>
  const rows = table.getRowModel().rows
  const columnCount = table.getAllLeafColumns().length
  const skeletonRows = Math.min(paginationOf(table)?.pageSize ?? 5, 5)

  const renderRow = (row: AnyRow<TData>) => {
    const selected = row.getIsSelected?.() ?? false
    return (
      <TableRow
        key={row.id}
        {...(selected ? { "data-state": "selected" } : {})}
        className="group/row"
      >
        {row.getAllCells().map((cell: AnyCell<TData>) => {
          const meta = metaOf(cell.column.columnDef.meta)
          return (
            <TableCell
              key={cell.id}
              className={cn(
                pinnedVariants({ pinned: meta.pinned }),
                meta.cellClassName
              )}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </TableCell>
          )
        })}
      </TableRow>
    )
  }

  return (
    <div
      data-slot="data-table"
      data-loading={isLoading || undefined}
      className={cn(
        "@container/data-table flex min-w-0 flex-col gap-4",
        className
      )}
    >
      {toolbar && (
        <div
          data-slot="data-table-toolbar"
          className="flex flex-wrap items-center gap-3"
        >
          {toolbar}
        </div>
      )}
      <div
        data-slot="data-table-frame"
        className="cn-data-table-frame overflow-hidden border bg-background"
      >
        <Table
          aria-label={label}
          aria-busy={isLoading || undefined}
          spacing={spacing}
          // Columns keep their content width and Table's container scrolls
          // sideways, instead of the table squeezing text into one letter
          // per line.
          className={cn("w-full min-w-max", tableClassName)}
        >
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="group/row">
                {group.headers.map((header: AnyHeader<TData>) => {
                  const meta = metaOf(header.column.columnDef.meta)
                  const canSort = header.column.getCanSort?.() ?? false
                  const sorted = header.column.getIsSorted?.() ?? false
                  const content = header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )
                  return (
                    <TableHead
                      key={header.id}
                      scope="col"
                      colSpan={header.colSpan}
                      aria-sort={ariaSort(canSort, sorted)}
                      // Positioned, so a sort button's click target fills it.
                      className={cn(
                        "relative",
                        pinnedVariants({ pinned: meta.pinned }),
                        meta.headerClassName
                      )}
                    >
                      {canSort ? (
                        // Named by the column text; aria-sort on the header
                        // tells the state. Its ::before covers the header
                        // cell, whatever padding the style and spacing give
                        // it, and draws the focus ring.
                        <button
                          type="button"
                          data-slot="data-table-sort"
                          data-sorted={sorted || undefined}
                          onClick={header.column.getToggleSortingHandler?.()}
                          className="inline-flex items-center gap-1 text-start [letter-spacing:inherit] [text-transform:inherit] outline-none [font:inherit] before:absolute before:inset-0 focus-visible:before:ring-3 focus-visible:before:ring-ring/50 focus-visible:before:ring-inset"
                        >
                          {content}
                          <SortIcon sorted={sorted} />
                        </button>
                      ) : (
                        content
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: skeletonRows }, (_row, index) => (
                <TableRow key={index} aria-hidden={index > 0 || undefined}>
                  {Array.from({ length: columnCount }, (_cell, column) => (
                    <TableCell key={column}>
                      <Skeleton shape="text" className="w-3/4" />
                      {index === 0 && column === 0 && (
                        <span className="sr-only">{loadingLabel}</span>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnCount}>
                  {empty ?? (
                    <Empty>
                      <EmptyHeader>
                        <EmptyTitle>{emptyLabel}</EmptyTitle>
                        {emptyDescription && (
                          <EmptyDescription>
                            {emptyDescription}
                          </EmptyDescription>
                        )}
                      </EmptyHeader>
                    </Empty>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              rows.map(renderRow)
            )}
          </TableBody>
        </Table>
      </div>
      {pagination === undefined ? (
        <DataTablePagination table={tableProp} />
      ) : (
        pagination
      )}
    </div>
  )
}

type DataTablePaginationProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
> = {
  table: ReactTable<TFeatures, TData>
  className?: string
  /** Choices for the rows-per-page select. */
  pageSizes?: number[]
  showTotal?: boolean
  showPageSize?: boolean
  /** Accessible name of the navigation landmark. */
  navigationLabel?: string
  pageSizeLabel?: string
  previousLabel?: string
  nextLabel?: string
  /** Text for the current position; `from` and `to` are 1-based row numbers. */
  formatTotal?: (range: { from: number; to: number; total: number }) => string
  formatPage?: (page: number, pageCount: number) => string
}

/** The rows-per-page select, the position and the previous and next buttons. */
function DataTablePagination<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({
  table: tableProp,
  className,
  pageSizes = [10, 20, 50, 100],
  showTotal = true,
  showPageSize = true,
  navigationLabel = "Pagination",
  pageSizeLabel = "Rows per page",
  previousLabel = "Previous",
  nextLabel = "Next",
  formatTotal = ({ from, to, total }) => `${from}–${to} of ${total}`,
  formatPage = (page, pageCount) => `Page ${page} of ${pageCount}`,
}: DataTablePaginationProps<TFeatures, TData>) {
  const table = tableProp as unknown as AnyTable<TData>
  const state = paginationOf(table)
  if (!state) {
    warnOnce(
      "DataTablePagination: register rowPaginationFeature on the table (dataTableFeatures includes it), otherwise there is no page state to show."
    )
    return null
  }

  // A `pageCount` of -1 is one the caller does not know: the page is not
  // clamped and Next stays available.
  const knownCount = table.getPageCount()
  const pageCount = Math.max(1, knownCount)
  const page =
    knownCount === -1
      ? state.pageIndex + 1
      : Math.min(state.pageIndex + 1, pageCount)
  const total = table.getRowCount()
  // From the clamped page, so the text matches the page shown after rows go
  // away (such as a delete on the last page of server data).
  const from = total === 0 ? 0 : (page - 1) * state.pageSize + 1
  const to = Math.min(total, page * state.pageSize)
  // Keep the current size selectable even when it is not one of the choices.
  const insertAt = pageSizes.findIndex((size) => size > state.pageSize)
  const sizes = pageSizes.includes(state.pageSize)
    ? pageSizes
    : insertAt === -1
      ? [...pageSizes, state.pageSize]
      : [
          ...pageSizes.slice(0, insertAt),
          state.pageSize,
          ...pageSizes.slice(insertAt),
        ]

  return (
    <Pagination
      navigationLabel={navigationLabel}
      data-slot="data-table-pagination"
      className={cn("flex-wrap justify-between gap-3", className)}
    >
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {showPageSize && (
          <label className="flex items-center gap-2">
            {/* Muted words; the select keeps its own colour. */}
            <span className="text-muted-foreground">{pageSizeLabel}</span>
            <NativeSelect
              size="sm"
              className="w-20"
              value={String(state.pageSize)}
              onChange={(event) =>
                table.setPageSize(Number(event.target.value))
              }
            >
              {sizes.map((pageSize) => (
                <NativeSelectOption key={pageSize} value={String(pageSize)}>
                  {pageSize}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
        )}
        <span aria-live="polite" className="text-muted-foreground">
          {showTotal
            ? formatTotal({ from, to, total })
            : formatPage(page, pageCount)}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <PaginationPrevious
          variant="outline"
          size="icon-sm"
          showLabel={false}
          previousLabel={previousLabel}
          // From the clamped page, so the first step back from an index past
          // the end lands on the page before the one shown.
          disabled={page <= 1}
          onClick={() => table.setPageIndex(page - 2)}
        />
        <PaginationNext
          variant="outline"
          size="icon-sm"
          showLabel={false}
          nextLabel={nextLabel}
          disabled={knownCount !== -1 && page >= pageCount}
          onClick={() => table.setPageIndex(page)}
        />
      </div>
    </Pagination>
  )
}

export { DataTable, DataTablePagination, dataTableFeatures }
export type {
  DataTableColumnMeta,
  DataTableFeatures,
  DataTablePaginationProps,
  DataTableProps,
}
