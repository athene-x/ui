import assert from "node:assert/strict"
import { test } from "node:test"

import {
  assignLanes,
  dayCount,
  dayWidths,
  formatDateRange,
  headerRows,
  spanOf,
} from "../src/lib/gantt.ts"

const dec = (day: number, hour = 0) => new Date(2026, 11, day, hour)
const range = { start: dec(1), end: dec(31) }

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
