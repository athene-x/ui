import assert from "node:assert/strict"
import { test } from "node:test"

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
} from "../src/lib/gantt.ts"

const dec = (day: number, hour = 0) => new Date(2026, 11, day, hour)
const range = { start: dec(1), end: dec(31) }

test("assignLanes keeps bars widened past their days in their own lane", () => {
  const items = [
    { id: "a", start: dec(3) },
    { id: "b", start: dec(4) },
    { id: "c", start: dec(9) },
  ]
  assert.deepEqual([...assignLanes(items).values()], [0, 0, 0])
  const widened = assignLanes(items, 3)
  assert.equal(widened.get("a"), 0)
  assert.equal(widened.get("b"), 1)
  assert.equal(widened.get("c"), 0)
})

test("assignLanes counts a clipped bar's minimum width from the first day drawn", () => {
  // "a" starts before the range and ends on its first day, so it is drawn
  // from Dec 1 and widened to three days, Dec 1 to Dec 3.
  const items = [
    { id: "a", start: new Date(2026, 10, 20), end: dec(1) },
    { id: "b", start: dec(2) },
  ]
  assert.equal(assignLanes(items, 3, range.start).get("b"), 1)
  // Without the range's start, "a" looks long finished by Dec 2.
  assert.equal(assignLanes(items, 3).get("b"), 0)
  // A bar inside the range is unchanged.
  assert.equal(
    assignLanes(
      [
        { id: "c", start: dec(3) },
        { id: "d", start: dec(4) },
      ],
      3,
      range.start
    ).get("d"),
    1
  )
})

test("weekStartsOn moves where weeks begin", () => {
  const [, monday] = headerRows(range, "week", "en")
  const [, sunday] = headerRows(range, "week", "en", { weekStartsOn: 0 })
  assert.equal(monday[0]!.span, 6)
  assert.equal(sunday[0]!.span, 5)
  assert.equal(total(sunday), 31)
})

test("weekendDays, named days off, weekday format and periodLabel", () => {
  const [months, days] = headerRows(range, "day", "en", {
    weekendDays: [5, 6],
    nonWorkingDays: [{ date: dec(25), label: "Christmas" }, dec(31)],
    weekdayFormat: "narrow",
    periodLabel: (unit, start) => `${unit} ${start.getMonth() + 1}`,
  })
  assert.equal(days[3]!.weekend, true)
  assert.equal(days[5]!.weekend, undefined)
  assert.equal(days[24]!.nonWorkingLabel, "Christmas")
  assert.equal(days[30]!.nonWorking, true)
  assert.equal(days[30]!.nonWorkingLabel, undefined)
  assert.equal(
    days[0]!.weekday,
    new Intl.DateTimeFormat("en", { weekday: "narrow" }).format(dec(1))
  )
  assert.equal(months[0]!.label, "month 12")
})

test("dayCount is inclusive and never negative", () => {
  assert.equal(dayCount({ start: dec(3), end: dec(5) }), 3)
  assert.equal(dayCount({ start: dec(5), end: dec(3) }), 0)
})

test("spanOf places items by calendar day, ignoring the time of day", () => {
  assert.deepEqual(spanOf(range, { start: dec(3, 23), end: dec(5, 1) }), {
    columnStart: 3,
    columnEnd: 6,
    clippedStart: false,
    clippedEnd: false,
  })
})

test("spanOf clips at the edges and drops items outside", () => {
  assert.deepEqual(
    spanOf(range, { start: new Date(2026, 10, 28), end: dec(2) }),
    { columnStart: 1, columnEnd: 3, clippedStart: true, clippedEnd: false }
  )
  assert.equal(
    spanOf(range, { start: new Date(2027, 0, 2), end: new Date(2027, 0, 4) }),
    null
  )
})

test("spanOf treats a missing or earlier end as one day", () => {
  assert.equal(spanOf(range, { start: dec(4) })?.columnEnd, 5)
  assert.equal(spanOf(range, { start: dec(4), end: dec(2) })?.columnEnd, 5)
})

test("assignLanes shares a lane back to back and splits on a shared day", () => {
  const lanes = assignLanes([
    { id: "a", start: dec(1), end: dec(5) },
    { id: "b", start: dec(6), end: dec(8) },
    { id: "c", start: dec(5), end: dec(7) },
  ])
  assert.deepEqual([lanes.get("a"), lanes.get("b"), lanes.get("c")], [0, 0, 1])
})

function total(cells: { span: number }[]) {
  return cells.reduce((sum, cell) => sum + cell.span, 0)
}

