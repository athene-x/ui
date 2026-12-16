import { waitFor } from "@testing-library/dom"
import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import {
  Gantt,
  GanttBar,
  GanttMarker,
  GanttRow,
  GanttTimeline,
} from "@athene-x/ui/components/gantt"
import { TooltipProvider } from "@athene-x/ui/components/tooltip"

import { box, render } from "../internal/test"

// The main behaviour of the timeline: bars sit on their days, overlapping
// bars stack into lanes, screen readers hear each bar's dates and clipped
// edges, a bar with onClick is a button reached with Tab, and bars and
// markers show their tooltips on hover and focus. Edge cases
// were cut with the owner's scope (recipe section I). Every Gantt passes
// today={null}, so nothing scrolls the timeline while it is measured.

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
            <GanttMarker id="beta" date={dec(5)} label="Beta" variant="warning">
              <strong>Beta</strong> and store review
            </GanttMarker>
            <GanttMarker id="freeze" date={dec(9)} label="Freeze" />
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

    // Keyboard: Tab from the timeline reaches the markers, then the
    // clickable bar, each showing its tooltip while focused.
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
