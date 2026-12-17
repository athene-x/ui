/**
 * Date maths for Gantt, kept out of the client component so server code can
 * use it too. Dates are compared by calendar day in local time, and an
 * item's `end` is inclusive.
 */
import {
  addDays,
  differenceInCalendarDays,
  format,
  getDay,
  getQuarter,
  isValid,
  startOfDay,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
} from "date-fns"

type GanttScale = "day" | "week" | "month" | "quarter" | "year"

type GanttPeriod = "week" | "month" | "quarter" | "year"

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
  /** One of the `nonWorkingDays`, such as a public holiday. */
  nonWorking?: boolean
  /** The day off's name, when it was given one. */
  nonWorkingLabel?: string
  /** The day's short weekday name, in the day scale only. */
  weekday?: string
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

/** A progress value as a whole percent from 0 to 100; 0 when it isn't a number. */
function clampPercent(progress: number) {
  return Number.isFinite(progress)
    ? Math.round(Math.min(Math.max(progress, 0), 100))
    : 0
}

/**
 * Whether a row is in the scroller's view or within `margin` of it, one
 * view height by default. Both are top and bottom edges on the same axis.
 */
function nearView(
  row: { top: number; bottom: number },
  view: { top: number; bottom: number },
  margin = view.bottom - view.top
) {
  return row.bottom >= view.top - margin && row.top <= view.bottom + margin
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
 * another, taking earlier and then longer items first. `minDays` is how
 * many days the shortest bar is drawn across, so bars widened to a minimum
 * width don't overlap the next one. `from` is the first day drawn: a bar
 * that starts earlier is clipped there, so its minimum width counts from
 * that day, not from its real start.
 */
function assignLanes(
  items: { id: string; start: Date; end?: Date }[],
  minDays = 1,
  from?: Date
) {
  const drawnEnd = (item: { start: Date; end?: Date }) => {
    const end = endOf(item)
    const drawnStart =
      from && differenceInCalendarDays(item.start, from) < 0 ? from : item.start
    const shortest = addDays(drawnStart, Math.max(minDays, 1) - 1)
    return end < shortest ? shortest : end
  }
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
    laneEnds[lane] = drawnEnd(item)
    lanes.set(item.id, lane)
  }
  return lanes
}

type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** A day off, alone or with a name such as a public holiday's. */
type GanttDayOff = Date | { date: Date; label?: string }

function byMonth(day: Date) {
  return format(day, "yyyy-MM")
}

function byQuarter(day: Date) {
  return `${format(day, "yyyy")}-Q${getQuarter(day)}`
}

function byYear(day: Date) {
  return format(day, "yyyy")
}

function byDay(day: Date) {
  return format(day, "yyyy-MM-dd")
}

function groupDays(
  range: GanttRange,
  keyOf: (day: Date) => string,
  labelOf: (day: Date) => string,
  extra?: (day: Date) => Partial<GanttHeaderCell>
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
        ...extra?.(day),
      })
    }
  }
  return cells
}

type HeaderOptions = {
  /** Names a quarter (1–4). Intl has no quarter format, so it's a function. */
  quarterLabel?: (quarter: number) => string
  /** The top row's unit, the next unit up from the scale's by default. */
  period?: GanttPeriod
  /** Names a top-row cell from its unit and the unit's first day. */
  periodLabel?: (unit: GanttPeriod, start: Date) => string
  /** First day of the week, 0 for Sunday. Monday by default. */
  weekStartsOn?: WeekDay
  /** Days of the week that are off, 0 for Sunday. Saturday and Sunday by default. */
  weekendDays?: WeekDay[]
  /** Days off besides weekends, such as public holidays. */
  nonWorkingDays?: GanttDayOff[]
  /** How weekday names are written in the day scale. */
  weekdayFormat?: "short" | "narrow"
}

function defaultQuarterLabel(quarter: number) {
  return `Q${quarter}`
}

const defaultPeriods: Record<GanttScale, GanttPeriod | null> = {
  day: "month",
  week: "month",
  month: "year",
  quarter: "year",
  year: null,
}