test("day scale: weekday names and non-working days", () => {
  const [, days] = headerRows(range, "day", "en", {
    nonWorkingDays: [dec(10), new Date(Number.NaN)],
  })
  const thursday = new Intl.DateTimeFormat("en", { weekday: "short" }).format(
    dec(10)
  )
  assert.equal(days[9]!.weekday, thursday)
  assert.equal(days[9]!.nonWorking, true)
  assert.equal(days.filter((cell) => cell.nonWorking).length, 1)
  const [, weeks] = headerRows(range, "week", "en", {
    nonWorkingDays: [dec(10)],
  })
  assert.equal(
    weeks.some((cell) => cell.nonWorking || cell.weekday),
    false
  )
})

test("headerRows spans add up to the range in every scale", () => {
  for (const scale of ["day", "week", "month"] as const) {
    const [top, bottom] = headerRows(range, scale, "en")
    assert.equal(total(top), 31, `${scale} top`)
    assert.equal(total(bottom), 31, `${scale} bottom`)
  }
  const [, days] = headerRows(range, "day", "en")
  assert.equal(days.filter((cell) => cell.weekend).length, 8)
})

test("Thai headers and ranges use Buddhist-era years", () => {
  const [months] = headerRows(range, "day", "th")
  assert.match(months[0]!.label, /2569/)
  assert.equal(
    formatDateRange(dec(3), dec(5), "th"),
    new Intl.DateTimeFormat("th", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).formatRange(dec(3), dec(5))
  )
})

test("invalid dates are treated as out of range instead of throwing", () => {
  const invalid = new Date("not a date")
  assert.equal(spanOf(range, { start: invalid, end: dec(3) }), null)
  assert.equal(spanOf(range, { start: dec(3), end: invalid })?.columnEnd, 4)
  assert.equal(dayCount({ start: invalid, end: dec(3) }), 0)
  assert.equal(formatDateRange(invalid, dec(3), "en"), "")
})

test("quarter scale: years over quarters, with a translatable quarter name", () => {
  const span = { start: new Date(2026, 9, 1), end: new Date(2027, 2, 31) }
  const [years, quarters] = headerRows(span, "quarter", "en")
  assert.deepEqual(
    years.map((cell) => cell.label),
    ["2026", "2027"]
  )
  assert.deepEqual(
    quarters.map((cell) => cell.label),
    ["Q4", "Q1"]
  )
  assert.equal(total(quarters), dayCount(span))
  const [, thai] = headerRows(span, "quarter", "th", {
    quarterLabel: (quarter) => `ไตรมาส ${quarter}`,
  })
  assert.deepEqual(
    thai.map((cell) => cell.label),
    ["ไตรมาส 4", "ไตรมาส 1"]
  )
})

test("period picks the top row's unit in any scale", () => {
  const span = { start: new Date(2026, 10, 30), end: new Date(2027, 0, 10) }
  const [weeks, days] = headerRows(span, "day", "en", { period: "week" })
  assert.equal(weeks[0]!.span, 7)
  // Plain spaces around the dash, as in the browser: Node's ICU writes
  // thin spaces, and the server's text has to match the client's.
  assert.equal(weeks[0]!.label, "Nov 30 – Dec 6")
  assert.equal(total(weeks), total(days))
  const [quarters] = headerRows(span, "month", "en", { period: "quarter" })
  assert.deepEqual(
    quarters.map((cell) => cell.label),
    ["Q4 2026", "Q1 2027"]
  )
  const [years] = headerRows(span, "year", "en", { period: "year" })
  assert.deepEqual(
    years.map((cell) => cell.label),
    ["2026", "2027"]
  )
})

test("year scale: one header row of years", () => {
  const span = { start: new Date(2025, 6, 1), end: new Date(2027, 5, 30) }
  const [top, years] = headerRows(span, "year", "th")
  assert.equal(top.length, 0)
  const thaiYear = new Intl.DateTimeFormat("th", { year: "numeric" })
  assert.deepEqual(
    years.map((cell) => cell.label),
    [2025, 2026, 2027].map((year) => thaiYear.format(new Date(year, 0, 1)))
  )
  assert.match(years[0]!.label, /2568/)
  assert.equal(total(years), dayCount(span))
})

test("dayWidths covers every scale", () => {
  assert.deepEqual(dayWidths, {
    day: 40,
    week: 16,
    month: 4,
    quarter: 1.5,
    year: 0.5,
  })
})

test("clampPercent rounds into 0–100 and turns non-numbers into 0", () => {
  assert.equal(clampPercent(40.4), 40)
  assert.equal(clampPercent(40.5), 41)
  assert.equal(clampPercent(-5), 0)
  assert.equal(clampPercent(140), 100)
  assert.equal(clampPercent(Number.NaN), 0)
  assert.equal(clampPercent(Number.POSITIVE_INFINITY), 0)
})

