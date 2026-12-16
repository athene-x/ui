import { waitFor } from "@testing-library/dom"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import {
  Gantt,
  GanttBar,
  GanttGroup,
  GanttList,
  GanttMarker,
  GanttRow,
  GanttTimeline,
  GanttTodayButton,
  GanttToolbar,
} from "@athene-x/ui/components/gantt"
import { TooltipProvider } from "@athene-x/ui/components/tooltip"

import { box, render } from "../internal/test"

// The main behaviour of the timeline: bars sit on their days, overlapping
// bars stack into lanes, screen readers hear each bar's dates and clipped
// edges, a bar with onClick is a button reached with Tab, and bars and
// markers show their tooltips on hover and focus, the list stays pinned and
// jumps to a row's bars, the timeline opens on today, and a group folds its
// rows away from its header, and a virtualized timeline renders only the
// rows near the view. Edge cases were cut with the owner's scope
// (recipe section I). Every Gantt but the one that tests the today line
// passes today={null}, so nothing scrolls the timeline while it is measured.

const dec = (day: number) => new Date(2026, 11, day)

function slot(root: HTMLElement, name: string) {
  return [...root.querySelectorAll<HTMLElement>(`[data-slot=${name}]`)]
}

function rangeText(start: Date, end: Date, locale = "en") {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatRange(start, end)
}

// Rows and bars are named by visually hidden text, not aria-label, which
// screen readers in browse mode often skip on list items.
function srItems(root: HTMLElement, name: string | RegExp) {
  return [
    ...root.querySelectorAll<HTMLElement>(
      "[data-slot=gantt-row-name], [data-slot=gantt-row-jump], [data-slot=gantt-bar-name]"
    ),
  ]
    .filter((node) =>
      typeof name === "string"
        ? node.textContent === name
        : name.test(node.textContent ?? "")
    )
    .map((node) => node.closest("li")!)
}

function item(root: HTMLElement, name: string | RegExp) {
  const [found] = srItems(root, name)
  if (!found) throw new Error(`No row or bar named ${String(name)}`)
  return found
}

function dayLeft(root: HTMLElement, day: number) {
  return box(slot(root, "gantt-unit")[day - 1]!).left
}

function center(element: Element) {
  const rect = box(element)
  return rect.left + rect.width / 2
}

