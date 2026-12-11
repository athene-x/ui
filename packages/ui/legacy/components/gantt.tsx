"use client"

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import { differenceInCalendarDays, isValid, startOfDay } from "date-fns"
import {
  Children,
  Fragment,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import {
  Collapsible,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"
import {
  assignLanes,
  clampPercent,
  dayCount,
  dayWidths,
  formatDateRange,
  headerRows,
  nearView,
  progressFill,
  spanOf,
  type GanttDayOff,
  type GanttHeaderCell,
  type GanttPeriod,
  type GanttRange,
  type GanttScale,
  type HeaderOptions,
  type WeekDay,
} from "@athene-x/ui/lib/gantt"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

type GanttLabels = {
  emptyLabel: string
  todayLabel: string
  continuesBeforeLabel: string
  continuesAfterLabel: string
  baselineLabel: string
  markersLabel: string
  progressLabel: (percent: number) => string
}

type GanttListColumn = {
  /** Matches a key of `cells` on each `GanttRow`. */
  id: string
  /** The column's heading. */
  title: React.ReactNode
  /** Any CSS length, `8rem` by default. */
  width?: string
}

type GanttContextValue = {
  range: GanttRange
  days: number
  scale: GanttScale
  locale?: Intl.LocalesArgument
  today: Date | null
  hasList: boolean
  listTitle?: React.ReactNode
  columns: GanttListColumn[]
  /** The list's own grid: the row label, then each column. */
  listTemplate: string
  rootRef: React.RefObject<HTMLElement | null>
  labels: GanttLabels
  /** What the header rows are built from, also used to shade days off. */
  header: HeaderOptions
  showWeekdays: boolean
  /** Days the narrowest bar covers once widened to `--gantt-bar-min`. */
  minBarDays: number
  virtualized: boolean
}

const GanttContext = createContext<GanttContextValue | null>(null)

function useGantt(part: string) {
  const context = useContext(GanttContext)
  if (!context) throw new Error(`${part} must be used inside <Gantt>.`)
  return context
}

/** The grid column of the first day track: after the list when there is one. */
function firstDayColumn(hasList: boolean) {
  return hasList ? 2 : 1
}

/** Adds each header cell's grid column, counting from the first day track. */
function placeCells(cells: GanttHeaderCell[], first: number) {
  const placed: (GanttHeaderCell & { column: number; dayIndex: number })[] = []
  let dayIndex = 1
  for (const cell of cells) {
    placed.push({ ...cell, column: first + dayIndex - 1, dayIndex })
    dayIndex += cell.span
  }
  return placed
}

/** Children with fragments opened up, so `<>{bars}</>` still counts. */
function flatten(children: React.ReactNode): React.ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: React.ReactNode }>(child) &&
    child.type === Fragment
      ? flatten(child.props.children)
      : [child]
  )
}

/** Scrolls an element of the timeline into view, instantly under reduced motion. */
function scrollIntoTimeline(element: Element, inline: ScrollLogicalPosition) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  element.scrollIntoView({
    block: "nearest",
    inline,
    behavior: reduce ? "auto" : "smooth",
  })
}

/** A bar's or a plan's name for screen readers, without the parts left out. */
function joinName(parts: (string | false | undefined)[]) {
  return parts.filter(Boolean).join(", ")
}

type RowWatcher = {
  observer: IntersectionObserver
  rows: Map<Element, (near: boolean) => void>
}

const rowWatchers = new WeakMap<Element, RowWatcher>()

// One observer per Gantt, not one per row: a long timeline has thousands.
function watchRow(
  root: Element,
  row: Element,
  onChange: (near: boolean) => void
) {
  let watcher = rowWatchers.get(root)
  if (!watcher) {
    const rows: RowWatcher["rows"] = new Map()
    watcher = {
      rows,
      observer: new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            rows.get(entry.target)?.(entry.isIntersecting)
          }
        },
        { root, rootMargin: "100% 0px" }
      ),
    }
    rowWatchers.set(root, watcher)
  }
  const { observer, rows } = watcher
  rows.set(row, onChange)
  observer.observe(row)
  return () => {
    rows.delete(row)
    observer.unobserve(row)
    if (rows.size === 0) {
      observer.disconnect()
      rowWatchers.delete(root)
    }
  }
}

/**
 * Whether a row is close enough to the visible part of the timeline to be
 * worth rendering. Always true unless the Gantt is `virtualized`.
 */
function useRowNearView(enabled: boolean) {
  const rowRef = useRef<HTMLLIElement>(null)
  const [near, setNear] = useState(false)

  // Measured before paint, so the rows in view never flash empty while the
  // observer's first report is on its way.
  useLayoutEffect(() => {
    const row = rowRef.current
    const root = row?.closest("[data-slot=gantt]")
    if (!enabled || !row || !root) return
    setNear(nearView(row.getBoundingClientRect(), root.getBoundingClientRect()))
  }, [enabled])

  useEffect(() => {
    const row = rowRef.current
    const root = row?.closest("[data-slot=gantt]")
    if (!enabled || !row || !root) return
    return watchRow(root, row, (next) => {
      // Dropping the row under a focused bar would send focus to the page.
      if (!next && row.contains(document.activeElement)) return
      setNear(next)
    })
  }, [enabled])

  return [rowRef, !enabled || near] as const
}

function subscribeNothing() {
  return () => {}
}

// The list column slides shut when `listCollapsed` is set: the grids
// animate their columns, and the list cells clip, then hide once shut so
// nothing in them can be tabbed to.
const slideColumns =
  "transition-[grid-template-columns] duration-(--gantt-slide) ease-in-out"
const listCell =
  "overflow-hidden transition-[visibility] duration-0 group-data-[list-collapsed]/gantt:invisible group-data-[list-collapsed]/gantt:border-e-0 group-data-[list-collapsed]/gantt:delay-(--gantt-slide)"