test("progressFill is the done share of the whole item", () => {
  const item = { start: dec(1), end: dec(10) }
  assert.equal(progressFill(range, item, 0), 0)
  assert.equal(progressFill(range, item, 50), 0.5)
  assert.equal(progressFill(range, item, 100), 1)
  assert.equal(progressFill(range, item, 250), 1)
  assert.equal(progressFill(range, item, -10), 0)
  assert.equal(progressFill(range, item, Number.NaN), 0)
  assert.equal(progressFill(range, { start: dec(4) }, 50), 0.5)
})

test("progressFill counts only the progress inside the range", () => {
  const item = { start: dec(1), end: dec(10) }
  const late = { start: dec(6), end: dec(31) }
  // Five of ten days are hidden: 40% done is all before the range.
  assert.equal(progressFill(late, item, 40), 0)
  assert.equal(progressFill(late, item, 80), 3 / 5)
  assert.equal(progressFill(late, item, 100), 1)
  const early = { start: dec(1), end: dec(5) }
  // Clipped at the end: the five shown days are done at 50%.
  assert.equal(progressFill(early, item, 20), 2 / 5)
  assert.equal(progressFill(early, item, 50), 1)
  assert.equal(progressFill(early, item, 90), 1)
  assert.equal(progressFill(range, { start: new Date(2027, 0, 5) }, 50), 0)
  assert.equal(progressFill(range, { start: new Date(Number.NaN) }, 50), 0)
})

test("nearView keeps rows within a view height of the view", () => {
  const view = { top: 100, bottom: 300 }
  assert.equal(nearView({ top: 150, bottom: 190 }, view), true)
  assert.equal(nearView({ top: -100, bottom: -100 }, view), true)
  assert.equal(nearView({ top: -140, bottom: -101 }, view), false)
  assert.equal(nearView({ top: 500, bottom: 540 }, view), true)
  assert.equal(nearView({ top: 501, bottom: 540 }, view), false)
  assert.equal(nearView({ top: 80, bottom: 120 }, view), true)
})

test("nearView takes its own margin", () => {
  const view = { top: 100, bottom: 300 }
  assert.equal(nearView({ top: 301, bottom: 340 }, view, 0), false)
  assert.equal(nearView({ top: 300, bottom: 340 }, view, 0), true)
  assert.equal(nearView({ top: 340, bottom: 380 }, view, 40), true)
  assert.equal(nearView({ top: 20, bottom: 59 }, view, 40), false)
})

test("assignLanes puts the earlier, then the longer item first", () => {
  const lanes = assignLanes([
    { id: "short", start: dec(2), end: dec(3) },
    { id: "long", start: dec(2), end: dec(9) },
    { id: "early", start: dec(1), end: dec(2) },
    { id: "after", start: dec(4), end: dec(5) },
  ])
  assert.equal(lanes.get("early"), 0)
  assert.equal(lanes.get("long"), 1)
  assert.equal(lanes.get("short"), 2)
  assert.equal(lanes.get("after"), 0)
  assert.equal(assignLanes([]).size, 0)
})

test("formatDateRange writes one day, a range, and nothing for a bad date", () => {
  const one = formatDateRange(dec(3), undefined, "en")
  assert.equal(one, "Dec 3, 2026")
  assert.equal(formatDateRange(dec(3), dec(3, 15), "en"), one)
  assert.equal(formatDateRange(dec(3), dec(1), "en"), one)
  // Plain spaces around the dash in every runtime (Node writes thin ones).
  assert.equal(formatDateRange(dec(3), dec(5), "en"), "Dec 3 – 5, 2026")
  assert.doesNotMatch(
    formatDateRange(dec(3), new Date(2027, 0, 5), "en"),
    /[\u2009\u202f]/
  )
  assert.equal(formatDateRange(new Date(Number.NaN), dec(5), "en"), "")
})

test("days off skip invalid dates and keep the last label for a day", () => {
  const [, days] = headerRows({ start: dec(1), end: dec(3) }, "day", "en", {
    weekendDays: [],
    nonWorkingDays: [
      new Date(Number.NaN),
      { date: dec(2), label: "First" },
      { date: dec(2, 18), label: "Second" },
    ],
  })
  assert.deepEqual(
    days.map((day) => [day.nonWorking, day.nonWorkingLabel, day.weekend]),
    [
      [undefined, undefined, undefined],
      [true, "Second", undefined],
      [undefined, undefined, undefined],
    ]
  )
})