function dateText(date: Date, locale = "en") {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

function inView(root: HTMLElement, element: Element) {
  const area = box(root)
  const target = box(element)
  return target.left >= area.left && target.right <= area.right
}

// Jumps and the today button scroll smoothly unless motion is reduced.
const scrolled = { timeout: 3000 }

// Waits until the timeline stops scrolling: the same scrollLeft on two
// polls in a row. A check made while a smooth scroll is still on its way
// would pass on any position the scroll goes through.
async function scrollStops(root: HTMLElement) {
  let last = Number.NaN
  await waitFor(() => {
    const now = root.scrollLeft
    const same = now === last
    last = now
    expect(same).toBe(true)
  }, scrolled)
}

function tooltips() {
  return [
    ...document.querySelectorAll<HTMLElement>("[data-slot=tooltip-content]"),
  ]
}

test("bars sit on their days, share a lane until they overlap, and name their dates and clipped edges for screen readers", async () => {
  const warn = vi.spyOn(console, "warn")
  try {
    const { container } = await render(
      <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
        <GanttTimeline>
          <GanttRow id="design" label="Design login">
            <GanttBar
              id="design"
              start={dec(3)}
              end={dec(5)}
              label="Design login"
            >
              Design login
            </GanttBar>
          </GanttRow>
          <GanttRow id="sk" label="Somchai">
            <GanttBar id="a" start={dec(1)} end={dec(5)} label="Login" />
            <GanttBar id="b" start={dec(6)} end={dec(8)} label="Review" />
            <GanttBar id="c" start={dec(5)} end={dec(7)} label="Hotfix" />
          </GanttRow>
          <GanttRow id="pn" label="Preeya">
            <GanttBar id="d" start={dec(2)} end={dec(4)} label="API" />
          </GanttRow>
          <GanttRow id="early" label="Early">
            <GanttBar
              id="early"
              start={new Date(2026, 10, 28)}
              end={dec(2)}
              label="Early"
            />
          </GanttRow>
          <GanttRow id="late" label="Late">
            <GanttBar id="late" start={dec(12)} end={dec(20)} label="Late" />
          </GanttRow>
          <GanttRow id="january" label="January">
            <GanttBar
              id="jan"
              start={new Date(2027, 0, 5)}
              end={new Date(2027, 0, 6)}
              label="January"
            />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    )

    // The header: one 40px cell a day, weekends marked, the month above.
    const days = slot(container, "gantt-unit")
    expect(days).toHaveLength(14)
    expect(days.map((day) => box(day).width)).toEqual(Array(14).fill(40))
    expect(
      days
        .filter((day) => day.hasAttribute("data-weekend"))
        .map((day) => day.textContent)
    ).toEqual(["5", "6", "12", "13"])
    expect(slot(container, "gantt-period")[0]).toHaveTextContent(
      "December 2026"
    )

    // A bar starts on its first day and spans its days, at Button's height.
    const design = item(container, `Design login, ${rangeText(dec(3), dec(5))}`)
    const bar = design.querySelector("[data-slot=gantt-bar]")!
    expect(Math.abs(box(bar).left - dayLeft(container, 3))).toBeLessThanOrEqual(
      1
    )
    expect(box(bar).width).toBe(120)
    expect(box(bar).height).toBe(32)
    // Plain spaces around the dash, the same text the server writes.
    expect(slot(design, "gantt-bar-name")[0]!.textContent).toBe(
      "Design login, Dec 3 – 5, 2026"
    )

    // Login and Review don't overlap and share the first lane; Hotfix
    // overlaps both and takes the next lane, so Somchai's row is taller.
    const top = (name: string) =>
      box(item(container, new RegExp(`^${name},`))).top
    expect(top("Login")).toBe(top("Review"))
    expect(top("Hotfix") - top("Login")).toBe(36)
    expect(box(item(container, "Somchai")).height).toBeGreaterThan(
      box(item(container, "Preeya")).height
    )

    // Bars cut by the range show a chevron and say so.
    const early = item(
      container,
      `Early, ${rangeText(new Date(2026, 10, 28), dec(2))}, Starts before this range`
    )
    expect(
      early.querySelector("[data-slot=gantt-bar-clip-start]")
    ).not.toBeNull()
    expect(early.querySelector("[data-slot=gantt-bar-clip-end]")).toBeNull()
    const late = item(container, /^Late,.*, Continues after this range$/)
    expect(late.querySelector("[data-slot=gantt-bar-clip-end]")).not.toBeNull()
    expect(late.querySelector("[data-slot=gantt-bar-clip-start]")).toBeNull()

    // A row whose bars are all outside the range keeps its name, no bar.
    expect(item(container, "January")).toBeVisible()
    expect(srItems(container, /^January,/)).toHaveLength(0)
    expect(
      item(container, "January").querySelector("[data-slot=gantt-bar]")
    ).toBeNull()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    warn.mockRestore()
  }
})

test("a clickable bar is reached with Tab from the timeline and opens with Enter, while a plain bar is not a button", async () => {
  const onClick = vi.fn()
  const { canvas } = await render(
    <>
      <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
        <GanttTimeline>
          <GanttRow id="r1" label="Design">
            <GanttBar
              id="open"
              start={dec(2)}
              end={dec(3)}
              label="Design"
              onClick={onClick}
            >
              Design
            </GanttBar>
          </GanttRow>
          <GanttRow id="r2" label="Plain">
            <GanttBar id="plain" start={dec(2)} end={dec(3)} label="Plain">
              Plain
            </GanttBar>
          </GanttRow>
        </GanttTimeline>
      </Gantt>
      <button type="button">After</button>
    </>
  )
  const button = canvas.getByRole("button", {
    name: `Design, ${rangeText(dec(2), dec(3))}`,
  })
  const unfocused = getComputedStyle(button).boxShadow

  canvas.getByRole("region", { name: "Timeline" }).focus()
  await userEvent.tab()
  expect(button).toHaveFocus()
  // The focus ring shows.
  expect(getComputedStyle(button).boxShadow).not.toBe(unfocused)

  await userEvent.keyboard("{Enter}")
  expect(onClick).toHaveBeenCalledOnce()

  // The plain bar is not a stop: the next Tab leaves the timeline for the
  // button after it.
  await userEvent.tab()
  expect(canvas.getByRole("button", { name: "After" })).toHaveFocus()
  expect(canvas.getByRole("button", { name: /^Design/ })).toBe(button)
  expect(canvas.queryByRole("button", { name: /^Plain/ })).toBeNull()
})

test("a bar's and a marker's tooltip opens on hover and on focus, and a bar without one opens none", async () => {
  const onClick = vi.fn()
  const errors = vi.spyOn(console, "error")
  const warn = vi.spyOn(console, "warn")
  try {
    const { canvas, container } = await render(
      <TooltipProvider delay={0}>
        <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
          <GanttTimeline>
            {/* Written out of date order: they tab in date order. */}
            <GanttMarker id="freeze" date={dec(9)} label="Freeze" />
            <GanttMarker id="beta" date={dec(5)} label="Beta" variant="warning">
              <strong>Beta</strong> and store review
            </GanttMarker>
            <GanttMarker id="later" date={dec(30)} label="Outside the range" />
            <GanttRow id="r1" label="Design">
              <GanttBar
                id="design"
                start={dec(2)}
                end={dec(2)}
                label="Design"
                tooltip={
                  <>
                    <strong>Design</strong> with Mali
                  </>
                }
              >
                Design
              </GanttBar>
            </GanttRow>
            <GanttRow id="r2" label="Build">
              <GanttBar
                id="build"
                start={dec(3)}
                end={dec(4)}
                label="Build"
                tooltip="Build the API"
                onClick={onClick}
              >
                Build
              </GanttBar>
            </GanttRow>
            <GanttRow id="r3" label="Ship">
              <GanttBar id="ship" start={dec(5)} end={dec(6)} label="Ship">
                Ship
              </GanttBar>
            </GanttRow>
          </GanttTimeline>
        </Gantt>
      </TooltipProvider>
    )
    const bar = (name: RegExp) =>
      item(container, name).querySelector<HTMLElement>("[data-slot=gantt-bar]")!

    // Hovering a plain bar with a tooltip opens it; leaving closes it. The
    // bar keeps its own slot and is the trigger itself, so Base UI marks it
    // open (data-popup-open, a declared Trigger attribute).
    const design = bar(/^Design, /)
    expect(design.tagName).toBe("DIV")
    await userEvent.hover(design)
    await waitFor(() =>
      expect(tooltips()[0]).toHaveTextContent("Design with Mali")
    )
    expect(design).toHaveAttribute("data-slot", "gantt-bar")
    expect(design).toHaveAttribute("data-popup-open")
    await userEvent.unhover(design)
    await waitFor(() => expect(tooltips()).toHaveLength(0))

    // The markers: a list in the header, one button per marker in range,
    // centred on its day, and a dashed line down through the rows.
    expect(canvas.getByRole("list", { name: "Markers" })).toBeVisible()
    const beta = canvas.getByRole("button", {
      name: `Beta, ${dateText(dec(5))}`,
    })
    const day5 = slot(container, "gantt-unit")[4]!
    expect(Math.abs(center(beta) - center(day5))).toBeLessThanOrEqual(1)
    expect(
      canvas.queryByRole("button", { name: /Outside the range/ })
    ).toBeNull()
    const lines = slot(container, "gantt-marker-line")
    expect(lines).toHaveLength(2)
    expect(Math.abs(center(lines[0]!) - center(day5))).toBeLessThanOrEqual(1.5)
    expect(box(lines[0]!).height).toBeGreaterThan(30)

    // A bar without a tooltip opens none. The control comes first: hovering
    // the Beta marker opens its tooltip and marks it open (data-popup-open,
    // a declared Trigger attribute). Moving onto Ship then closes Beta's and
    // opens nothing while the pointer stays on Ship.
    await userEvent.hover(beta)
    await waitFor(() =>
      expect(tooltips()[0]).toHaveTextContent("Beta and store review")
    )
    expect(beta).toHaveAttribute("data-popup-open")
    const ship = bar(/^Ship, /)
    await userEvent.hover(ship)
    await waitFor(() => expect(tooltips()).toHaveLength(0))
    expect(ship).not.toHaveAttribute("data-popup-open")
    await userEvent.unhover(ship)

    // Keyboard: Tab from the timeline reaches the markers by date, then
    // the clickable bar, each showing its tooltip while focused.
    canvas.getByRole("region", { name: "Timeline" }).focus()
    await userEvent.tab()
    expect(beta).toHaveFocus()
    await waitFor(() =>
      expect(tooltips()[0]).toHaveTextContent("Beta and store review")
    )
    await userEvent.tab()
    expect(canvas.getByRole("button", { name: /^Freeze, / })).toHaveFocus()
    await waitFor(() => expect(tooltips()[0]).toHaveTextContent("Freeze"))
    await userEvent.tab()
    const build = canvas.getByRole("button", {
      name: `Build, ${rangeText(dec(3), dec(4))}`,
    })
    expect(build).toHaveFocus()
    await waitFor(() =>
      expect(tooltips()[0]).toHaveTextContent("Build the API")
    )
    await userEvent.keyboard("{Enter}")
    expect(onClick).toHaveBeenCalledOnce()
    build.blur()
    await waitFor(() => expect(tooltips()).toHaveLength(0))

    expect(errors).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
    warn.mockRestore()
  }
})

function ListedGantt({ onOpen }: { onOpen: () => void }) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <div className="flex w-[48rem] flex-col gap-2">
      <button type="button" onClick={() => setCollapsed((value) => !value)}>
        {collapsed ? "Show list" : "Hide list"}
      </button>
      <Gantt
        start={dec(1)}
        end={new Date(2027, 0, 15)}
        locale="en"
        today={null}
        listCollapsed={collapsed}
      >
        <GanttList
          title="Tasks"
          columns={[
            { id: "owner", title: "Owner", width: "6rem" },
            { id: "status", title: "Status" },
          ]}
        />
        <GanttTimeline>
          <GanttRow
            id="kickoff"
            label="Kick-off"
            cells={{ owner: "Mali", status: "Done" }}
          >
            <GanttBar
              id="kickoff"
              start={dec(1)}
              end={dec(2)}
              label="Kick-off"
            />
          </GanttRow>
          <GanttRow
            id="design"
            label="Design"
            cells={{ owner: "Somchai", status: "Open" }}
          >
            <GanttBar
              id="design"
              start={dec(5)}
              end={dec(8)}
              label="Design"
              onClick={onOpen}
            />
          </GanttRow>
          <GanttRow id="launch" label="Launch" cells={{ owner: "Preeya" }}>
            <GanttBar
              id="launch"
              start={dec(28)}
              end={dec(30)}
              label="Launch"
            />
            <GanttBar id="prep" start={dec(25)} end={dec(26)} label="Prep" />
          </GanttRow>
          <GanttRow id="next" label="Next year">
            <GanttBar
              id="next"
              start={new Date(2027, 1, 1)}
              end={new Date(2027, 1, 2)}
              label="Next year"
            />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    </div>
  )
}

