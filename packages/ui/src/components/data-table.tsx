"use client"

import { IconArrowDown, IconArrowUp, IconArrowsSort } from "@tabler/icons-react"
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
import { Fragment } from "react"
import type * as React from "react"

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@athene-x/ui/components/context-menu"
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
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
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
import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

/** Per-column presentation read from `columnDef.meta`. */
type DataTableColumnMeta = {
  headerClassName?: string
  cellClassName?: string
  /** Keeps the column visible while the table scrolls sideways. A start column scrolls with the rest below a 42rem wide table, so it cannot crowd out the other columns. */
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
  /** Row density, as on Table. */
  size?: "default" | "sm"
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
  /**
   * Called when a row is clicked, or Enter is pressed on it. Clicks on a
   * control inside the row, such as a checkbox, a button or a link, are left
   * to that control.
   */
  onRowClick?: (row: Row<TFeatures, TData>, event: React.MouseEvent) => void
  /** Items for a context menu opened on a row, as DropdownMenuItem elements. */
  rowContextMenu?: (row: Row<TFeatures, TData>) => React.ReactNode
  rowClassName?: (row: Row<TFeatures, TData>) => string | undefined
  /** Accessible name of each row's context menu. */
  rowMenuLabel?: string
}

const pinnedClassName = {
  start:
    "sticky start-0 z-10 bg-inherit after:absolute after:inset-y-0 after:end-0 after:w-px after:bg-border @max-2xl/data-table:static @max-2xl/data-table:after:hidden",
  end: "sticky end-0 z-10 bg-inherit before:absolute before:inset-y-0 before:start-0 before:w-px before:bg-border",
}

const pinnedCellClassName =
  "bg-background group-data-[variant=striped]/table:group-even/row:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))] group-data-clickable/row:group-hover/row:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))] group-data-[state=selected]/row:bg-accent"

const rowControls =
  "a[href], button, input, select, textarea, label, summary, [role=button], [role=checkbox], [role=switch], [role=radio], [role=link], [role=menuitem], [contenteditable=true]"

/** Whether an event in a row came from a control inside it, such as a checkbox. */
function fromRowControl(event: React.SyntheticEvent<HTMLElement>) {
  const row = event.currentTarget
  const control =
    event.target instanceof Element ? event.target.closest(rowControls) : null
  return control !== null && control !== row && row.contains(control)
}

function metaOf(meta: unknown): DataTableColumnMeta {
  return (meta ?? {}) as DataTableColumnMeta
}

// `table.state` is the reactive selection; the store snapshot covers a table
// whose selector left pagination out.
function paginationOf<TData extends RowData>(table: AnyTable<TData>) {
  return table.state.pagination ?? table.store.state.pagination
}

