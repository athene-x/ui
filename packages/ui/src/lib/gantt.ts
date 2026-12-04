/**
 * Date maths for Gantt, kept out of the client component so server code can
 * use it too. Dates are compared by calendar day in local time, and an
 * item's `end` is inclusive.
 */
import {
  addDays,
  differenceInCalendarDays,
  format,
  getQuarter,
  isValid,
  isWeekend,
  startOfDay,
  startOfWeek,
} from "date-fns"

type GanttScale = "day" | "week" | "month" | "quarter" | "year"

/** Pixels per day in each scale. Override with the `--gantt-day` variable. */
const dayWidths: Record<GanttScale, number> = {
  day: 40,
  week: 16,
  month: 4,
  quarter: 1.5,
  year: 0.5,
}

type GanttRange = { start: Date; end: Date }

/** 1-based grid lines relative to the first day; `columnEnd` is exclusive. */
type GanttSpan = {
  columnStart: number
  columnEnd: number
  clippedStart: boolean
  clippedEnd: boolean
}

type GanttHeaderCell = {
  key: string
  label: string
  span: number
  weekend?: boolean
}

/** Days in the range, counting both ends. 0 when `end` is before `start`. */
function dayCount(range: GanttRange) {
  if (!isValid(range.start) || !isValid(range.end)) return 0
  return Math.max(differenceInCalendarDays(range.end, range.start) + 1, 0)
}

// A missing or invalid end, or one before the start, is shown as one day.
function endOf(item: { start: Date; end?: Date }) {
  return item.end &&
    isValid(item.end) &&
    differenceInCalendarDays(item.end, item.start) >= 0
    ? item.end
    : item.start
}

/** Where an item sits on the grid, or null when it's entirely outside. */
function spanOf(
  range: GanttRange,
  item: { start: Date; end?: Date }
): GanttSpan | null {
  const days = dayCount(range)
  // An invalid start (such as new Date(undefined) from bad API data) would
  // otherwise throw in Intl or write NaN into the grid.
  if (!isValid(item.start)) return null
  const first = differenceInCalendarDays(item.start, range.start)
  const last = differenceInCalendarDays(endOf(item), range.start)
  if (days === 0 || last < 0 || first >= days) return null
  return {
    columnStart: Math.max(first, 0) + 1,
    columnEnd: Math.min(last, days - 1) + 2,
    clippedStart: first < 0,
    clippedEnd: last >= days,
  }
}

/**
 * How much of the shown part of an item is done, from 0 to 1. Progress
 * counts across the whole item, so a bar clipped at the range's start shows
 * only the part of its progress that falls inside the range.
 */
function progressFill(
  range: GanttRange,
  item: { start: Date; end?: Date },
  progress: number
) {
  const span = spanOf(range, item)
  if (!span || !Number.isFinite(progress)) return 0
  const total = differenceInCalendarDays(endOf(item), item.start) + 1
  const done = (total * Math.min(Math.max(progress, 0), 100)) / 100
  const hiddenBefore = Math.max(
    differenceInCalendarDays(range.start, item.start),
    0
  )
  const shown = span.columnEnd - span.columnStart
  return Math.min(Math.max(done - hiddenBefore, 0), shown) / shown
}

/**
 * Puts each item in the lowest lane where it doesn't share a day with
 * another, taking earlier and then longer items first.
 */
function assignLanes(items: { id: string; start: Date; end?: Date }[]) {
  // Sorts a copy. toSorted() needs ES2023, and the shared tsconfig is ES2022.
  // oxlint-disable-next-line unicorn/no-array-sort
  const sorted = [...items].sort(
    (a, b) =>
      differenceInCalendarDays(a.start, b.start) ||
      differenceInCalendarDays(endOf(b), endOf(a))
  )
  const laneEnds: Date[] = []
  const lanes = new Map<string, number>()
  for (const item of sorted) {
    let lane = laneEnds.findIndex(
      (end) => differenceInCalendarDays(item.start, end) > 0
    )
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = endOf(item)
    lanes.set(item.id, lane)
  }
  return lanes
}

function byMonth(day: Date) {
  return format(day, "yyyy-MM")
}

function groupDays(
  range: GanttRange,
  keyOf: (day: Date) => string,
  labelOf: (day: Date) => string,
  weekendFlag = false
) {
  const cells: GanttHeaderCell[] = []
  const start = startOfDay(range.start)
  for (let index = 0; index < dayCount(range); index++) {
    const day = addDays(start, index)
    const key = keyOf(day)
    const last = cells.at(-1)
    if (last?.key === key) {
      last.span++
    } else {
      cells.push({
        key,
        label: labelOf(day),
        span: 1,
        ...(weekendFlag && isWeekend(day) ? { weekend: true } : {}),
      })
    }
  }
  return cells
}

type HeaderOptions = {
  /** Names a quarter (1–4). Intl has no quarter format, so it's a function. */
  quarterLabel?: (quarter: number) => string
}

function defaultQuarterLabel(quarter: number) {
  return `Q${quarter}`
}

/**
 * The two header rows. The bottom row is the scale's unit (days, weeks
 * starting Monday, months, quarters or years) and the top row is the next
 * unit up. The year scale has no top row. Each row's spans add up to the
 * days in the range.
 */
function headerRows(
  range: GanttRange,
  scale: GanttScale,
  locale?: Intl.LocalesArgument,
  { quarterLabel = defaultQuarterLabel }: HeaderOptions = {}
): [GanttHeaderCell[], GanttHeaderCell[]] {
  const monthYear = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  })
  const year = new Intl.DateTimeFormat(locale, { year: "numeric" })
  const shortMonth = new Intl.DateTimeFormat(locale, { month: "short" })
  const dayMonth = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
  })
  const dayOfMonth = new Intl.DateTimeFormat(locale, { day: "numeric" })

  const years = () =>
    groupDays(
      range,
      (day) => format(day, "yyyy"),
      (day) => year.format(day)
    )

  if (scale === "year") return [[], years()]
  if (scale === "quarter") {
    return [
      years(),
      groupDays(
        range,
        (day) => `${format(day, "yyyy")}-Q${getQuarter(day)}`,
        (day) => quarterLabel(getQuarter(day))
      ),
    ]
  }
  if (scale === "month") {
    return [years(), groupDays(range, byMonth, (day) => shortMonth.format(day))]
  }
  const top = groupDays(range, byMonth, (day) => monthYear.format(day))
  if (scale === "week") {
    return [
      top,
      groupDays(
        range,
        (day) => format(startOfWeek(day, { weekStartsOn: 1 }), "yyyy-MM-dd"),
        (day) => dayMonth.format(day)
      ),
    ]
  }
  return [
    top,
    groupDays(
      range,
      (day) => format(day, "yyyy-MM-dd"),
      (day) => dayOfMonth.format(day),
      true
    ),
  ]
}

/** "3–5 Dec 2026", or one date when the item is a single day. */
function formatDateRange(
  start: Date,
  end: Date | undefined,
  locale?: Intl.LocalesArgument
) {
  if (!isValid(start)) return ""
  const formatter = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
  const last = endOf({ start, end })
  return differenceInCalendarDays(last, start) === 0
    ? formatter.format(start)
    : formatter.formatRange(start, last)
}

export {
  assignLanes,
  dayCount,
  dayWidths,
  formatDateRange,
  headerRows,
  progressFill,
  spanOf,
}
export type {
  GanttHeaderCell,
  GanttRange,
  GanttScale,
  GanttSpan,
  HeaderOptions,
}