test("the list stays pinned while the timeline scrolls, a row's label scrolls to its first bar, and hiding the list takes its labels out of the Tab order", async () => {
  const errors = vi.spyOn(console, "error")
  const warn = vi.spyOn(console, "warn")
  try {
    const { canvas, container } = await render(
      <ListedGantt onOpen={() => {}} />
    )
    const root = canvas.getByRole("region", { name: "Timeline" })

    // The list: the label column (16rem) and each column at its width.
    const titles = slot(container, "gantt-column-title")
    expect(titles.map((title) => title.textContent)).toEqual([
      "Owner",
      "Status",
    ])
    expect(box(titles[0]!).width).toBe(96)
    expect(box(titles[1]!).width).toBe(128)
    const corner = slot(container, "gantt-corner")[0]!
    expect(box(corner).width).toBe(256 + 96 + 128)
    const kickoff = item(container, /^Kick-off,/).querySelector(
      "[data-slot=gantt-bar]"
    )!
    expect(box(kickoff).left).toBeGreaterThanOrEqual(box(corner).right - 1)

    // Scrolling the timeline moves the bars, not the labels and cells.
    const label = slot(container, "gantt-row-label")[0]!
    const cell = slot(label, "gantt-row-cell")[1]!
    expect(cell).toHaveTextContent("Done")
    const labelLeft = box(label).left
    const cellLeft = box(cell).left
    const barLeft = box(kickoff).left
    root.scrollLeft = 400
    await waitFor(() => expect(box(kickoff).left).toBeCloseTo(barLeft - 400, 0))
    expect(box(label).left).toBe(labelLeft)
    expect(box(cell).left).toBe(cellLeft)

    // A row's label scrolls to its first bar (Prep, before Launch), which
    // lands just after the list rather than under it.
    const prep = item(container, /^Prep,/).querySelector(
      "[data-slot=gantt-bar]"
    )!
    expect(inView(root, prep)).toBe(false)
    await userEvent.click(canvas.getByRole("button", { name: "Launch" }))
    await waitFor(() => expect(inView(root, prep)).toBe(true), scrolled)
    await scrollStops(root)
    expect(inView(root, prep)).toBe(true)
    expect(Math.abs(box(prep).left - box(label).right)).toBeLessThanOrEqual(1)

    // By keyboard too: Kick-off's bar is on the first day.
    canvas.getByRole("button", { name: "Kick-off" }).focus()
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(root.scrollLeft).toBe(0), scrolled)

    // A bar reached with Tab while the list covers it comes out beside the
    // list. Scrolled to 400, Design's bar is wholly under the list.
    const design = canvas.getByRole("button", {
      name: `Design, ${rangeText(dec(5), dec(8))}`,
    })
    root.scrollLeft = 400
    await waitFor(() =>
      expect(box(design).right).toBeLessThanOrEqual(box(label).right)
    )
    root.focus()
    await userEvent.tab()
    expect(canvas.getByRole("button", { name: "Kick-off" })).toHaveFocus()
    await userEvent.tab()
    await userEvent.tab()
    expect(design).toHaveFocus()
    await waitFor(() =>
      expect(box(design).left).toBeGreaterThanOrEqual(box(label).right - 1)
    )
    expect(inView(root, design)).toBe(true)
    root.scrollLeft = 0
    await waitFor(() => expect(root.scrollLeft).toBe(0))

    // A row with no bar in the range keeps its name but is no button.
    expect(canvas.queryByRole("button", { name: "Next year" })).toBeNull()
    expect(item(container, "Next year")).toBeVisible()

    // While the list shows, the label button names the row.
    const kickoffRow = container.querySelector("[data-row-id=kickoff]")!
    expect(slot(kickoffRow as HTMLElement, "gantt-row-name")).toHaveLength(0)

    // Hiding the list slides it shut and hides its labels.
    const openLeft = box(kickoff).left
    await userEvent.click(canvas.getByRole("button", { name: "Hide list" }))
    expect(root).toHaveAttribute("data-list-collapsed")
    await waitFor(() => expect(box(label).width).toBe(0))
    await waitFor(() =>
      expect(getComputedStyle(label).visibility).toBe("hidden")
    )
    expect(box(kickoff).left).toBeLessThan(openLeft)

    // The rows keep their names for screen readers once the labels hide.
    expect(
      slot(kickoffRow as HTMLElement, "gantt-row-name")[0]
    ).toHaveTextContent("Kick-off")

    // Tab from the timeline skips the hidden labels for the clickable bar.
    root.focus()
    await userEvent.tab()
    expect(
      canvas.getByRole("button", {
        name: `Design, ${rangeText(dec(5), dec(8))}`,
      })
    ).toHaveFocus()

    // Showing it again brings the bars back and the labels into the order.
    await userEvent.click(canvas.getByRole("button", { name: "Show list" }))
    expect(root).not.toHaveAttribute("data-list-collapsed")
    await waitFor(() => expect(box(kickoff).left).toBe(openLeft))
    root.focus()
    await userEvent.tab()
    expect(canvas.getByRole("button", { name: "Kick-off" })).toHaveFocus()

    expect(errors).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
    warn.mockRestore()
  }
})