// The server renders no today line and the client adds it after hydrating.
// A date read during render would differ between the two whenever the
// server's timezone puts it on another day, and the line would stay wrong.
function useToday() {
  return useSyncExternalStore(
    subscribeNothing,
    () => startOfDay(new Date()).getTime(),
    () => null
  )
}

function subscribePrint(onChange: () => void) {
  const media = window.matchMedia("print")
  media.addEventListener("change", onChange)
  window.addEventListener("beforeprint", onChange)
  window.addEventListener("afterprint", onChange)
  return () => {
    media.removeEventListener("change", onChange)
    window.removeEventListener("beforeprint", onChange)
    window.removeEventListener("afterprint", onChange)
  }
}

// Printing lays the whole page out at once, so rows the scroller had
// skipped would come out blank.
function usePrinting() {
  return useSyncExternalStore(
    subscribePrint,
    () => window.matchMedia("print").matches,
    () => false
  )
}

type GanttProps = Omit<React.ComponentProps<"section">, "className"> & {
  className?: string
  /** First day shown. */
  start: Date
  /** Last day shown, inclusive. */
  end: Date
  /** How wide a day is and how the header groups days. */
  scale?: GanttScale
  /** The header's top row, the next unit up from `scale` by default. */
  period?: GanttPeriod
  /**
   * Names a top-row cell from its unit and the unit's first day, replacing
   * the built-in `Dec 1 – 7`, `December 2026`, `Q4 2026` or `2026`.
   */
  periodLabel?: (unit: GanttPeriod, start: Date) => string
  /** First day of the week, 0 for Sunday. Monday by default. */
  weekStartsOn?: WeekDay
  /** Days of the week that are off, 0 for Sunday. Saturday and Sunday by default. */
  weekendDays?: WeekDay[]
  /** Shows each day's weekday name above its number, in the day scale. */
  showWeekdays?: boolean
  /** `narrow` (`M`) for tight days, `short` (`Mon`) by default. */
  weekdayFormat?: "short" | "narrow"
  /**
   * Days off besides weekends, such as public holidays, as dates or
   * `{ date, label }`. Shaded like weekends in the day scale, and a label
   * shows when the header day is hovered.
   */
  nonWorkingDays?: GanttDayOff[]
  /**
   * Formats the header and dates. Thai gets Buddhist-era years. Pass it when
   * the page is server-rendered: the server's default locale may differ
   * from the browser's.
   */
  locale?: Intl.LocalesArgument
  /** Where the today line goes, the current date by default. `null` hides it. */
  today?: Date | null
  /**
   * Names the scrollable timeline, so keyboard users can focus it and scroll
   * with the arrow keys. Give each Gantt on a page its own label.
   */
  label?: string
  /** Shown when there are no rows. */
  emptyLabel?: string
  /** Names the today line for screen readers. */
  todayLabel?: string
  /** Names the marker on a bar that starts before `start`. */
  continuesBeforeLabel?: string
  /** Names the marker on a bar that ends after `end`. */
  continuesAfterLabel?: string
  /** Names a `GanttBaseline` for screen readers, before its dates. */
  baselineLabel?: string
  /** Names the list of `GanttMarker`s in the header. */
  markersLabel?: string
  /** Says how far along a bar with `progress` is, `40% done` by default. */
  progressLabel?: (percent: number) => string
  /**
   * Names a quarter (1–4) in the quarter scale's header, `Q1` by default.
   * Intl has no quarter format, so translated apps pass their own.
   */
  quarterLabel?: (quarter: number) => string
  /**
   * Renders only the rows in or near the visible part of the timeline, for
   * hundreds of rows or more. Rows out of view keep their height and their
   * name for screen readers but not their label, cells or bars, so the
   * browser's find-in-page doesn't reach them, and the server renders none.
   * Every row is rendered while the page prints.
   */
  virtualized?: boolean
  /**
   * Folds the `GanttList` away so the timeline takes its width, with a
   * short slide. The list stays in the tree, so the rows keep their names
   * and nothing re-renders; set it back to show the list again.
   */
  listCollapsed?: boolean
}

/**
 * A timeline of dated items in rows. Scrolls inside itself, up to about 70%
 * of the screen by default; set a height with `className` to change that.
 */