function DataTable<TFeatures extends TableFeatures, TData extends RowData>({
  table: tableProp,
  label,
  className,
  tableClassName,
  size = "default",
  isLoading = false,
  loadingLabel = "Loading",
  toolbar,
  empty,
  emptyLabel = "No results",
  emptyDescription,
  pagination,
  onRowClick,
  rowContextMenu,
  rowClassName,
  rowMenuLabel = "Row actions",
}: DataTableProps<TFeatures, TData>) {
  const table = tableProp as unknown as AnyTable<TData>
  const rows = table.getRowModel().rows
  const columnCount = table.getAllLeafColumns().length
  const skeletonRows = Math.min(paginationOf(table)?.pageSize ?? 5, 5)

  const renderRow = (row: AnyRow<TData>) => {
    const typedRow = row as unknown as Row<TFeatures, TData>
    const selected = row.getIsSelected?.() ?? false
    const rowElement = (
      <TableRow
        data-state={selected ? "selected" : undefined}
        data-clickable={onRowClick ? "" : undefined}
        // Focusable so the row can be opened without a pointer.
        tabIndex={onRowClick ? 0 : undefined}
        className={cn(
          "group/row",
          onRowClick &&
            "cursor-pointer outline-ring hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2",
          rowClassName?.(typedRow)
        )}
        onClick={
          onRowClick
            ? (event) => {
                if (!fromRowControl(event)) onRowClick(typedRow, event)
              }
            : undefined
        }
        onKeyDown={
          onRowClick
            ? (event) => {
                // A real click, so onRowClick gets the mouse event it expects.
                if (
                  event.key === "Enter" &&
                  event.target === event.currentTarget
                )
                  event.currentTarget.click()
              }
            : undefined
        }
      >
        {row.getAllCells().map((cell: AnyCell<TData>) => {
          const meta = metaOf(cell.column.columnDef.meta)
          return (
            <TableCell
              key={cell.id}
              className={cn(
                meta.pinned && [
                  pinnedClassName[meta.pinned],
                  pinnedCellClassName,
                ],
                meta.cellClassName
              )}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </TableCell>
          )
        })}
      </TableRow>
    )
    if (!rowContextMenu) return <Fragment key={row.id}>{rowElement}</Fragment>
    return (
      <ContextMenu key={row.id}>
        <ContextMenuTrigger render={rowElement} />
        <ContextMenuContent aria-label={rowMenuLabel} size="sm">
          {rowContextMenu(typedRow)}
        </ContextMenuContent>
      </ContextMenu>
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
        data-slot="data-table-scroll"
        // Positioned so absolutely placed content, such as visually hidden
        // header text, stays inside the clipped frame instead of widening the page.
        className="relative min-w-0 overflow-x-auto rounded-lg border-(length:--surface-border-width) border-border bg-background"
      >
        <Table
          aria-label={label}
          aria-busy={isLoading || undefined}
          size={size}
          // Columns keep their content width and the frame scrolls sideways,
          // instead of the table squeezing text into one letter per line.
          className={cn("w-full min-w-max", tableClassName)}
        >
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="bg-inherit">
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
                      colSpan={header.colSpan}
                      aria-sort={
                        canSort
                          ? sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : "none"
                          : undefined
                      }
                      className={cn(
                        meta.pinned && pinnedClassName[meta.pinned],
                        canSort && "p-0",
                        meta.headerClassName
                      )}
                    >
                      {canSort ? (
                        // Named by the column text; aria-sort on the header tells the state.
                        <button
                          type="button"
                          data-slot="data-table-sort"
                          data-sorted={sorted || undefined}
                          onClick={header.column.getToggleSortingHandler?.()}
                          className="flex h-full w-full items-center gap-1 px-3 py-3 text-start font-medium outline-none group-data-[size=sm]/table:py-1 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
                        >
                          {content}
                          {sorted === "asc" ? (
                            <IconArrowUp
                              aria-hidden="true"
                              className="size-4 shrink-0"
                            />
                          ) : sorted === "desc" ? (
                            <IconArrowDown
                              aria-hidden="true"
                              className="size-4 shrink-0"
                            />
                          ) : (
                            <IconArrowsSort
                              aria-hidden="true"
                              className="size-4 shrink-0 text-muted-foreground"
                            />
                          )}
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
                      <Skeleton variant="text" className="w-3/4" />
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

/** Page numbers to show around the current page, with `"ellipsis"` for gaps wider than one page. */
function pageRange(
  page: number,
  pageCount: number,
  siblings = 1
): (number | "ellipsis")[] {
  if (!Number.isFinite(pageCount) || pageCount < 1) return []
  const count = Math.floor(pageCount)
  const current = Math.min(Math.max(Math.floor(page), 1), count)
  const start = Math.max(2, current - siblings)
  const end = Math.min(count - 1, current + siblings)
  const range: (number | "ellipsis")[] = [1]
  if (start > 2) {
    if (start === 3) range.push(2)
    else range.push("ellipsis")
  }
  for (let number = start; number <= end; number++) range.push(number)
  if (end < count - 1) {
    if (end === count - 2) range.push(count - 1)
    else range.push("ellipsis")
  }
  if (count > 1) range.push(count)
  return range
}

type DataTablePaginationProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
> = {
  table: ReactTable<TFeatures, TData>
  className?: string
  /** `numbered` adds page number buttons around the current page. */
  variant?: "simple" | "numbered"
  /** Choices for the rows-per-page select. */
  pageSizes?: number[]
  showTotal?: boolean
  showPageSize?: boolean
  /** Accessible name of the navigation landmark. */
  navigationLabel?: string
  pageSizeLabel?: string
  previousLabel?: string
  nextLabel?: string
  moreLabel?: string
  /** Text for the current position; `from` and `to` are 1-based row numbers. */
  formatTotal?: (range: { from: number; to: number; total: number }) => string
  formatPage?: (page: number, pageCount: number) => string
  formatPageLabel?: (page: number) => string
}

function DataTablePagination<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({
  table: tableProp,
  className,
  variant = "simple",
  pageSizes = [10, 20, 50, 100],
  showTotal = true,
  showPageSize = true,
  navigationLabel = "Pagination",
  pageSizeLabel = "Rows per page",
  previousLabel,
  nextLabel,
  moreLabel,
  formatTotal = ({ from, to, total }) => `${from}–${to} of ${total}`,
  formatPage = (page, pageCount) => `Page ${page} of ${pageCount}`,
  formatPageLabel = (page) => `Page ${page}`,
}: DataTablePaginationProps<TFeatures, TData>) {
  const table = tableProp as unknown as AnyTable<TData>
  const state = paginationOf(table)
  if (!state) {
    warnOnce(
      "DataTablePagination: register rowPaginationFeature on the table (dataTableFeatures includes it), otherwise there is no page state to show."
    )
    return null
  }

  const pageCount = Math.max(1, table.getPageCount())
  const page = Math.min(state.pageIndex + 1, pageCount)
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
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        {showPageSize && (
          <label className="flex items-center gap-2">
            {pageSizeLabel}
            <NativeSelect
              size="sm"
              wrapperClassName="w-20"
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
        <span aria-live="polite">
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
          disabled={!table.getCanPreviousPage()}
          onClick={() => table.previousPage()}
        />
        {variant === "numbered" && (
          <PaginationContent>
            {pageRange(page, pageCount).map((item, index) =>
              item === "ellipsis" ? (
                <PaginationItem key={`ellipsis-${index}`}>
                  <PaginationEllipsis moreLabel={moreLabel} />
                </PaginationItem>
              ) : (
                <PaginationItem key={item}>
                  <PaginationLink
                    size="icon-sm"
                    isActive={item === page}
                    aria-label={formatPageLabel(item)}
                    onClick={() => table.setPageIndex(item - 1)}
                  >
                    {item}
                  </PaginationLink>
                </PaginationItem>
              )
            )}
          </PaginationContent>
        )}
        <PaginationNext
          variant="outline"
          size="icon-sm"
          showLabel={false}
          nextLabel={nextLabel}
          disabled={!table.getCanNextPage()}
          onClick={() => table.nextPage()}
        />
      </div>
    </Pagination>
  )
}

export { DataTable, DataTablePagination, dataTableFeatures, pageRange }
export type {
  DataTableColumnMeta,
  DataTableFeatures,
  DataTablePaginationProps,
  DataTableProps,
}