// Enough rows to scroll down, so the today button can be seen to leave the
// rows where they are.
const releases = Array.from(
  { length: 20 },
  (_, index) => `Release ${index + 1}`
)

test("the timeline opens on today, the today button scrolls back to it, and is disabled when today is outside the range", async () => {
  const errors = vi.spyOn(console, "error")
  const warn = vi.spyOn(console, "warn")
  try {
    const { canvas, container } = await render(
      <>
        <div className="w-96">
          <Gantt
            start={dec(1)}
            end={dec(31)}
            locale="en"
            today={dec(24)}
            className="h-64"
          >
            <GanttToolbar>
              <GanttTodayButton />
            </GanttToolbar>
            <GanttList
              title="Tasks"
              columns={[{ id: "owner", title: "Owner", width: "6rem" }]}
            />
            <GanttTimeline>
              {releases.map((id) => (
                <GanttRow key={id} id={id} label={id} cells={{ owner: "Mali" }}>
                  <GanttBar id={id} start={dec(22)} end={dec(26)} label={id} />
                </GanttRow>
              ))}
            </GanttTimeline>
          </Gantt>
        </div>
        <Gantt
          start={dec(1)}
          end={dec(14)}
          locale="en"
          today={dec(30)}
          label="Next sprint"
        >
          <GanttToolbar>
            <GanttTodayButton>วันนี้</GanttTodayButton>
          </GanttToolbar>
          <GanttTimeline>
            <GanttRow id="design" label="Design">
              <GanttBar
                id="design"
                start={dec(2)}
                end={dec(3)}
                label="Design"
              />
            </GanttRow>
          </GanttTimeline>
        </Gantt>
      </>
    )
    const root = canvas.getByRole("region", { name: "Timeline" })
    const line = canvas.getByRole("separator", { name: "Today" })

    const corner = slot(container, "gantt-corner")[0]!
    // The rows overflow, so the button could scroll them.
    expect(root.scrollHeight).toBeGreaterThan(root.clientHeight)

    // It opens scrolled to the today line, beside the list.
    await waitFor(() => expect(root.scrollLeft).toBeGreaterThan(0))
    expect(inView(root, line)).toBe(true)
    expect(box(line).left).toBeGreaterThanOrEqual(box(corner).right)

    // Scrolled away, the button brings the line back into view, beside the
    // list rather than under it, and leaves the rows where they were.
    root.scrollLeft = 0
    await waitFor(() => expect(inView(root, line)).toBe(false))
    expect(root.scrollTop).toBe(0)
    const today = canvas.getByRole("button", { name: "Today" })
    expect(today).toBeEnabled()
    await userEvent.click(today)
    await waitFor(() => expect(inView(root, line)).toBe(true), scrolled)
    await scrollStops(root)
    expect(inView(root, line)).toBe(true)
    expect(box(line).left).toBeGreaterThanOrEqual(box(corner).right)
    expect(root.scrollTop).toBe(0)

    // Today is after the second timeline, so its button is disabled and
    // there is no line to scroll to.
    expect(canvas.getByRole("button", { name: "วันนี้" })).toBeDisabled()
    expect(canvas.getAllByRole("separator", { name: "Today" })).toEqual([line])

    expect(errors).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
    warn.mockRestore()
  }
})

