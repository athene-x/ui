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
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import {
  Collapsible,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"
import {
  assignLanes,
  dayCount,
  dayWidths,
  formatDateRange,
  headerRows,
  spanOf,
  type GanttHeaderCell,
  type GanttRange,
  type GanttScale,
} from "@athene-x/ui/lib/gantt"
import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

type GanttLabels = {
  emptyLabel: string
  todayLabel: string
  continuesBeforeLabel: string
  continuesAfterLabel: string
}

type GanttContextValue = {
  range: GanttRange
  days: number
  scale: GanttScale
  locale?: Intl.LocalesArgument
  today: Date | null
  hasList: boolean
  listTitle?: React.ReactNode
  rootRef: React.RefObject<HTMLElement | null>
  labels: GanttLabels
  quarterLabel?: (quarter: number) => string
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

function subscribeNothing() {
  return () => {}
}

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

type GanttProps = Omit<React.ComponentProps<"section">, "className"> & {
  className?: string
  /** First day shown. */
  start: Date
  /** Last day shown, inclusive. */
  end: Date
  /** How wide a day is and how the header groups days. */
  scale?: GanttScale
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
  /**
   * Names a quarter (1–4) in the quarter scale's header, `Q1` by default.
   * Intl has no quarter format, so translated apps pass their own.
   */
  quarterLabel?: (quarter: number) => string
}

/**
 * A timeline of dated items in rows. Scrolls inside itself, up to about 70%
 * of the screen by default; set a height with `className` to change that.
 */
function Gantt({
  start,
  end,
  scale = "day",
  locale,
  today: todayProp,
  label = "Timeline",
  emptyLabel = "No items",
  todayLabel = "Today",
  continuesBeforeLabel = "Starts before this range",
  continuesAfterLabel = "Continues after this range",
  quarterLabel,
  className,
  style,
  children,
  ...props
}: GanttProps) {
  const now = useToday()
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
        quarterLabel,
        rootRef,
        labels: {
          emptyLabel,
          todayLabel,
          continuesBeforeLabel,
          continuesAfterLabel,
        },
      }}
    >
      {toolbar}
      <section
        ref={rootRef}
        data-slot="gantt"
        data-scale={scale}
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
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "[container-type:inline-size] relative max-h-[min(70dvh,40rem)] overflow-auto overscroll-contain rounded-lg border-(length:--surface-border-width) border-border bg-card text-sm text-card-foreground shadow-(--surface-shadow) [--gantt-lane:--spacing(9)] [--gantt-list:min(16rem,40cqi)]",
          className
        )}
      >
        {toolbar ? parts.filter((child) => child !== toolbar) : children}
      </section>
    </GanttContext.Provider>
  )
}

type GanttListProps = {
  /** Heading above the row labels. */
  title?: React.ReactNode
}

/**
 * Adds a list of row labels on the left that stays put while the timeline
 * scrolls sideways. Leave it out to show the timeline alone.
 */
function GanttList(_props: GanttListProps) {
  return null
}

function GanttHeader() {
  const { range, days, scale, locale, hasList, listTitle, quarterLabel } =
    useGantt("GanttTimeline")
  const [periods, units] = headerRows(range, scale, locale, { quarterLabel })
  const first = firstDayColumn(hasList)

  return (
    <div
      data-slot="gantt-header"
      aria-hidden="true"
      className="sticky top-0 z-20 grid w-max min-w-full border-b border-border bg-card text-xs text-muted-foreground"
      style={{
        gridTemplateColumns: "var(--gantt-columns)",
        gridTemplateRows: "repeat(2, minmax(1.5rem, auto))",
      }}
    >
      {hasList && (
        <div
          data-slot="gantt-corner"
          className="sticky left-0 z-10 flex items-end border-e border-border bg-card px-3 py-2 text-sm font-semibold text-foreground"
          style={{ gridColumn: 1, gridRow: "1 / span 2" }}
        >
          {listTitle}
        </div>
      )}
      {days > 0 &&
        placeCells(periods, first).map((cell) => (
          <div
            key={cell.key}
            data-slot="gantt-period"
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
              className="sticky inline-block px-2"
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
            data-weekend={cell.weekend || undefined}
            className="content-center truncate border-s border-border py-1 text-center data-weekend:bg-muted/60"
            style={{
              gridColumn: `${cell.column} / span ${cell.span}`,
              // The year scale has no top row, so its cells fill both and
              // the header keeps the same height in every scale.
              gridRow: periods.length > 0 ? 2 : "1 / span 2",
            }}
          >
            {cell.label}
          </div>
        ))}
    </div>
  )
}

