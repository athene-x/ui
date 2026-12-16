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
import { useLayoutEffect, useRef, useState } from "react"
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
  /**
   * Called when a row is clicked, or Enter is pressed on it. Clicks on a
   * control inside the row, such as a checkbox, a button or a link, are left
   * to that control.
   */
  onRowClick?: (row: Row<TFeatures, TData>, event: React.MouseEvent) => void
  /** Items for a context menu opened on a row, as ContextMenuItem elements. */
  rowContextMenu?: (row: Row<TFeatures, TData>) => React.ReactNode
  /**
   * Classes for a row. A selected row keeps TableRow's selected colour over
   * a background class of yours.
   */
  rowClassName?: (row: Row<TFeatures, TData>) => string | undefined
  /** Accessible name of each row's context menu. */
  rowMenuLabel?: string
}

// Hover comes from upstream's table row on every row; a clickable one adds
// the pointer and a focus outline, as a row has no ring of its own.
const rowVariants = cva("group/row", {
  variants: {
    clickable: {
      true: "cursor-pointer outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
      false: "",
    },
  },
  defaultVariants: { clickable: false },
})

const rowControls =
  "a[href], button, input, select, textarea, label, summary, [role=button], [role=checkbox], [role=switch], [role=radio], [role=link], [role=menuitem], [contenteditable=true]"

/** Whether an event in a row came from a control inside it, such as a checkbox. */
function fromRowControl(event: React.SyntheticEvent<HTMLElement>) {
  const row = event.currentTarget
  const control =
    event.target instanceof Element ? event.target.closest(rowControls) : null
  return control !== null && control !== row && row.contains(control)
}