test("a group closes and reopens from its header by pointer and keyboard, and its band spans its bars or its own dates", async () => {
  const errors = vi.spyOn(console, "error")
  const warn = vi.spyOn(console, "warn")
  try {
    const { canvas } = await render(
      <>
        <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
          <GanttList title="Projects" />
          <GanttTimeline>
            <GanttGroup label="Website">
              <GanttRow id="design" label="Design login">
                <GanttBar
                  id="design"
                  start={dec(3)}
                  end={dec(5)}
                  label="Design login"
                />
              </GanttRow>
              <GanttRow id="api" label="Connect API">
                <GanttBar
                  id="api"
                  start={dec(4)}
                  end={dec(9)}
                  label="Connect API"
                />
              </GanttRow>
            </GanttGroup>
            <GanttGroup label="Mobile app">
              <GanttRow id="store" label="Store listing">
                <GanttBar
                  id="store"
                  start={dec(8)}
                  end={dec(10)}
                  label="Store listing"
                />
              </GanttRow>
            </GanttGroup>
          </GanttTimeline>
        </Gantt>
        <Gantt
          start={dec(1)}
          end={dec(14)}
          locale="en"
          today={null}
          label="Phases"
        >
          <GanttList title="Phases" />
          <GanttTimeline>
            <GanttGroup label="Phase 1" start={dec(2)} end={dec(10)}>
              <GanttRow id="design" label="Design">
                <GanttBar
                  id="design"
                  start={dec(4)}
                  end={dec(5)}
                  label="Design"
                />
              </GanttRow>
            </GanttGroup>
            <GanttGroup label="Phase 2">
              <GanttRow id="build" label="Build">
                <GanttBar
                  id="build"
                  start={dec(8)}
                  end={dec(9)}
                  label="Build"
                />
              </GanttRow>
            </GanttGroup>
          </GanttTimeline>
        </Gantt>
      </>
    )
    const root = canvas.getByRole("region", { name: "Timeline" })
    const website = canvas.getByRole("button", { name: "Website" })
    const [band, mobileBand] = slot(root, "gantt-group-band")

    // The band spans the group's bars: the 3rd to the 9th.
    expect(website).toHaveAttribute("aria-expanded", "true")
    expect(Math.abs(box(band!).left - dayLeft(root, 3))).toBeLessThanOrEqual(1)
    expect(box(band!).width).toBe(7 * 40)
    expect(
      Math.abs(box(mobileBand!).left - dayLeft(root, 8))
    ).toBeLessThanOrEqual(1)
    expect(box(mobileBand!).width).toBe(3 * 40)
    expect(item(root, "Design login")).toBeVisible()

    // Closed by pointer, its rows leave; the other group's stay, and the
    // header with its band stays.
    await userEvent.click(website)
    await waitFor(() => expect(srItems(root, "Design login")).toHaveLength(0))
    expect(srItems(root, "Connect API")).toHaveLength(0)
    expect(website).toHaveAttribute("aria-expanded", "false")
    expect(item(root, "Store listing")).toBeVisible()
    expect(box(band!).width).toBe(7 * 40)

    // Reopened with Enter on the focused toggle.
    expect(website).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(item(root, "Design login")).toBeVisible())
    expect(item(root, "Connect API")).toBeVisible()
    expect(website).toHaveAttribute("aria-expanded", "true")

    // Closed with Enter, then reopened by pointer.
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(srItems(root, "Design login")).toHaveLength(0))
    expect(website).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(website)
    await waitFor(() => expect(item(root, "Design login")).toBeVisible())
    expect(website).toHaveAttribute("aria-expanded", "true")
    expect(Math.abs(box(band!).left - dayLeft(root, 3))).toBeLessThanOrEqual(1)
    expect(box(band!).width).toBe(7 * 40)

    // A group with its own dates: the band spans them, not its bars, and
    // the toggle describes them. Without dates it has no description.
    const phases = canvas.getByRole("region", { name: "Phases" })
    const [own, computed] = slot(phases, "gantt-group-band")
    expect(Math.abs(box(own!).left - dayLeft(phases, 2))).toBeLessThanOrEqual(1)
    expect(box(own!).width).toBe(9 * 40)
    expect(box(computed!).width).toBe(2 * 40)
    expect(
      canvas.getByRole("button", { name: "Phase 1" })
    ).toHaveAccessibleDescription(rangeText(dec(2), dec(10)))
    expect(canvas.getByRole("button", { name: "Phase 2" })).not.toHaveAttribute(
      "aria-describedby"
    )

    expect(errors).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
    warn.mockRestore()
  }
})