function GanttBackdrop() {
  const { range, days, scale, today, hasList, labels } =
    useGantt("GanttTimeline")
  const first = firstDayColumn(hasList)
  const [, units] = headerRows(range, scale)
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
          .filter((cell) => cell.weekend)
          .map((cell) => (
            <div
              key={cell.key}
              className="bg-muted/50"
              style={{
                gridColumn: `${cell.column} / span ${cell.span}`,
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

/** The header and the rows. Put `GanttRow`s and `GanttGroup`s inside. */
function GanttTimeline({ className, children, ...props }: GanttTimelineProps) {
  const { days, labels } = useGantt("GanttTimeline")
  // toArray drops null and false, so `{loading ? null : rows}` counts as empty.
  const empty = days === 0 || Children.toArray(children).length === 0

  return (
    <div
      data-slot="gantt-timeline"
      {...props}
      className={cn("w-max min-w-full", className)}
    >
      <GanttHeader />
      {empty ? (
        <p
          data-slot="gantt-empty"
          className="sticky left-0 w-(--gantt-viewport,100cqi) px-6 py-10 text-center text-muted-foreground"
        >
          {labels.emptyLabel}
        </p>
      ) : (
        <div className="relative">
          <GanttBackdrop />
          <ul data-slot="gantt-rows" className="relative">
            {children}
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

const RowContext = createContext<Map<string, number> | null>(null)

type GanttRowProps = Omit<React.ComponentProps<"li">, "className" | "id"> & {
  className?: string
  /** Unique within the Gantt. */
  id: string
  /** Shown in the `GanttList`. Without a list it only names the row. */
  label: React.ReactNode
  /** Names the row for screen readers when `label` isn't plain text. */
  textLabel?: string
}

/**
 * One row of the timeline. Put one `GanttBar` in it for a task view, or
 * several for a person's workload: bars that share a day stack into lanes.
 */
function GanttRow({
  id,
  label,
  textLabel,
  className,
  style,
  children,
  ...props
}: GanttRowProps) {
  const { range, hasList } = useGantt("GanttRow")
  const name = textLabel ?? (typeof label === "string" ? label : undefined)
  const bars = flatten(children).filter(
    (child): child is React.ReactElement<GanttBarProps> =>
      isValidElement(child) && child.type === GanttBar
  )
  const lanes = assignLanes(
    bars
      .filter((bar) => spanOf(range, bar.props) !== null)
      .map((bar) => ({
        id: bar.props.id,
        start: bar.props.start,
        end: bar.props.end,
      }))
  )
  const laneCount = Math.max(...lanes.values(), 0) + 1
  // With a list, the label scrolls the timeline to the row's first bar.
  const jumpable = hasList && lanes.size > 0

  return (
    <RowContext.Provider value={lanes}>
      <li
        data-slot="gantt-row"
        data-row-id={id}
        {...props}
        className={cn(
          "grid w-max min-w-full border-b border-border last:border-b-0",
          className
        )}
        style={{
          gridTemplateColumns: "var(--gantt-columns)",
          gridTemplateRows: `repeat(${laneCount}, var(--gantt-lane))`,
          ...style,
        }}
      >
        {/* Real text rather than aria-label, which screen readers in browse
            mode often skip on list items. A jump button names the row
            itself. */}
        {name && !jumpable && (
          <span data-slot="gantt-row-name" className="sr-only">
            {name}
          </span>
        )}
        {hasList && (
          <div
            data-slot="gantt-row-label"
            aria-hidden={name && !jumpable ? true : undefined}
            className={cn(
              "sticky left-0 z-10 flex min-w-0 items-center gap-2 border-e border-border bg-card",
              jumpable ? "px-1.5" : "px-3"
            )}
            style={{ gridColumn: 1, gridRow: "1 / -1" }}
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
        )}
        <ul className="contents">{children}</ul>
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
  /** Colour, with the same names as Badge. */
  variant?: keyof typeof variants
  /** Makes the bar a button, such as to open its details. */
  onClick?: () => void
}

function GanttBar({
  id,
  start,
  end,
  label,
  variant = "neutral",
  onClick,
  className,
  children,
  ...props
}: GanttBarProps) {
  const { range, hasList, locale, labels } = useGantt("GanttBar")
  const lanes = useContext(RowContext)
  if (!lanes) throw new Error("GanttBar must be used inside <GanttRow>.")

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
  const name = [
    label,
    formatDateRange(start, end, locale),
    span.clippedStart && labels.continuesBeforeLabel,
    span.clippedEnd && labels.continuesAfterLabel,
  ]
    .filter(Boolean)
    .join(", ")

  // Padding shrinks with the bar (a percentage of its slot), so short bars
  // in the quarter and year scales keep their true length instead of all
  // growing to the padding's width.
  const barClassName = cn(
    "flex h-8 w-full min-w-2 scroll-mt-16 items-center gap-1 rounded-md bg-(--gantt-bar)/14 px-[clamp(0px,25%,--spacing(2))] text-start font-(weight:--control-font-weight) text-[color:color-mix(in_oklab,var(--gantt-bar)_70%,var(--foreground))] outline-none",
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

  return (
    <li
      data-slot="gantt-bar-item"
      className="min-w-0 self-center py-0.5"
      style={{
        gridColumn: `${span.columnStart + offset} / ${span.columnEnd + offset}`,
        gridRow: (lane ?? 0) + 1,
      }}
    >
      {onClick ? (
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
      )}
    </li>
  )
}

type GanttGroupProps = {
  /** The group's heading, such as a project name. Also names its toggle. */
  label: React.ReactNode
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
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
  children,
}: GanttGroupProps) {
  const { range, hasList } = useGantt("GanttGroup")
  const band = hasList ? groupSpan(range, children) : null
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
        className="grid border-b border-border bg-muted/40"
        style={{ gridTemplateColumns: "var(--gantt-columns)" }}
      >
        <div
          className={cn(
            "z-10 flex min-w-0 items-center px-1 py-0.5",
            // A cell spanning every column is as wide as the scroller and
            // can't stick, so without a list only the trigger sticks.
            hasList &&
              "sticky left-0 bg-[color-mix(in_oklab,var(--muted)_40%,var(--card))]"
          )}
          style={{ gridColumn: hasList ? 1 : "1 / -1", gridRow: 1 }}
        >
          <CollapsibleTrigger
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
        </div>
        {band && (
          <div
            data-slot="gantt-group-band"
            aria-hidden="true"
            className="h-2 self-center rounded-full bg-foreground/20"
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
  GanttGroup,
  GanttList,
  GanttRow,
  GanttTimeline,
  GanttTodayButton,
  GanttToolbar,
}
export type {
  GanttBarProps,
  GanttGroupProps,
  GanttListProps,
  GanttProps,
  GanttRowProps,
  GanttTimelineProps,
  GanttTodayButtonProps,
  GanttToolbarProps,
}