// A pinned cell is opaque in the colour of its row, so the cells scrolled
// under it do not show through: the frame's background, and the row's hover
// and selected colours (upstream's table row) mixed onto it. The colour is a
// custom property behind one background class, so a background class of
// yours replaces it in every state. The start column is released below
// 42rem, and stays positioned there, so a sort button covers only its own
// header.
// Columns pinned to the same side sit one after the other:
// --data-table-pin is how far a column is from its edge, the width of the
// pinned columns before it there (usePinOffsets).
const pinnedVariants = cva("", {
  variants: {
    pinned: {
      start:
        "sticky start-[var(--data-table-pin,0px)] z-10 after:absolute after:inset-y-0 after:end-0 after:w-px after:bg-border @max-2xl/data-table:relative @max-2xl/data-table:start-0 @max-2xl/data-table:after:hidden",
      end: "sticky end-[var(--data-table-pin,0px)] z-10 before:absolute before:inset-y-0 before:start-0 before:w-px before:bg-border",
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

/**
 * How far each pinned column sits from its edge, by column id: the widths of
 * the columns pinned to the same side before it, read from the last header
 * row. Measured again whenever a pinned header changes size.
 */
function usePinOffsets() {
  const frameRef = useRef<HTMLDivElement>(null)
  const [offsets, setOffsets] = useState<Record<string, number>>({})
  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const heads = () => [
      ...frame.querySelectorAll<HTMLElement>(
        "thead tr:last-child > [data-pinned]"
      ),
    ]
    const measure = () => {
      const next: Record<string, number> = {}
      const all = heads()
      for (const side of ["start", "end"] as const) {
        const onSide = all.filter((head) => head.dataset.pinned === side)
        if (side === "end") onSide.reverse()
        let offset = 0
        for (const head of onSide) {
          if (offset > 0) next[head.dataset.columnId ?? ""] = offset
          offset += head.offsetWidth
        }
      }
      setOffsets((current) => (sameOffsets(current, next) ? current : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const head of heads()) observer.observe(head)
    return () => observer.disconnect()
  })
  return [frameRef, offsets] as const
}

function sameOffsets(a: Record<string, number>, b: Record<string, number>) {
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => a[key] === b[key])
  )
}

/** The inline style that places a pinned column past the ones before it. */
function pinStyle(offset: number | undefined) {
  return offset
    ? ({ "--data-table-pin": `${offset}px` } as React.CSSProperties)
    : undefined
}

function metaOf(meta: unknown): DataTableColumnMeta {
  return (meta ?? {}) as DataTableColumnMeta
}

// `table.state` is the reactive selection; the atom covers a table whose
// selector left pagination out.
function paginationOf<TData extends RowData>(table: AnyTable<TData>) {
  return table.state.pagination ?? table.atoms.pagination?.get()
}

// The header shows only visible columns when the table registers
// columnVisibilityFeature, so the rows and the column count leave hidden
// columns out too. Without the feature every column is visible.
function visibleCellsOf<TData extends RowData>(row: AnyRow<TData>) {
  return row.getVisibleCells?.() ?? row.getAllCells()
}

function visibleColumnCountOf<TData extends RowData>(table: AnyTable<TData>) {
  return (table.getVisibleLeafColumns?.() ?? table.getAllLeafColumns()).length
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
  onRowClick,
  rowContextMenu,
  rowClassName,
  rowMenuLabel = "Row actions",
}: DataTableProps<TFeatures, TData>) {
  const table = tableProp as unknown as AnyTable<TData>
  const rows = table.getRowModel().rows
  const columnCount = visibleColumnCountOf(table)
  const skeletonRows = Math.min(paginationOf(table)?.pageSize ?? 5, 5)
  const [frameRef, pinOffsets] = usePinOffsets()

  const renderRow = (row: AnyRow<TData>) => {
    const typedRow = row as unknown as Row<TFeatures, TData>
    const selected = row.getIsSelected?.() ?? false
    const rowElement = (
      <TableRow
        key={row.id}
        // The menu's trigger renders the row and would give it its own slot.
        data-slot="table-row"
        {...(selected ? { "data-state": "selected" } : {})}
        data-clickable={onRowClick ? "" : undefined}
        // Focusable so the row can be opened without a pointer.
        tabIndex={onRowClick ? 0 : undefined}
        className={cn(
          rowVariants({ clickable: Boolean(onRowClick) }),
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
                ) {
                  event.currentTarget.click()
                }
              }
            : undefined
        }
      >
        {visibleCellsOf(row).map((cell: AnyCell<TData>) => {
          const meta = metaOf(cell.column.columnDef.meta)
          return (
            <TableCell
              key={cell.id}
              className={cn(
                pinnedVariants({ pinned: meta.pinned }),
                meta.cellClassName
              )}
              style={pinStyle(meta.pinned && pinOffsets[cell.column.id])}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </TableCell>
          )
        })}
      </TableRow>
    )
    if (!rowContextMenu) return rowElement
    return (
      <ContextMenu key={row.id}>
        <ContextMenuTrigger render={rowElement} />
        <ContextMenuContent aria-label={rowMenuLabel} spacing="sm">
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
        ref={frameRef}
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
                      data-pinned={meta.pinned}
                      data-column-id={
                        meta.pinned ? header.column.id : undefined
                      }
                      style={pinStyle(
                        meta.pinned && pinOffsets[header.column.id]
                      )}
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

/**
 * Page numbers to show around the current page, with `"ellipsis"` for gaps
 * wider than one page.
 */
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
  appearance?: "simple" | "numbered"
  /** Choices for the rows-per-page select. */
  pageSizes?: number[]
  showTotal?: boolean
  showPageSize?: boolean
  /** Accessible name of the navigation landmark. */
  navigationLabel?: string
  pageSizeLabel?: string
  previousLabel?: string
  nextLabel?: string
  /** Text of a gap between page numbers. */
  moreLabel?: string
  /** Text for the current position; `from` and `to` are 1-based row numbers. */
  formatTotal?: (range: { from: number; to: number; total: number }) => string
  formatPage?: (page: number, pageCount: number) => string
  /**
   * A page number button's name, and the position when the page count is
   * unknown.
   */
  formatPageLabel?: (page: number) => string
}

/**
 * The rows-per-page select, the position, the previous and next buttons and,
 * `numbered`, the page numbers.
 */
function DataTablePagination<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({
  table: tableProp,
  className,
  appearance = "simple",
  pageSizes = [10, 20, 50, 100],
  showTotal = true,
  showPageSize = true,
  navigationLabel = "Pagination",
  pageSizeLabel = "Rows per page",
  previousLabel = "Previous",
  nextLabel = "Next",
  moreLabel = "More pages",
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

  // A `pageCount` of -1 is one the caller does not know: the page is not
  // clamped, Next stays available, and there is no total or page numbers.
  const knownCount = table.getPageCount()
  const unknownCount = knownCount === -1
  const pageCount = Math.max(1, knownCount)
  const page = unknownCount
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
          {/* With an unknown page count the row count is only this page's
              rows, so there is no total to show. */}
          {unknownCount
            ? formatPageLabel(page)
            : showTotal
              ? formatTotal({ from, to, total })
              : formatPage(page, pageCount)}
        </span>
      </div>
      {/* The page numbers wrap between Previous and Next in a narrow space. */}
      <div className="flex min-w-0 items-center gap-1">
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
        {appearance === "numbered" && !unknownCount && (
          <PaginationContent className="min-w-0 flex-wrap">
            {pageRange(page, pageCount).map((item, index) =>
              item === "ellipsis" ? (
                <PaginationItem key={`ellipsis-${index}`}>
                  {/* Read, unlike upstream's default. */}
                  <PaginationEllipsis
                    aria-hidden={false}
                    moreLabel={moreLabel}
                  />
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
          disabled={!unknownCount && page >= pageCount}
          onClick={() => table.setPageIndex(page)}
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