function Gantt({
  start,
  end,
  scale = "day",
  period,
  periodLabel,
  weekStartsOn,
  weekendDays,
  showWeekdays = false,
  weekdayFormat,
  nonWorkingDays,
  locale,
  today: todayProp,
  label = "Timeline",
  emptyLabel = "No items",
  todayLabel = "Today",
  continuesBeforeLabel = "Starts before this range",
  continuesAfterLabel = "Continues after this range",
  baselineLabel = "Planned",
  markersLabel = "Markers",
  progressLabel = defaultProgressLabel,
  quarterLabel,
  virtualized: virtualizedProp = false,
  listCollapsed = false,
  className,
  style,
  children,
  ...props
}: GanttProps) {
  const now = useToday()
  const printing = usePrinting()
  const virtualized = virtualizedProp && !printing
  const today =
    todayProp === undefined ? (now === null ? null : new Date(now)) : todayProp
  const range = { start, end }
  const days = dayCount(range)
  if (!isValid(start) || !isValid(end)) {
    warnOnce(
      "Gantt: start or end is an invalid date, so nothing is shown. Check how the dates are parsed."
    )
  } else if (days === 0) {
    warnOnce(
      `Gantt: end (${end.toDateString()}) is before start (${start.toDateString()}), so nothing is shown.`
    )
  }

  const rootRef = useRef<HTMLElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const [minBarDays, setMinBarDays] = useState(1)

  // Bars are drawn at least --gantt-bar-min wide, which in the coarser
  // scales covers more than one day. Rows need that to keep widened bars
  // out of each other's lane, and only the browser knows both lengths.
  useLayoutEffect(() => {
    const day = measureRef.current
    const bar = day?.firstElementChild
    if (!day || !bar) return
    const measure = () => {
      const dayWidth = day.getBoundingClientRect().width
      const next =
        dayWidth > 0
          ? Math.max(Math.ceil(bar.getBoundingClientRect().width / dayWidth), 1)
          : 1
      setMinBarDays((current) => (current === next ? current : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(day)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  const parts = flatten(children)
  const toolbar = parts.find(
    (child): child is React.ReactElement =>
      isValidElement(child) && child.type === GanttToolbar
  )
  const list = parts.find(
    (child): child is React.ReactElement<GanttListProps> =>
      isValidElement(child) && child.type === GanttList
  )
  const hasList = list !== undefined
  const listColumns = list?.props.columns ?? []
  const widths = listColumns.map((column) => column.width ?? "8rem")
  const listTemplate = ["minmax(0, 1fr)", ...widths].join(" ")
  const columns = `${hasList ? "var(--gantt-list) " : ""}repeat(${Math.max(days, 1)}, var(--gantt-day))`

  return (
    <GanttContext.Provider
      value={{
        range,
        days,
        scale,
        locale,
        today,
        hasList,
        listTitle: list?.props.title,
        columns: listColumns,
        listTemplate,
        header: {
          quarterLabel,
          period,
          periodLabel,
          weekStartsOn,
          weekendDays,
          nonWorkingDays,
          weekdayFormat,
        },
        showWeekdays,
        minBarDays,
        virtualized,
        rootRef,
        labels: {
          emptyLabel,
          todayLabel,
          continuesBeforeLabel,
          continuesAfterLabel,
          baselineLabel,
          markersLabel,
          progressLabel,
        },
      }}
    >
      {toolbar}
      <section
        ref={rootRef}
        data-slot="gantt"
        data-scale={scale}
        data-virtualized={virtualized || undefined}
        data-list-collapsed={(hasList && listCollapsed) || undefined}
        aria-label={label}
        // A scrollable region has to be focusable so keyboard users can
        // scroll it when no bar is a button.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        {...props}
        style={
          {
            "--gantt-day": `${dayWidths[scale]}px`,
            "--gantt-columns": columns,
            ...(widths.length > 0 && {
              "--gantt-list": `calc(min(16rem, 40cqi) + ${widths.join(" + ")})`,
            }),
            ...(hasList && listCollapsed && { "--gantt-list": "0px" }),
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "group/gantt [container-type:inline-size] relative max-h-[min(70dvh,40rem)] overflow-auto overscroll-contain rounded-lg border-(length:--surface-border-width) border-border bg-card text-sm text-card-foreground shadow-(--surface-shadow) [--gantt-bar-min:--spacing(2)] [--gantt-baseline-track:--spacing(2.5)] [--gantt-group:var(--foreground)] [--gantt-lane:--spacing(9)] [--gantt-list:min(16rem,40cqi)] [--gantt-slide:200ms] motion-reduce:[--gantt-slide:0s] print:max-h-none print:overflow-visible print:shadow-none print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]",
          className
        )}
      >
        <span
          ref={measureRef}
          data-slot="gantt-measure"
          aria-hidden="true"
          className="pointer-events-none invisible absolute start-0 top-0 h-0 w-(--gantt-day)"
        >
          <span className="block h-0 w-(--gantt-bar-min)" />
        </span>
        {toolbar ? parts.filter((child) => child !== toolbar) : children}
      </section>
    </GanttContext.Provider>
  )
}

type GanttListProps = {
  /** Heading above the row labels. */
  title?: React.ReactNode
  /** More columns after the row label, filled by each row's `cells`. */
  columns?: GanttListColumn[]
}

function defaultProgressLabel(percent: number) {
  return `${percent}% done`
}

/**
 * Adds a list of row labels on the left that stays put while the timeline
 * scrolls sideways. Leave it out to show the timeline alone.
 */
function GanttList(_props: GanttListProps) {
  return null
}

/** The grid column of each marker inside the range, keeping its props. */
function placeMarkers(
  markers: React.ReactElement<GanttMarkerProps>[],
  range: GanttRange,
  first: number
) {
  return markers.flatMap((marker) => {
    const span = spanOf(range, { start: marker.props.date })
    return span ? [{ marker, column: span.columnStart + first - 1 }] : []
  })
}

function GanttHeader({
  markers,
}: {
  markers: React.ReactElement<GanttMarkerProps>[]
}) {
  const {
    range,
    days,
    scale,
    locale,
    hasList,
    listTitle,
    columns,
    listTemplate,
    labels,
    header,
    showWeekdays,
  } = useGantt("GanttTimeline")
  const [periods, units] = headerRows(range, scale, locale, header)
  const first = firstDayColumn(hasList)
  const placed = days > 0 ? placeMarkers(markers, range, first) : []

  return (
    <div
      data-slot="gantt-header"
      className={cn(
        "sticky top-0 z-20 grid w-max min-w-full border-b border-border bg-card text-xs text-muted-foreground",
        slideColumns
      )}
      style={{
        gridTemplateColumns: "var(--gantt-columns)",
        gridTemplateRows: `repeat(2, minmax(1.5rem, auto))${placed.length > 0 ? " 1.25rem" : ""}`,
      }}
    >
      {hasList && (
        <div
          data-slot="gantt-corner"
          aria-hidden="true"
          className={cn(
            "sticky left-0 z-10 grid items-end border-e border-border bg-card py-2 text-sm font-semibold text-foreground",
            listCell
          )}
          style={{
            gridColumn: 1,
            gridRow: "1 / -1",
            gridTemplateColumns: listTemplate,
          }}
        >
          <span className="min-w-0 truncate px-3">{listTitle}</span>
          {columns.map((column) => (
            <span
              key={column.id}
              data-slot="gantt-column-title"
              data-column={column.id}
              className="min-w-0 truncate px-2"
            >
              {column.title}
            </span>
          ))}
        </div>
      )}
      {days > 0 &&
        placeCells(periods, first).map((cell) => (
          <div
            key={cell.key}
            data-slot="gantt-period"
            aria-hidden="true"
            // overflow-clip, not truncate's overflow-hidden, which would stop
            // the label inside from sticking. The line under the row is an
            // inset shadow so the header is the same height in every scale,
            // including the year scale, which has no top row.
            className="overflow-clip border-s border-border py-1 font-medium whitespace-nowrap text-foreground shadow-[inset_0_-1px_0_var(--border)]"
            style={{
              gridColumn: `${cell.column} / span ${cell.span}`,
              gridRow: 1,
            }}
          >
            {/* Stays in view, just after the pinned list, while its month
                or year is scrolled through. */}
            <span
              data-slot="gantt-period-label"
              className="sticky inline-block px-2 transition-[left] duration-(--gantt-slide) ease-in-out"
              style={{ left: hasList ? "var(--gantt-list)" : 0 }}
            >
              {cell.label}
            </span>
          </div>
        ))}
      {days > 0 &&
        placeCells(units, first).map((cell) => (
          <div
            key={cell.key}
            data-slot="gantt-unit"
            aria-hidden="true"
            data-weekend={cell.weekend || undefined}
            data-non-working={cell.nonWorking || undefined}
            title={cell.nonWorkingLabel}
            className="content-center truncate border-s border-border py-1 text-center data-non-working:bg-muted/60 data-weekend:bg-muted/60"
            style={{
              gridColumn: `${cell.column} / span ${cell.span}`,
              // The year scale has no top row, so its cells fill both and
              // the header keeps the same height in every scale.
              gridRow: periods.length > 0 ? 2 : "1 / span 2",
            }}
          >
            {showWeekdays && cell.weekday && (
              <span
                data-slot="gantt-unit-weekday"
                className="block text-[0.625rem] leading-tight"
              >
                {cell.weekday}
              </span>
            )}
            {cell.label}
          </div>
        ))}
      {placed.length > 0 && (
        <ul
          data-slot="gantt-markers"
          aria-label={labels.markersLabel}
          className="contents"
        >
          {placed.map(({ marker, column }) => (
            <GanttMarkerButton
              key={marker.props.id}
              column={column}
              {...marker.props}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

function markerStyle(
  variant: GanttVariant,
  style: React.CSSProperties | undefined
) {
  return {
    "--gantt-marker": colors[variant],
    ...style,
  } as React.CSSProperties
}

function GanttMarkerButton({
  column,
  date,
  label,
  variant = "neutral",
  className,
  style,
  children,
}: GanttMarkerProps & { column: number }) {
  const { locale } = useGantt("GanttMarker")

  return (
    <li
      data-slot="gantt-marker-item"
      className="relative border-t border-border"
      style={{ gridColumn: column, gridRow: 3 }}
    >
      <Tooltip>
        <TooltipTrigger
          data-slot="gantt-marker"
          data-variant={variant}
          aria-label={`${label}, ${formatDateRange(date, undefined, locale)}`}
          className={cn(
            "absolute top-1/2 left-1/2 flex size-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50",
            className
          )}
          style={markerStyle(variant, style)}
        >
          <span
            aria-hidden="true"
            className="size-2.5 rotate-45 rounded-[2px] bg-(--gantt-marker)"
          />
        </TooltipTrigger>
        <TooltipContent>{children ?? label}</TooltipContent>
      </Tooltip>
    </li>
  )
}

function GanttBackdrop({
  markers,
}: {
  markers: React.ReactElement<GanttMarkerProps>[]
}) {
  const { range, days, scale, today, hasList, labels, header } =
    useGantt("GanttTimeline")
  const first = firstDayColumn(hasList)
  const [, units] = headerRows(range, scale, undefined, header)
  const todaySpan = today ? spanOf(range, { start: today }) : null
  const todayColumn = todaySpan ? todaySpan.columnStart + first - 1 : undefined
  const lineRef = useRef<HTMLHRElement>(null)

  // Opens scrolled to the today line, a quarter of the way in so the list
  // doesn't cover it. This runs when the rows first appear, not when the
  // Gantt mounts, so rows that load later still open on today.
  useLayoutEffect(() => {
    const line = lineRef.current
    const root = line?.closest<HTMLElement>("[data-slot=gantt]")
    if (!line || !root || todayColumn === undefined) return
    const listWidth =
      root.querySelector<HTMLElement>("[data-slot=gantt-corner]")
        ?.offsetWidth ?? 0
    root.scrollLeft = Math.max(
      line.offsetLeft - listWidth - root.clientWidth / 4,
      0
    )
  }, [todayColumn])

  return (
    <div
      data-slot="gantt-backdrop"
      className="pointer-events-none absolute inset-0 grid"
      style={{
        gridTemplateColumns: "var(--gantt-columns)",
        gridTemplateRows: "1fr",
      }}
    >
      {scale === "day" &&
        placeCells(units, first)
          .filter((cell) => cell.weekend || cell.nonWorking)
          .map((cell) => (
            <div
              key={cell.key}
              data-slot="gantt-day-off"
              className="bg-muted/50"
              style={{
                gridColumn: `${cell.column} / span ${cell.span}`,
                gridRow: 1,
              }}
            />
          ))}
      {days > 0 &&
        placeMarkers(markers, range, first).map(({ marker, column }) => (
          <div
            key={marker.props.id}
            data-slot="gantt-marker-line"
            className="w-0 justify-self-center border-s-2 border-dashed border-(--gantt-marker) opacity-60"
            style={{
              ...markerStyle(
                marker.props.variant ?? "neutral",
                marker.props.style
              ),
              gridColumn: column,
              gridRow: 1,
            }}
          />
        ))}
      {todaySpan && days > 0 && (
        <hr
          ref={lineRef}
          data-slot="gantt-today"
          aria-label={labels.todayLabel}
          aria-orientation="vertical"
          className="z-10 m-0 h-full w-0 border-0 border-s-2 border-destructive"
          style={{ gridColumn: todayColumn, gridRow: 1 }}
        />
      )}
    </div>
  )
}

type GanttTimelineProps = Omit<React.ComponentProps<"div">, "className"> & {
  className?: string
}

/**
 * The header and the rows. Put `GanttRow`s and `GanttGroup`s inside, and any
 * `GanttMarker`s.
 */
function GanttTimeline({ className, children, ...props }: GanttTimelineProps) {
  const { days, labels } = useGantt("GanttTimeline")
  const parts = flatten(children)
  const markers = parts.filter(
    (child): child is React.ReactElement<GanttMarkerProps> =>
      isValidElement(child) && child.type === GanttMarker
  )
  const rows =
    markers.length > 0
      ? parts.filter(
          (child) => !(isValidElement(child) && child.type === GanttMarker)
        )
      : children
  // toArray drops null and false, so `{loading ? null : rows}` counts as empty.
  const empty = days === 0 || Children.toArray(rows).length === 0

  return (
    <div
      data-slot="gantt-timeline"
      {...props}
      className={cn("w-max min-w-full", className)}
    >
      <GanttHeader markers={markers} />
      {empty ? (
        <p
          data-slot="gantt-empty"
          className="sticky left-0 w-(--gantt-viewport,100cqi) px-6 py-10 text-center text-muted-foreground"
        >
          {labels.emptyLabel}
        </p>
      ) : (
        <div className="relative">
          <GanttBackdrop markers={markers} />
          <ul data-slot="gantt-rows" className="relative">
            {rows}
          </ul>
        </div>
      )}
    </div>
  )
}

function jumpToFirstBar(from: Element) {
  const bars = from
    .closest("[data-slot=gantt-row]")
    ?.querySelectorAll("[data-slot=gantt-bar]")
  if (!bars?.length) return
  const first = [...bars].reduce((earliest, bar) =>
    bar.getBoundingClientRect().left < earliest.getBoundingClientRect().left
      ? bar
      : earliest
  )
  // The bar's inline scroll margin is the list width, so it lands just
  // after the list.
  scrollIntoTimeline(first, "start")
}

type GanttToolbarProps = Omit<React.ComponentProps<"div">, "className"> & {
  className?: string
}

/**
 * Controls above the timeline, such as `GanttTodayButton`. It sits outside
 * the scrolling area, so it stays in view.
 */
function GanttToolbar({ className, ...props }: GanttToolbarProps) {
  return (
    <div
      data-slot="gantt-toolbar"
      {...props}
      className={cn("flex flex-wrap items-center gap-2 pb-2", className)}
    />
  )
}

type GanttTodayButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "onClick"
>

/**
 * Scrolls the timeline to the today line. Disabled when today is outside the
 * range. Its text is "Today" unless you pass children.
 */
function GanttTodayButton({
  children = "Today",
  variant = "outline",
  size = "sm",
  disabled,
  ...props
}: GanttTodayButtonProps) {
  const { range, today, rootRef } = useGantt("GanttTodayButton")
  const inRange = today !== null && spanOf(range, { start: today }) !== null

  return (
    <Button
      data-slot="gantt-today-button"
      variant={variant}
      size={size}
      disabled={disabled || !inRange}
      {...props}
      onClick={() => {
        const line = rootRef.current?.querySelector("[data-slot=gantt-today]")
        if (line) scrollIntoTimeline(line, "center")
      }}
    >
      {children}
    </Button>
  )
}

const RowContext = createContext<{
  lanes: Map<string, number>
  laneCount: number
} | null>(null)

type GanttRowProps = Omit<React.ComponentProps<"li">, "className" | "id"> & {
  className?: string
  /** Unique within the Gantt. */
  id: string
  /** Shown in the `GanttList`. Without a list it only names the row. */
  label: React.ReactNode
  /** Names the row for screen readers when `label` isn't plain text. */
  textLabel?: string
  /** Content of the `GanttList` columns, by column `id`. */
  cells?: Record<string, React.ReactNode>
}

/**
 * One row of the timeline. Put one `GanttBar` in it for a task view, or
 * several for a person's workload: bars that share a day stack into lanes.
 */
function GanttRow({
  id,
  label,
  textLabel,
  cells,
  className,
  style,
  children,
  ref,
  ...props
}: GanttRowProps) {
  const { range, hasList, columns, listTemplate, minBarDays, virtualized } =
    useGantt("GanttRow")
  const [rowRef, shown] = useRowNearView(virtualized)
  const mergedRef = useMergedRefs(rowRef, ref)
  const name = textLabel ?? (typeof label === "string" ? label : undefined)
  const parts = flatten(children)
  const bars = parts.filter(
    (child): child is React.ReactElement<GanttBarProps> =>
      isValidElement(child) && child.type === GanttBar
  )
  const hasBaseline = parts.some(
    (child) =>
      isValidElement<GanttBaselineProps>(child) &&
      child.type === GanttBaseline &&
      child.props.appearance !== "frame"
  )
  const lanes = assignLanes(
    bars
      .filter((bar) => spanOf(range, bar.props) !== null)
      .map((bar) => ({
        id: bar.props.id,
        start: bar.props.start,
        end: bar.props.end,
      })),
    minBarDays
  )
  const laneCount = Math.max(...lanes.values(), 0) + 1
  // With a list, the label scrolls the timeline to the row's first bar.
  const jumpable = hasList && lanes.size > 0
  const tracks = `repeat(${laneCount}, var(--gantt-lane))${hasBaseline ? " var(--gantt-baseline-track)" : ""}`

  return (
    <RowContext.Provider value={{ lanes, laneCount }}>
      <li
        data-slot="gantt-row"
        data-row-id={id}
        data-offscreen={!shown || undefined}
        {...props}
        ref={mergedRef}
        className={cn(
          "grid w-max min-w-full border-b border-border last:border-b-0",
          slideColumns,
          className
        )}
        style={{
          gridTemplateColumns: "var(--gantt-columns)",
          gridTemplateRows: tracks,
          ...style,
        }}
      >
        {/* Real text rather than aria-label, which screen readers in browse
            mode often skip on list items. A jump button names the row
            itself. */}
        {name && !(jumpable && shown) && (
          <span data-slot="gantt-row-name" className="sr-only">
            {name}
          </span>
        )}
        {hasList && shown && (
          <div
            data-slot="gantt-row-label"
            className={cn(
              "sticky left-0 z-10 grid min-w-0 items-center border-e border-border bg-card",
              listCell
            )}
            style={{
              gridColumn: 1,
              gridRow: "1 / -1",
              gridTemplateColumns: listTemplate,
            }}
          >
            <div
              aria-hidden={name && !jumpable ? true : undefined}
              className={cn(
                "flex min-w-0 items-center gap-2",
                jumpable ? "px-1.5" : "px-3"
              )}
            >
              {jumpable ? (
                <button
                  type="button"
                  data-slot="gantt-row-jump"
                  title={name}
                  onClick={(event) => jumpToFirstBar(event.currentTarget)}
                  className="flex min-h-8 w-full min-w-0 items-center gap-2 truncate rounded-sm px-1.5 text-start outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 [&>*]:shrink-0"
                >
                  {textLabel ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="flex min-w-0 items-center gap-2 truncate [&>*]:shrink-0"
                      >
                        {label}
                      </span>
                      <span className="sr-only">{textLabel}</span>
                    </>
                  ) : (
                    label
                  )}
                </button>
              ) : (
                <span
                  data-slot="gantt-row-label-text"
                  title={name}
                  className="flex min-w-0 items-center gap-2 truncate [&>*]:shrink-0"
                >
                  {label}
                </span>
              )}
            </div>
            {columns.map((column) => (
              <div
                key={column.id}
                data-slot="gantt-row-cell"
                data-column={column.id}
                className="flex min-w-0 items-center gap-2 truncate px-2 [&>*]:shrink-0"
              >
                {cells?.[column.id]}
              </div>
            ))}
          </div>
        )}
        {shown && <ul className="contents">{children}</ul>}
      </li>
    </RowContext.Provider>
  )
}

const variants = {
  neutral: "[--gantt-bar:var(--foreground)]",
  brand: "[--gantt-bar:var(--brand)]",
  success: "[--gantt-bar:var(--success)]",
  warning: "[--gantt-bar:var(--warning)]",
  destructive: "[--gantt-bar:var(--destructive)]",
}

type GanttVariant = keyof typeof variants

// For parts coloured from a style variable, which a style prop can override.
const colors: Record<GanttVariant, string> = {
  neutral: "var(--foreground)",
  brand: "var(--brand)",
  success: "var(--success)",
  warning: "var(--warning)",
  destructive: "var(--destructive)",
}

type GanttBarProps = Omit<
  React.ComponentProps<"div">,
  "className" | "id" | "onClick"
> & {
  className?: string
  /** Unique within its row. */
  id: string
  /** First day, inclusive. */
  start: Date
  /** Last day, inclusive. Leave it out for a one-day item. */
  end?: Date
  /** The item's name for screen readers; its dates are added to it. */
  label: string
  /**
   * Colour, with the same names as Badge. For another colour, set the
   * `--gantt-bar` variable through `style`.
   */
  variant?: GanttVariant
  /** How far along the item is, from 0 to 100. Fills that part of the bar. */
  progress?: number
  /** Makes the bar a button, such as to open its details. */
  onClick?: () => void
  /**
   * Shown in a tooltip on hover, and on focus when the bar is a button, such
   * as the full name and dates of a bar too short for its text.
   */
  tooltip?: React.ReactNode
}

function GanttBar({
  id,
  start,
  end,
  label,
  variant = "neutral",
  progress,
  onClick,
  tooltip,
  className,
  children,
  ...props
}: GanttBarProps) {
  const { range, hasList, locale, labels } = useGantt("GanttBar")
  const row = useContext(RowContext)
  if (!row) throw new Error("GanttBar must be used inside <GanttRow>.")
  const { lanes } = row

  if (process.env.NODE_ENV !== "production") {
    if (!isValid(start) || (end && !isValid(end))) {
      warnOnce(
        `GanttBar: "${id}" has an invalid date, so it isn't shown. Check the data passed to start and end.`
      )
    } else if (!end) {
      warnOnce(
        `GanttBar: "${id}" has no end, so it's shown as one day. Pass end={start} for a one-day item.`
      )
    } else if (differenceInCalendarDays(end, start) < 0) {
      warnOnce(
        `GanttBar: "${id}" ends before it starts, so it's shown as one day at its start.`
      )
    }
    if (
      progress !== undefined &&
      !(Number.isFinite(progress) && progress >= 0 && progress <= 100)
    ) {
      warnOnce(
        `GanttBar: "${id}" has progress ${progress}, outside 0–100, so it's shown as ${clampPercent(progress)}%.`
      )
    }
  }

  const span = spanOf(range, { start, end })
  if (!span) return null
  const lane = lanes.get(id)
  if (lane === undefined) {
    warnOnce(
      `GanttBar: "${id}" isn't a direct child of its GanttRow (it may be inside another component), so it can't get its own lane and may overlap other bars.`
    )
  }
  const offset = firstDayColumn(hasList) - 1
  const percent = progress === undefined ? undefined : clampPercent(progress)
  const name = joinName([
    label,
    formatDateRange(start, end, locale),
    percent !== undefined && labels.progressLabel(percent),
    span.clippedStart && labels.continuesBeforeLabel,
    span.clippedEnd && labels.continuesAfterLabel,
  ])

  // Padding shrinks with the bar (a percentage of its slot), so short bars
  // in the quarter and year scales keep their true length instead of all
  // growing to the padding's width.
  const barClassName = cn(
    "relative isolate flex h-8 w-full min-w-(--gantt-bar-min) scroll-mt-16 items-center gap-1 overflow-hidden rounded-md bg-(--gantt-bar)/14 px-[clamp(0px,25%,--spacing(2))] text-start font-(weight:--control-font-weight) text-[color:color-mix(in_oklab,var(--gantt-bar)_70%,var(--foreground))] outline-none",
    span.clippedStart && "rounded-s-none ps-1",
    span.clippedEnd && "rounded-e-none pe-1",
    onClick &&
      "cursor-pointer transition-colors hover:bg-(--gantt-bar)/22 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
    hasList && "scroll-ms-(--gantt-list)",
    variants[variant],
    className
  )
  const content = (
    <>
      {percent !== undefined && (
        <span
          data-slot="gantt-bar-progress"
          aria-hidden="true"
          className="absolute inset-y-0 start-0 -z-10 bg-(--gantt-bar)/24"
          style={{
            width: `${progressFill(range, { start, end }, percent) * 100}%`,
          }}
        />
      )}
      {span.clippedStart && (
        <IconChevronLeft
          data-slot="gantt-bar-clip-start"
          aria-hidden="true"
          className="size-3 shrink-0"
        />
      )}
      <span
        data-slot="gantt-bar-text"
        aria-hidden="true"
        className="min-w-0 flex-1 truncate"
      >
        {children}
      </span>
      <span data-slot="gantt-bar-name" className="sr-only">
        {name}
      </span>
      {span.clippedEnd && (
        <IconChevronRight
          data-slot="gantt-bar-clip-end"
          aria-hidden="true"
          className="size-3 shrink-0"
        />
      )}
    </>
  )

  const bar = onClick ? (
    <button
      type="button"
      data-slot="gantt-bar"
      data-variant={variant}
      {...(props as React.ComponentProps<"button">)}
      onClick={onClick}
      className={barClassName}
    >
      {content}
    </button>
  ) : (
    <div
      data-slot="gantt-bar"
      data-variant={variant}
      {...props}
      className={barClassName}
    >
      {content}
    </div>
  )
  const hasTooltip = tooltip != null && tooltip !== false && tooltip !== ""

  return (
    <li
      data-slot="gantt-bar-item"
      className="min-w-0 self-center py-0.5"
      style={{
        gridColumn: `${span.columnStart + offset} / ${span.columnEnd + offset}`,
        gridRow: (lane ?? 0) + 1,
      }}
    >
      {hasTooltip ? (
        <Tooltip>
          <TooltipTrigger render={bar} />
          <TooltipContent>{tooltip}</TooltipContent>
        </Tooltip>
      ) : (
        bar
      )}
    </li>
  )
}

type GanttBaselineProps = {
  className?: string
  style?: React.CSSProperties
  /** First planned day, inclusive. */
  start: Date
  /** Last planned day, inclusive. Leave it out for a one-day plan. */
  end?: Date
  /** Read before the dates, the Gantt's `baselineLabel` by default. */
  label?: string
  /**
   * Colour, with the same names as Badge. For another colour, set the
   * `--gantt-baseline` variable through `style`.
   */
  variant?: GanttVariant
  /**
   * `line` draws the plan in its own track under the bars. `frame` draws it
   * as a dashed outline behind a bar, in that bar's lane.
   */
  appearance?: "line" | "frame"
  /**
   * The `id` of the `GanttBar` this is the plan of. A frame goes in that
   * bar's lane, the first lane without it.
   */
  barId?: string
}

/**
 * The planned dates of a row, as a thin line under its bars, so they can be
 * compared with the actual dates. Put it inside a `GanttRow`.
 */
function GanttBaseline({
  start,
  end,
  label,
  variant = "neutral",
  appearance = "line",
  barId,
  className,
  style,
}: GanttBaselineProps) {
  const { range, hasList, locale, labels } = useGantt("GanttBaseline")
  const row = useContext(RowContext)
  if (!row) throw new Error("GanttBaseline must be used inside <GanttRow>.")
  if (!isValid(start) || (end && !isValid(end))) {
    warnOnce(
      "GanttBaseline: an invalid date was passed, so it isn't shown. Check the data passed to start and end."
    )
  }
  const span = spanOf(range, { start, end })
  if (!span) return null
  const offset = firstDayColumn(hasList) - 1
  const name = joinName([
    label ?? labels.baselineLabel,
    formatDateRange(start, end, locale),
    span.clippedStart && labels.continuesBeforeLabel,
    span.clippedEnd && labels.continuesAfterLabel,
  ])

  const frame = appearance === "frame"
  const barLane = barId === undefined ? undefined : row.lanes.get(barId)
  if (barId !== undefined && barLane === undefined) {
    warnOnce(
      `GanttBaseline: no GanttBar in this row has the id "${barId}", so the plan goes in the first lane.`
    )
  }
  const lane = barLane ?? 0

  return (
    <li
      data-slot="gantt-baseline-item"
      className={cn("min-w-0", frame && "self-center py-0.5")}
      style={{
        gridColumn: `${span.columnStart + offset} / ${span.columnEnd + offset}`,
        gridRow: frame ? lane + 1 : row.laneCount + 1,
      }}
    >
      <div
        data-slot="gantt-baseline"
        data-variant={variant}
        data-appearance={appearance}
        className={cn(
          frame
            ? "h-8 w-full min-w-(--gantt-bar-min) rounded-md border-2 border-dashed border-(--gantt-baseline)/45"
            : "relative h-2 w-full min-w-1 border-x-2 border-(--gantt-baseline)/60 before:absolute before:inset-x-0 before:top-1/2 before:-translate-y-1/2 before:border-t-2 before:border-dashed before:border-(--gantt-baseline)/60",
          span.clippedStart && "rounded-s-none border-s-0",
          span.clippedEnd && "rounded-e-none border-e-0",
          className
        )}
        style={
          {
            "--gantt-baseline": colors[variant],
            ...style,
          } as React.CSSProperties
        }
      />
      <span data-slot="gantt-baseline-name" className="sr-only">
        {name}
      </span>
    </li>
  )
}

type GanttMarkerProps = {
  className?: string
  style?: React.CSSProperties
  /** Unique within the Gantt. */
  id: string
  /** The day it marks. */
  date: Date
  /** Names the marker; its date is added to it. Shown when there are no children. */
  label: string
  /**
   * Colour, with the same names as Badge. For another colour, set the
   * `--gantt-marker` variable through `style`.
   */
  variant?: GanttVariant
  /** Shown in a tooltip on hover and focus, such as the milestones that day. */
  children?: React.ReactNode
}

/**
 * A dated line across all rows, such as a milestone or a release, with a
 * button in the header that shows its details. Put it inside `GanttTimeline`.
 */
function GanttMarker(props: GanttMarkerProps) {
  if (!isValid(props.date)) {
    warnOnce(
      `GanttMarker: "${props.id}" has an invalid date, so it isn't shown.`
    )
  }
  return null
}

type GanttGroupProps = {
  /** The group's heading, such as a project name. Also names its toggle. */
  label: React.ReactNode
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /**
   * The group's own dates, such as a phase's planned dates. The band in the
   * header shows them instead of the span of its bars.
   */
  start?: Date
  /** Last day of the group's own dates, inclusive. */
  end?: Date
  /** `GanttRow`s. */
  children: React.ReactNode
}

/** The span from the earliest bar start to the latest bar end in the rows. */
// Built from each bar's span, so bars with invalid dates are left out the same
// way they are left off the chart.
function groupSpan(range: GanttRange, rows: React.ReactNode) {
  let columnStart = Infinity
  let columnEnd = -Infinity
  for (const row of flatten(rows)) {
    if (!isValidElement<GanttRowProps>(row) || row.type !== GanttRow) continue
    for (const bar of flatten(row.props.children)) {
      if (!isValidElement<GanttBarProps>(bar) || bar.type !== GanttBar) continue
      const span = spanOf(range, bar.props)
      if (!span) continue
      columnStart = Math.min(columnStart, span.columnStart)
      columnEnd = Math.max(columnEnd, span.columnEnd)
    }
  }
  return columnEnd > columnStart ? { columnStart, columnEnd } : null
}

/** A heading over related rows, such as a project, that can be collapsed. */
function GanttGroup({
  label,
  defaultOpen = true,
  open,
  onOpenChange,
  start,
  end,
  children,
}: GanttGroupProps) {
  const { range, hasList, locale } = useGantt("GanttGroup")
  const own = start ? spanOf(range, { start, end }) : null
  const band = hasList ? (start ? own : groupSpan(range, children)) : null
  const datesId = useId()
  const dates =
    start && isValid(start) ? formatDateRange(start, end, locale) : ""
  const offset = firstDayColumn(hasList) - 1

  return (
    <Collapsible
      data-slot="gantt-group"
      render={<li />}
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange}
      className="w-max min-w-full"
    >
      <div
        data-slot="gantt-group-header"
        className={cn("grid border-b border-border bg-muted/40", slideColumns)}
        style={{ gridTemplateColumns: "var(--gantt-columns)" }}
      >
        <div
          data-slot="gantt-group-label"
          className={cn(
            "z-10 flex min-w-0 items-center px-1 py-0.5",
            // A cell spanning every column is as wide as the scroller and
            // can't stick, so without a list only the trigger sticks.
            hasList &&
              "sticky left-0 bg-[color-mix(in_oklab,var(--muted)_40%,var(--card))]",
            hasList && listCell
          )}
          style={{ gridColumn: hasList ? 1 : "1 / -1", gridRow: 1 }}
        >
          <CollapsibleTrigger
            aria-describedby={dates ? datesId : undefined}
            className={cn(
              "w-auto justify-start font-semibold",
              !hasList && "sticky left-1"
            )}
          >
            <IconChevronRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform group-aria-expanded/collapsible-trigger:rotate-90 motion-reduce:transition-none"
            />
            <span className="min-w-0 truncate">{label}</span>
          </CollapsibleTrigger>
          {dates && (
            <span id={datesId} className="sr-only">
              {dates}
            </span>
          )}
        </div>
        {band && (
          <div
            data-slot="gantt-group-band"
            aria-hidden="true"
            className="h-2.5 min-w-(--gantt-bar-min) self-center rounded-t-sm border-x-[3px] border-t-[3px] border-(--gantt-group)/30"
            style={{
              gridColumn: `${band.columnStart + offset} / ${band.columnEnd + offset}`,
              gridRow: 1,
            }}
          />
        )}
      </div>
      {/* The primitive panel, not CollapsibleContent: that wraps its children
          in a padded div, which would break the list. overflow-clip rather
          than hidden, which would unpin the row labels inside. */}
      <CollapsiblePrimitive.Panel
        data-slot="gantt-group-rows"
        render={<ul />}
        className="h-(--collapsible-panel-height) w-max min-w-full overflow-clip transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
      >
        {children}
      </CollapsiblePrimitive.Panel>
    </Collapsible>
  )
}

export {
  Gantt,
  GanttBar,
  GanttBaseline,
  GanttGroup,
  GanttList,
  GanttMarker,
  GanttRow,
  GanttTimeline,
  GanttTodayButton,
  GanttToolbar,
}
export type {
  GanttBarProps,
  GanttBaselineProps,
  GanttGroupProps,
  GanttListColumn,
  GanttListProps,
  GanttMarkerProps,
  GanttProps,
  GanttRowProps,
  GanttTimelineProps,
  GanttTodayButtonProps,
  GanttToolbarProps,
}