const manyRows = Array.from({ length: 300 }, (_, index) => ({
  id: `task-${index + 1}`,
  name: `Task ${index + 1}`,
  start: dec(1 + (index % 10)),
}))

test("a virtualized timeline renders only the rows near the view, fills them in as it scrolls, and keeps a focused row", async () => {
  const errors = vi.spyOn(console, "error")
  const warn = vi.spyOn(console, "warn")
  try {
    const { canvas, container } = await render(
      <Gantt
        start={dec(1)}
        end={dec(14)}
        locale="en"
        today={null}
        virtualized
        className="h-80"
      >
        <GanttList title="Tasks" columns={[{ id: "owner", title: "Owner" }]} />
        <GanttTimeline>
          <GanttGroup label="Sprint">
            {manyRows.map((task) => (
              <GanttRow
                key={task.id}
                id={task.id}
                label={task.name}
                cells={{ owner: "Mali" }}
              >
                <GanttBar
                  id={task.id}
                  start={task.start}
                  end={task.start}
                  label={task.name}
                  onClick={vi.fn()}
                >
                  {task.name}
                </GanttBar>
              </GanttRow>
            ))}
          </GanttGroup>
        </GanttTimeline>
      </Gantt>
    )
    const root = canvas.getByRole("region", { name: "Timeline" })
    expect(root).toHaveAttribute("data-virtualized")
    const rows = slot(container, "gantt-row")
    expect(rows).toHaveLength(300)
    const first = rows[0]!
    const last = rows.at(-1)!
    const names = () =>
      slot(container, "gantt-bar-text").map((bar) => bar.textContent)

    // Only the rows within a view's height of the visible part are filled
    // in. The rest keep their height and their name for screen readers.
    await waitFor(() => expect(names()).toContain("Task 1"))
    expect(first).not.toHaveAttribute("data-offscreen")
    expect(last).toHaveAttribute("data-offscreen")
    expect(slot(last, "gantt-row-label")).toHaveLength(0)
    expect(slot(last, "gantt-row-name")[0]).toHaveTextContent("Task 300")
    const shown = slot(container, "gantt-bar").length
    expect(shown).toBeGreaterThan(5)
    expect(shown).toBeLessThan(60)
    expect(rows[150]).toHaveAttribute("data-offscreen")
    expect(box(rows[150]!).height).toBe(box(first).height)
    const height = root.scrollHeight

    // Scrolled to the end: the last rows fill in, the first empty out, the
    // height stays and the header stays at the top.
    root.scrollTop = root.scrollHeight
    await waitFor(() => {
      expect(names()).toContain("Task 300")
      expect(names()).not.toContain("Task 1")
    })
    expect(first).toHaveAttribute("data-offscreen")
    expect(slot(container, "gantt-bar").length).toBeLessThan(60)
    expect(root.scrollHeight).toBe(height)
    const header = slot(root, "gantt-header")[0]!
    expect(
      Math.abs(box(header).top - (box(root).top + root.clientTop))
    ).toBeLessThanOrEqual(1)
    expect(slot(last, "gantt-row-cell")[0]).toHaveTextContent("Mali")

    // A focused bar keeps its row while it is scrolled away; Task 299 next
    // to it, unfocused, is emptied, so the observer has reported.
    const focused = canvas.getByRole("button", { name: /^Task 300, / })
    focused.focus()
    expect(focused).toHaveFocus()
    root.scrollTop = 0
    await waitFor(() => {
      expect(names()).toContain("Task 1")
      expect(rows[298]).toHaveAttribute("data-offscreen")
    })
    expect(last).not.toHaveAttribute("data-offscreen")
    expect(focused.isConnected).toBe(true)
    expect(focused).toHaveFocus()
    expect(names()).toContain("Task 300")

    // Shift+Tab from a bar to its row's label while the row is under the
    // sticky header brings the label out below the header. The bar is
    // focused first, then row 21 is scrolled wholly under the header.
    focused.blur()
    const offset = (row: Element) =>
      box(row).top - box(root).top - root.clientTop + root.scrollTop
    const under = () => offset(rows[21]!) - box(header).height
    root.scrollTop = under()
    const label21 = () => canvas.getByRole("button", { name: "Task 21" })
    await waitFor(() => expect(label21()).toBeVisible())
    canvas.getByRole("button", { name: /^Task 21, / }).focus()
    root.scrollTop = under()
    await waitFor(() => {
      expect(box(label21()).bottom).toBeLessThanOrEqual(box(header).bottom)
    })
    await userEvent.tab({ shift: true })
    expect(label21()).toHaveFocus()
    await waitFor(() =>
      expect(box(label21()).top).toBeGreaterThanOrEqual(box(header).bottom - 1)
    )

    expect(errors).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
    warn.mockRestore()
  }
})

