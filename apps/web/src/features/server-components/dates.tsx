import { DatePicker } from "@athene-x/ui/components/date-picker"

// Both values fall on different days in UTC and in Bangkok, the time zones
// scripts/check-hydration.ts gives the server and the browser, and both
// pickers have a `name`, so their hidden inputs hold a local date too.
const due = new Date("2026-12-03T20:00:00Z")
const stay = {
  from: new Date("2026-12-03T20:00:00Z"),
  to: new Date("2026-12-05T20:00:00Z"),
}

/**
 * A date picker without `locale`, whose value waits for hydration, and a
 * range with `locale` and a time zone, whose value is in the server's HTML.
 */
export function Dates() {
  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <DatePicker
        aria-label="Due date"
        name="due"
        defaultValue={due}
        className="sm:w-64"
      />
      <DatePicker
        mode="range"
        aria-label="Stay"
        name="stay"
        defaultValue={stay}
        locale="en-US"
        formatOptions={{ dateStyle: "medium", timeZone: "Asia/Bangkok" }}
        className="sm:w-72"
      />
    </div>
  )
}