function daysOffByKey(days: GanttDayOff[]) {
  const byKey = new Map<string, string | undefined>()
  for (const entry of days) {
    const { date, label } = entry instanceof Date ? { date: entry } : entry
    if (isValid(date)) byKey.set(byDay(date), label)
  }
  return byKey
}

/**
 * The two header rows. The bottom row is the scale's unit (days, weeks,
 * months, quarters or years) and the top row is `period`, or the next unit
 * up by default. The year scale has no top row unless `period` is given.
 * Each row's spans add up to the days in the range.
 */
function headerRows(
  range: GanttRange,
  scale: GanttScale,
  locale?: Intl.LocalesArgument,
  {
    quarterLabel = defaultQuarterLabel,
    period,
    periodLabel,
    weekStartsOn = 1,
    weekendDays = [0, 6],
    nonWorkingDays = [],
    weekdayFormat = "short",
  }: HeaderOptions = {}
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
  const weekOf = (day: Date) => startOfWeek(day, { weekStartsOn })
  const byWeek = (day: Date) => byDay(weekOf(day))

  const units: Record<
    GanttPeriod,
    {
      key: (day: Date) => string
      start: (day: Date) => Date
      label: (start: Date) => string
    }
  > = {
    week: {
      key: byWeek,
      start: weekOf,
      label: (start) =>
        plainSpaces(dayMonth.formatRange(start, addDays(start, 6))),
    },
    month: {
      key: byMonth,
      start: startOfMonth,
      label: (start) => monthYear.format(start),
    },
    quarter: {
      key: byQuarter,
      start: startOfQuarter,
      label: (start) =>
        `${quarterLabel(getQuarter(start))} ${year.format(start)}`,
    },
    year: {
      key: byYear,
      start: startOfYear,
      label: (start) => year.format(start),
    },
  }

  const topRow = (unit: GanttPeriod | null) => {
    if (!unit) return []
    const { key, start, label } = units[unit]
    return groupDays(range, key, (day) =>
      periodLabel ? periodLabel(unit, start(day)) : label(start(day))
    )
  }

  const bottomRow = () => {
    switch (scale) {
      case "day": {
        const weekday = new Intl.DateTimeFormat(locale, {
          weekday: weekdayFormat,
        })
        const daysOff = daysOffByKey(nonWorkingDays)
        return groupDays(
          range,
          byDay,
          (day) => dayOfMonth.format(day),
          (day) => {
            const off = daysOff.has(byDay(day))
            const label = daysOff.get(byDay(day))
            return {
              weekday: weekday.format(day),
              ...(weekendDays.includes(getDay(day) as WeekDay) && {
                weekend: true,
              }),
              ...(off && { nonWorking: true }),
              ...(label && { nonWorkingLabel: label }),
            }
          }
        )
      }
      case "week":
        return groupDays(range, byWeek, (day) => dayMonth.format(day))
      case "month":
        return groupDays(range, byMonth, (day) => shortMonth.format(day))
      case "quarter":
        return groupDays(range, byQuarter, (day) =>
          quarterLabel(getQuarter(day))
        )
      case "year":
        return groupDays(range, byYear, (day) => year.format(day))
    }
  }

  return [topRow(period ?? defaultPeriods[scale]), bottomRow()]
}

/**
 * Intl's ranges put thin spaces around the dash in Node but plain ones in
 * browsers, so server-rendered text would not match the client's when it
 * hydrates. Both get plain spaces.
 */
function plainSpaces(text: string) {
  return text.replace(/[\u2009\u202f]/g, " ")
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
    : plainSpaces(formatter.formatRange(start, last))
}

export {
  assignLanes,
  clampPercent,
  dayCount,
  dayWidths,
  formatDateRange,
  headerRows,
  nearView,
  progressFill,
  spanOf,
}
export type {
  GanttDayOff,
  GanttHeaderCell,
  GanttPeriod,
  GanttRange,
  GanttScale,
  GanttSpan,
  HeaderOptions,
  WeekDay,
}