test("a top row in the same unit as a header cell draws every cell without a key clash", async () => {
  const errors = vi.spyOn(console, "error")
  try {
    const { container } = await render(
      <Gantt
        start={dec(1)}
        end={dec(14)}
        scale="day"
        period="week"
        locale="en"
        today={null}
      >
        <GanttTimeline>
          <GanttRow id="r1" label="Design">
            <GanttBar id="design" start={dec(2)} end={dec(3)} label="Design" />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    )
    // Each week starts on a day that also has a cell of its own below it.
    expect(slot(container, "gantt-unit")).toHaveLength(14)
    expect(slot(container, "gantt-period").length).toBeGreaterThan(1)
    expect(
      errors.mock.calls.some((call) => String(call[0]).includes("same key"))
    ).toBe(false)
  } finally {
    errors.mockRestore()
  }
})

test("in a right-to-left page the timeline opens on today and the today button scrolls back to it", async () => {
  const { canvas, container } = await render(
    <div dir="rtl" className="w-96">
      <Gantt
        start={dec(1)}
        end={dec(31)}
        locale="en"
        today={dec(24)}
        className="h-64"
      >
        <GanttToolbar>
          <GanttTodayButton />
        </GanttToolbar>
        <GanttList title="Tasks" />
        <GanttTimeline>
          {releases.map((id) => (
            <GanttRow key={id} id={id} label={id}>
              <GanttBar id={id} start={dec(22)} end={dec(26)} label={id} />
            </GanttRow>
          ))}
        </GanttTimeline>
      </Gantt>
    </div>
  )
  const root = canvas.getByRole("region", { name: "Timeline" })
  const line = canvas.getByRole("separator", { name: "Today" })
  const corner = slot(container, "gantt-corner")[0]!

  // Scrolling toward the end of a right-to-left timeline is negative.
  await waitFor(() => expect(root.scrollLeft).toBeLessThan(0))
  expect(inView(root, line)).toBe(true)
  expect(box(line).right).toBeLessThanOrEqual(box(corner).left)

  root.scrollLeft = 0
  await waitFor(() => expect(inView(root, line)).toBe(false))
  await userEvent.click(canvas.getByRole("button", { name: "Today" }))
  await waitFor(() => expect(inView(root, line)).toBe(true), scrolled)
  await scrollStops(root)
  expect(inView(root, line)).toBe(true)
  expect(box(line).right).toBeLessThanOrEqual(box(corner).left)
})
